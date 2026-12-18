using System.ComponentModel.DataAnnotations;
using System.Text.Json;
using System.Text.Json.Serialization;
using Quests.Server.Models.Requests;

namespace Quests.Server.Tests.Helpers;

/// <summary>Bodies read the way the API reads them, then checked the way the validation filter checks them.</summary>
public sealed class RequestBodyTests
{
    // The API's own settings: the web defaults, which also read numbers from strings, and enums as names.
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web) { Converters = { new JsonStringEnumConverter() } };

    private static bool IsValid<T>(string body) where T : class
    {
        var request = JsonSerializer.Deserialize<T>(body, Json)!;
        return Validator.TryValidateObject(request, new ValidationContext(request), [], validateAllProperties: true);
    }

    private static string Home(string latitude, string longitude) =>
        $$"""{"latitude":{{latitude}},"longitude":{{longitude}},"shares":[{"crewId":"{{Guid.NewGuid()}}","exact":false}]}""";

    private static string Hangout(string latitude, string longitude) =>
        $$"""{"latitude":{{latitude}},"longitude":{{longitude}}}""";

    private static string Quest(string latitude, string longitude) =>
        $$"""{"title":"Bring her flowers","kind":"Flowers","latitude":{{latitude}},"longitude":{{longitude}},"points":10}""";

    public static TheoryData<string, string> NoPlace => new()
    {
        { "\"NaN\"", "6.0" },
        { "50.9", "\"NaN\"" },
        { "\"Infinity\"", "6.0" },
        { "50.9", "\"-Infinity\"" },
    };

    [Fact]
    public void A_place_on_earth_is_fine()
    {
        Assert.True(IsValid<HomeRequest>(Home("50.9", "6.0")));
        Assert.True(IsValid<HangoutRequest>(Hangout("50.9", "6.0")));
        Assert.True(IsValid<QuestRequest>(Quest("50.9", "6.0")));
    }

    [Theory]
    [MemberData(nameof(NoPlace))]
    public void A_place_that_is_no_number_is_refused(string latitude, string longitude)
    {
        Assert.False(IsValid<HomeRequest>(Home(latitude, longitude)));
        Assert.False(IsValid<HangoutRequest>(Hangout(latitude, longitude)));
        Assert.False(IsValid<QuestRequest>(Quest(latitude, longitude)));
    }

    [Theory]
    [InlineData("""{"kind":"Flowers","latitude":50.9,"longitude":6.0,"points":10}""")]
    [InlineData("""{"title":null,"kind":"Flowers","latitude":50.9,"longitude":6.0,"points":10}""")]
    public void A_quest_without_a_title_is_refused(string body) => Assert.False(IsValid<QuestRequest>(body));

    [Theory]
    [InlineData("""{"latitude":50.9,"longitude":6.0}""")]
    [InlineData("""{"latitude":50.9,"longitude":6.0,"shares":null}""")]
    [InlineData("""{"latitude":50.9,"longitude":6.0,"shares":[null]}""")]
    public void A_home_without_its_list_of_who_sees_it_is_refused(string body) => Assert.False(IsValid<HomeRequest>(body));
}
