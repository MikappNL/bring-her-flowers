namespace Quests.Server.Helpers.Localization;

/// <summary>Messages the API itself sends, kept together so both languages stay side by side.</summary>
public static class Messages
{
    public static readonly Text Unexpected = new(
        "Something went wrong on our side. Please try again later.",
        "Er ging iets mis aan onze kant. Probeer het later opnieuw.");

    public static readonly Text UnreadableRequest = new(
        "We could not read that request. Refresh the page and try again.",
        "Het verzoek kon niet worden gelezen. Ververs de pagina en probeer het opnieuw.");

    public static readonly Text MissingBody = new(
        "The request is empty or incomplete. Refresh the page and try again.",
        "Het verzoek is leeg of onvolledig. Ververs de pagina en probeer het opnieuw.");

    public static readonly Text CheckInput = new(
        "Please check what you filled in.",
        "Controleer wat je hebt ingevuld.");

    public static readonly Text Conflict = new(
        "Someone else just changed this. Refresh the page and try again.",
        "Iemand anders heeft dit net aangepast. Ververs de pagina en probeer het opnieuw.");
}
