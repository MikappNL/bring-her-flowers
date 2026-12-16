using System.Net;
using System.Text.Json;
using Microsoft.Extensions.Logging.Abstractions;
using Quests.Server.Helpers.Localization;
using Quests.Server.Logic.Places;

namespace Quests.Server.Tests.Places;

public sealed class PlaceSearchTests
{
    [Theory]
    [InlineData("""{"name":"Bloemenmarkt","city":"Amsterdam"}""", "Bloemenmarkt, Amsterdam")]
    [InlineData("""{"street":"Hoofdstraat","housenumber":"12","town":"Landgraaf"}""", "Hoofdstraat 12, Landgraaf")]
    [InlineData("""{"street":"Hoofdstraat","village":"Schaesberg"}""", "Hoofdstraat, Schaesberg")]
    [InlineData("""{"name":"Amsterdam","city":"Amsterdam"}""", "Amsterdam")]
    [InlineData("{}", "")]
    public void Reads_a_line_people_recognise(string properties, string expected) =>
        Assert.Equal(expected, PlaceLabel.From(JsonDocument.Parse(properties).RootElement));

    [Fact]
    public async Task Gives_the_places_with_their_position_in_English_when_asked()
    {
        var handler = new FakeHandler(HttpStatusCode.OK, """
            {"features":[
              {"geometry":{"coordinates":[6.02,50.89]},"properties":{"street":"Hoofdstraat","town":"Landgraaf"}},
              {"geometry":{"coordinates":[6.03,50.88]},"properties":{}}
            ]}
            """);
        Text.Current = Text.English;

        var places = await Search(handler).SearchAsync("hoofdstraat", 50.9, 6.0, TestContext.Current.CancellationToken);

        var place = Assert.Single(places);
        Assert.Equal("Hoofdstraat, Landgraaf", place.Label);
        Assert.Equal(50.89, place.Latitude);
        Assert.Equal(6.02, place.Longitude);
        Assert.Contains("lang=en", handler.LastUri!.Query);
        Assert.Contains("lat=50.9", handler.LastUri.Query);
    }

    [Fact]
    public async Task Asks_for_local_names_in_Dutch()
    {
        var handler = new FakeHandler(HttpStatusCode.OK, """{"features":[]}""");
        Text.Current = Text.Dutch;

        await Search(handler).AtAsync(50.9, 6.0, TestContext.Current.CancellationToken);

        Assert.DoesNotContain("lang=", handler.LastUri!.Query);
    }

    [Fact]
    public async Task Gives_nothing_when_the_search_is_down()
    {
        var places = await Search(new FakeHandler(HttpStatusCode.ServiceUnavailable, "")).SearchAsync("dam", 52, 4, TestContext.Current.CancellationToken);

        Assert.Empty(places);
    }

    private static PlaceSearch Search(FakeHandler handler) =>
        new(new HttpClient(handler) { BaseAddress = new Uri(PlaceSearch.BaseAddress) }, NullLogger<PlaceSearch>.Instance);

    private sealed class FakeHandler(HttpStatusCode status, string body) : HttpMessageHandler
    {
        public Uri? LastUri { get; private set; }

        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            LastUri = request.RequestUri;
            return Task.FromResult(new HttpResponseMessage(status) { Content = new StringContent(body) });
        }
    }
}
