using Quests.Server.Helpers.Localization;

namespace Quests.Server.Tests.Helpers;

public sealed class TextTests
{
    private static readonly Text Greeting = new("Hello", "Hoi");

    [Theory]
    [InlineData(null, "en")]
    [InlineData("", "en")]
    [InlineData("nl", "nl")]
    [InlineData("nl-NL,nl;q=0.9,en;q=0.8", "nl")]
    [InlineData("en-GB,en;q=0.9,nl;q=0.8", "en")]
    // A language the app does not have is skipped, not answered in English straight away.
    [InlineData("de-DE,de;q=0.9,nl;q=0.8,en;q=0.5", "nl")]
    [InlineData("en;q=0.4,nl;q=0.7", "nl")]
    [InlineData("nl;q=0,en", "en")]
    [InlineData("fr", "en")]
    public void Picks_the_preferred_language_the_app_has(string? header, string expected) =>
        Assert.Equal(expected, Text.FromAcceptLanguage(header));

    [Fact]
    public void Reads_in_the_language_of_the_request()
    {
        Text.Current = Text.Dutch;
        Assert.Equal("Hoi", (string)Greeting);

        Text.Current = Text.English;
        Assert.Equal("Hello", (string)Greeting);
    }
}
