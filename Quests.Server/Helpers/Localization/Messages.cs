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

    public static readonly Text NotFound = new(
        "There is nothing here.",
        "Hier is niets.");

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
        "Deze crew is vol. Vraag de kapitein om eerst ruimte te maken.");

    public static readonly Text CrewNotFound = new(
        "This crew no longer exists, or you are not in it.",
        "Deze crew bestaat niet meer, of je zit er niet in.");

    public static readonly Text CrewNameRequired = new(
        "Give the crew a name of at most 30 characters.",
        "Geef de crew een naam van hoogstens 30 tekens.");

    public static readonly Text CrewLookUnknown = new(
        "Pick one of the colours and emblems in the app.",
        "Kies een van de kleuren en emblemen in de app.");

    public static readonly Text HangoutInvalid = new(
        "Pick a place on the map for the hangout.",
        "Kies een plek op de kaart voor de hangout.");

    public static readonly Text OnlyCaptain = new(
        "Only the captain of this crew can do that.",
        "Alleen de kapitein van deze crew kan dat.");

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

    public static readonly Text QuestNotStarted = new(
        "This quest has not started yet. You can tick it off once it has.",
        "Deze quest is nog niet begonnen. Afvinken kan zodra hij begonnen is.");

    public static readonly Text NotAnEvent = new(
        "Only a quest with a start time that everyone does can be signed up for.",
        "Je kunt je alleen aanmelden voor een quest met een begintijd die iedereen doet.");

    public static readonly Text EventStarted = new(
        "This quest has already started. Just go and tick it off there.",
        "Deze quest is al begonnen. Vink hem daar gewoon af.");

    public static readonly Text OwnEvent = new(
        "This is your own quest: you are hosting it.",
        "Dit is je eigen quest: jij organiseert hem.");

    public static readonly Text QuestEnded = new(
        "This quest has ended.",
        "Deze quest is verlopen.");

    public static readonly Text QuestEndPassed = new(
        "The end has passed already. Pick a later moment.",
        "Het einde is al voorbij. Kies een later moment.");

    public static readonly Text AlreadyDoneByYou = new(
        "You already completed this quest.",
        "Je hebt deze quest al voltooid.");

    public static readonly Text EmailInvalid = new(
        "Fill in an e-mail address, like name@example.com.",
        "Vul een e-mailadres in, zoals naam@voorbeeld.nl.");

    public static readonly Text AddressTaken = new(
        "This address already belongs to another account. Sign in with it instead.",
        "Dit adres hoort al bij een ander account. Log er dan mee in.");

    public static readonly Text WrongCode = new(
        "That code is not right, or it is too old. Check the latest e-mail, or ask for a new code.",
        "Die code klopt niet, of hij is te oud. Kijk in de nieuwste mail, of vraag een nieuwe code aan.");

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

    public static readonly Text QuestPushTitle = new(
        "{maker} made a quest for you",
        "{maker} heeft een quest voor je");

    public static readonly Text QuestPushBody = new(
        "{title} (+{points} points)",
        "{title} (+{points} punten)");

    public static readonly Text CompletedPushTitle = new(
        "{name} did your quest",
        "{name} heeft je quest gedaan");

    public static readonly Text QuestMailOpen = new(
        "See where on the map",
        "Bekijk op de kaart waar");

    public static readonly Text QuestMailFooter = new(
        "You get this mail because you play Questpin. Turn it off under your profile.",
        "Je krijgt deze mail omdat je Questpin speelt. Zet hem uit onder je profiel.");

    public static readonly Text TooManyOpenQuests = new(
        "You have a lot of open quests already. Finish or remove a few first.",
        "Je hebt al heel veel open quests. Rond er eerst een paar af of haal ze weg.");

    public static readonly Text WrongSignInCode = new(
        "That code is not right, or it is too old. Check the latest e-mail or your authenticator app, and try again.",
        "Die code klopt niet, of hij is te oud. Kijk in de nieuwste mail of in je authenticator-app, en probeer het opnieuw.");

    public static readonly Text NeedsEmail = new(
        "Add your e-mail address first, so there is always a way back into your account.",
        "Voeg eerst je e-mailadres toe, zodat je altijd terug in je account kunt.");

    public static readonly Text SameAddress = new(
        "That is already your address.",
        "Dat is al je adres.");

    public static readonly Text AuthenticatorAlreadyOn = new(
        "Signing in with an authenticator app is already on.",
        "Inloggen met een authenticator-app staat al aan.");

    public static readonly Text AuthenticatorStartAgain = new(
        "Start setting up the app again.",
        "Begin opnieuw met het instellen van de app.");

    public static readonly Text AuthenticatorWrongCode = new(
        "That code is not right. Check the code for Questpin in your authenticator app and try again.",
        "Die code klopt niet. Kijk bij Questpin in je authenticator-app en probeer het opnieuw.");

    public static readonly Text PasskeyLimit = new(
        "You have 10 passkeys already. Remove one you no longer use first.",
        "Je hebt al 10 toegangssleutels. Haal er eerst een weg die je niet meer gebruikt.");

    public static readonly Text PasskeyAddFailed = new(
        "This passkey could not be added. Try again.",
        "Deze toegangssleutel kon niet worden toegevoegd. Probeer het opnieuw.");

    public static readonly Text PasskeySignInFailed = new(
        "Signing in with this passkey did not work. Try again, or sign in with your e-mail.",
        "Inloggen met deze toegangssleutel lukte niet. Probeer het opnieuw, of log in met je e-mail.");

    public static readonly Text PasskeyNotFound = new(
        "This passkey is no longer there.",
        "Deze toegangssleutel is er niet meer.");

    public static readonly Text PasskeyNameRequired = new(
        "Give the passkey a name of at most 40 characters, like the name of your phone.",
        "Geef de toegangssleutel een naam van hoogstens 40 tekens, zoals de naam van je telefoon.");

    public static readonly Text AccountMailFooter = new(
        "Did you not do this yourself? Sign in to Questpin and check your profile.",
        "Heb je dit niet zelf gedaan? Log in bij Questpin en kijk in je profiel.");

    public static readonly Text EmailChangedSubject = new(
        "Your Questpin account has a new e-mail address",
        "Je Questpin-account heeft een nieuw e-mailadres");

    public static readonly Text EmailChangedBody = new(
        "Your Questpin account now uses {email}. Codes and news go there from now on; this address is no longer used.",
        "Je Questpin-account gebruikt nu {email}. Codes en berichten gaan voortaan daarheen; dit adres gebruiken we niet meer.");

    public static readonly Text AddressInUseSubject = new(
        "Someone tried to add your address to Questpin",
        "Iemand wilde je adres toevoegen aan Questpin");

    public static readonly Text AddressInUseBody = new(
        "Someone tried to add this e-mail address to another Questpin account. Nothing changed: the address stays with your account. Was it you, on another device? Then sign in there with this address; that works on any device.",
        "Iemand probeerde dit e-mailadres toe te voegen aan een ander Questpin-account. Er is niets veranderd: het adres blijft bij jouw account. Was jij het, op een ander apparaat? Log daar dan in met dit adres; dat kan op elk apparaat.");

    public static readonly Text AddressInUseFooter = new(
        "Was it not you? Then there is nothing you need to do.",
        "Was jij het niet? Dan hoef je niets te doen.");

    public static readonly Text AuthenticatorOnSubject = new(
        "You can now sign in to Questpin with an authenticator app",
        "Je kunt nu bij Questpin inloggen met een authenticator-app");

    public static readonly Text AuthenticatorOnBody = new(
        "An authenticator app was set up for your Questpin account. Its codes now work as well as the codes we mail.",
        "Er is een authenticator-app ingesteld voor je Questpin-account. De codes uit de app werken nu net als de codes die we mailen.");

    public static readonly Text PasskeyAddedSubject = new(
        "A passkey was added to your Questpin account",
        "Er is een toegangssleutel toegevoegd aan je Questpin-account");

    public static readonly Text PasskeyAddedBody = new(
        "The passkey \"{name}\" can now sign in to your Questpin account.",
        "Met de toegangssleutel \"{name}\" kun je nu inloggen op je Questpin-account.");

    public static readonly Text FriendNotFound = new(
        "You are not friends with this person (any more).",
        "Je bent niet (meer) bevriend met deze persoon.");

    public static readonly Text PersonNotFound = new(
        "We cannot find this person. You can ask someone from one of your crews.",
        "We vinden deze persoon niet. Je kunt iemand uit een van je crews vragen.");

    public static readonly Text FriendLinkNotFound = new(
        "This friend link no longer works. Ask for a new one.",
        "Deze vriendlink werkt niet meer. Vraag om een nieuwe.");

    public static readonly Text OwnFriendLink = new(
        "This is your own friend link. Send it to someone else.",
        "Dit is je eigen vriendlink. Stuur hem naar iemand anders.");

    public static readonly Text FriendRequestNotFound = new(
        "This request no longer exists.",
        "Dit verzoek bestaat niet meer.");

    public static readonly Text TooManyFriends = new(
        "One of you already has 100 friends. Remove someone first.",
        "Een van jullie heeft al 100 vrienden. Haal eerst iemand weg.");

    public static readonly Text TooManyAsks = new(
        "You asked a lot of people today. Try again tomorrow.",
        "Je hebt vandaag al veel mensen gevraagd. Probeer het morgen weer.");

    public static readonly Text FriendCrewFull = new(
        "You share no crew yet, and one of you is in a lot of crews already. One of you leaves a crew first.",
        "Jullie zitten nog niet samen in een crew, en een van jullie zit al in heel veel crews. Verlaat er eerst een.");

    public static readonly Text FriendPushTitle = new(
        "{name} wants to be friends",
        "{name} wil vrienden worden");

    public static readonly Text FriendPushBody = new(
        "Open Questpin to say yes or no.",
        "Open Questpin om ja of nee te zeggen.");

    public static readonly Text HomeInvalid = new(
        "Put your home on the map first, then choose who sees it.",
        "Zet je huis eerst op de kaart, en kies dan wie het ziet.");

    public static readonly Text HomeNotFound = new(
        "This home is not shared with you exactly.",
        "Dit huis is niet precies met je gedeeld.");

    public static readonly Text HomeQuestOnlyForWhoSees = new(
        "A quest at a home is only for people who see that home exactly.",
        "Een quest bij een huis is alleen voor wie dat huis precies ziet.");

    public static readonly Text HomeCrewOnlyRough = new(
        "A crew only sees roughly where you live, because people who join later see it too.",
        "Een crew ziet alleen ongeveer waar je woont, omdat wie later bijkomt het ook ziet.");
}
