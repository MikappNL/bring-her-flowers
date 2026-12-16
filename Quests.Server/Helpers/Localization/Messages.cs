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

    public static readonly Text SignedOut = new(
        "You are no longer signed in. Open the app again to start.",
        "Je bent niet meer ingelogd. Open de app opnieuw om te beginnen.");

    public static readonly Text TooManyTries = new(
        "That was a lot at once. Wait a moment and try again.",
        "Dat was veel tegelijk. Wacht even en probeer het opnieuw.");

    public static readonly Text NameRequired = new(
        "Choose a name of at most 30 characters.",
        "Kies een naam van hoogstens 30 tekens.");

    public static readonly Text EmojiTooLong = new(
        "Choose one emoji.",
        "Kies één emoji.");

    public static readonly Text QuestInvalid = new(
        "Give the quest a title of at most 60 characters, a place on the map and a reward.",
        "Geef de quest een titel van hoogstens 60 tekens, een plek op de kaart en een beloning.");

    public static readonly Text QuestNotFound = new(
        "This quest no longer exists, or it is not meant for you.",
        "Deze quest bestaat niet meer, of hij is niet voor jou bedoeld.");

    public static readonly Text OnlyMakerChanges = new(
        "Only the person who made this quest can change it.",
        "Alleen wie deze quest heeft gemaakt, kan hem aanpassen.");

    public static readonly Text NotInCrew = new(
        "You can only send a quest to people in its crew. Share the crew's link to invite someone new.",
        "Je kunt een quest alleen naar mensen in de crew sturen. Deel de link van de crew om iemand nieuws uit te nodigen.");

    public static readonly Text CrewFull = new(
        "This crew is full. Ask its captain to make room first.",
        "Deze crew is vol. Vraag de captain om eerst ruimte te maken.");

    public static readonly Text CrewNotFound = new(
        "This crew no longer exists, or you are not in it.",
        "Deze crew bestaat niet meer, of je zit er niet in.");

    public static readonly Text CrewNameRequired = new(
        "Give the crew a name of at most 30 characters.",
        "Geef de crew een naam van hoogstens 30 tekens.");

    public static readonly Text OnlyCaptain = new(
        "Only the captain of this crew can do that.",
        "Alleen de captain van deze crew kan dat.");

    public static readonly Text TooManyCrews = new(
        "You are in a lot of crews already. Leave one first.",
        "Je zit al in heel veel crews. Verlaat er eerst een.");

    public static readonly Text DefaultCrewName = new(
        "{name}'s crew",
        "Crew van {name}");

    public static readonly Text OwnQuest = new(
        "This is your own quest: it is for someone else to do.",
        "Dit is je eigen quest: die is voor iemand anders om te doen.");

    public static readonly Text AlreadyCompleted = new(
        "Someone already completed this quest.",
        "Iemand heeft deze quest al voltooid.");

    public static readonly Text EmailInvalid = new(
        "Fill in an e-mail address, like name@example.com.",
        "Vul een e-mailadres in, zoals naam@voorbeeld.nl.");

    public static readonly Text AddressTaken = new(
        "This address already belongs to another account. Sign in with it instead.",
        "Dit adres hoort al bij een ander account. Log er dan mee in.");

    public static readonly Text WrongCode = new(
        "That code is not right, or it is too old. Check the latest e-mail, or ask for a new code.",
        "Die code klopt niet, of hij is te oud. Kijk in de nieuwste mail, of vraag een nieuwe code aan.");

    public static readonly Text TooManyCodes = new(
        "We just sent a few codes. Check your e-mail (also the spam folder), or try again in a quarter of an hour.",
        "We hebben net een paar codes gestuurd. Kijk in je mail (ook bij spam), of probeer het over een kwartier opnieuw.");

    public static readonly Text MailFailed = new(
        "We could not send the e-mail right now. Try again in a moment.",
        "We konden de mail nu niet versturen. Probeer het zo opnieuw.");

    public static readonly Text CodeMailSubject = new(
        "Your code for Questpin: {code}",
        "Je code voor Questpin: {code}");

    public static readonly Text CodeMailBody = new(
        "Your code is {code}. Type it in the app within 15 minutes. Did you not ask for it? Then you can ignore this e-mail.",
        "Je code is {code}. Typ hem binnen 15 minuten in de app. Heb je hem niet aangevraagd? Dan kun je deze mail negeren.");

    public static readonly Text QuestMailSubject = new(
        "{maker} made a quest for you: {title}",
        "{maker} heeft een quest voor je: {title}");

    public static readonly Text QuestMailBody = new(
        "{maker} made a quest for you: {title}. Do it first and earn {points} points.",
        "{maker} heeft een quest voor je gemaakt: {title}. Doe hem als eerste en verdien {points} punten.");

    public static readonly Text QuestMailOpen = new(
        "See where on the map",
        "Bekijk op de kaart waar");

    public static readonly Text QuestMailFooter = new(
        "You get this mail because you play Questpin. Turn it off under your profile.",
        "Je krijgt deze mail omdat je Questpin speelt. Zet hem uit onder je profiel.");

    public static readonly Text TooManyOpenQuests = new(
        "You have a lot of open quests already. Finish or remove a few first.",
        "Je hebt al heel veel open quests. Rond er eerst een paar af of haal ze weg.");
}
