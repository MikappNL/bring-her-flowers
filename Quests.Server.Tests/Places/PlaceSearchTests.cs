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

        Assert.DoesNotContain("lang=", handler.FirstUri!.Query);
    }

    [Fact]
    public async Task Gives_nothing_when_the_search_is_down()
    {
        var places = await Search(new FakeHandler(HttpStatusCode.ServiceUnavailable, "")).SearchAsync("dam", 52, 4, TestContext.Current.CancellationToken);

        Assert.Empty(places);
    }

    [Fact]
    public async Task Asks_the_Dutch_address_register_when_Photon_refuses()
    {
        var handler = new FakeHandler(HttpStatusCode.Forbidden, "", pdok: """
            {"response":{"docs":[
              {"weergavenaam":"Markt 1, 6372AT Landgraaf","centroide_ll":"POINT(6.0297 50.9001)"},
              {"weergavenaam":"Markt, Landgraaf","centroide_ll":"POINT(6.0301 50.9003)"}
            ]}}
            """);

        var places = await Search(handler).SearchAsync("markt landgraaf", 50.9, 6.0, TestContext.Current.CancellationToken);

        Assert.Equal(["Markt 1, 6372AT Landgraaf", "Markt, Landgraaf"], places.Select(p => p.Label));
        Assert.Equal(50.9001, places[0].Latitude);
        Assert.Equal(6.0297, places[0].Longitude);
        Assert.Contains("lat=50.9", handler.LastUri!.Query);
    }

    [Fact]
    public async Task Leaves_the_register_alone_when_Photon_finds_something()
    {
        var handler = new FakeHandler(HttpStatusCode.OK, """
            {"features":[{"geometry":{"coordinates":[6.02,50.89]},"properties":{"name":"Albert Heijn","city":"Landgraaf"}}]}
            """, pdok: """{"response":{"docs":[]}}""");

        var places = await Search(handler).SearchAsync("albert heijn", 50.9, 6.0, TestContext.Current.CancellationToken);

        Assert.Equal("Albert Heijn, Landgraaf", Assert.Single(places).Label);
        Assert.DoesNotContain(handler.Hosts, host => host == "api.pdok.nl");
    }

    [Fact]
    public async Task Names_the_address_under_the_pin_from_the_register_when_Photon_refuses()
    {
        var handler = new FakeHandler(HttpStatusCode.TooManyRequests, "", pdok: """
            {"response":{"docs":[{"weergavenaam":"Ampèrestraat 5, 6372BB Landgraaf","centroide_ll":"POINT(6.0233 50.8902)"}]}}
            """);

        var place = await Search(handler).AtAsync(50.89, 6.02, TestContext.Current.CancellationToken);

        Assert.Equal("Ampèrestraat 5, 6372BB Landgraaf", place?.Label);
        Assert.Contains("/reverse", handler.LastUri!.AbsolutePath);
    }

    private static PlaceSearch Search(FakeHandler handler) => new(new HttpClient(handler), NullLogger<PlaceSearch>.Instance);

    /// <summary>Photon answers with the given status and body; PDOK, when given, answers with its own body.</summary>
    private sealed class FakeHandler(HttpStatusCode status, string body, string? pdok = null) : HttpMessageHandler
    {
        public Uri? FirstUri { get; private set; }
        public Uri? LastUri { get; private set; }
        public List<string> Hosts { get; } = [];

        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            FirstUri ??= request.RequestUri;
            LastUri = request.RequestUri;
            Hosts.Add(request.RequestUri!.Host);
            return Task.FromResult(request.RequestUri.Host == "api.pdok.nl"
                ? new HttpResponseMessage(pdok is null ? HttpStatusCode.ServiceUnavailable : HttpStatusCode.OK) { Content = new StringContent(pdok ?? "") }
                : new HttpResponseMessage(status) { Content = new StringContent(body) });
        }
    }
}
