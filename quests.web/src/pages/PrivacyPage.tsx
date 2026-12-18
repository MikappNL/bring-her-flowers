import { ArrowLeft } from 'lucide-react';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { localized, useText } from '../i18n/locale';
import { appName } from '../lib/app';

type Section = { title: string; body: string[] };

// Says only what the app really does. When it starts doing something new with data, this page changes in the same PR.
const content = localized<{ title: string; lead: string; back: string; sections: Section[] }>({
  en: {
    title: 'Privacy',
    lead: `${appName} is a free project of Mikapp (Mika Schmitz, Landgraaf, the Netherlands). It keeps only what the game needs, and never sells or shares it.`,
    back: 'Back to the map',
    sections: [
      {
        title: 'What we keep',
        body: [
          'Your name, colour and emoji, and your language.',
          'The quests you make: what to do, the place on the map, the address line and the reward.',
          'The crews you are in and their names, colours, emblems and hangout (a place on the map its captain chose, which only the crew sees), who sees which quest, who completed it, and your points, in total and per crew.',
          'Whom a captain took out of a crew, so they cannot come back in through its links. Nobody is told. If you leave a crew yourself, you can always come back.',
          'Whether you said you are in on a quest with a start time that everyone does. Everyone who sees that quest sees it, until you take it back.',
          'A quest behind a QR code is the exception: whoever scans it sees the quest, not the crew, and its maker sees how many did it, not who.',
          'Your friends, who asked whom to be friends, the friend links you made until they are used or a week has passed, and whom you blocked. Nobody is told when you say no, remove a friend or block someone.',
          'Your e-mail address, only once you add it to keep your account.',
          'If you add a passkey: its public half and the name of the device. Your fingerprint or face never leaves your device.',
          'If you set up an authenticator app: its secret key, encrypted, so the codes from the app can be checked.',
          'In the Android app, if you allow notifications: the address Google gives your phone for them, kept with your sign-in on that phone. Signing out removes it.',
        ],
      },
      {
        title: 'Where it goes',
        body: [
          'Everything is stored on servers of Render in Frankfurt, Germany.',
          'Our e-mails go out through Resend, an e-mail service from the United States. It receives only your address and the mail itself: a code, a note that your sign-in changed, a note that someone tried to add your address to another account, or the title of a quest someone made for you with their name. Turn the quest mails off under your profile.',
          'The map is drawn from OpenFreeMap, with data from OpenStreetMap. Your browser asks them for map pieces, so they see your internet address, but not who you are.',
          'An address you search for goes through our server to Photon by komoot, and if that finds nothing, to the Dutch government\'s address register (PDOK). That way they never see who searches.',
          'Notifications in the Android app go through Firebase Cloud Messaging by Google: it receives your phone\'s notification address and the notification itself, such as the title of a quest and the name of who made it.',
          'Only when you tap “Route” on a quest, its place (the pin and its address) goes to the maps app you choose, such as Google Maps or Apple Maps, which works out the way. That app has its own privacy rules.',
        ],
      },
      {
        title: 'What we do not do',
        body: [
          'No ad networks, no tracking and no analytics. Once, after three completed quests, the app shows a note about Mikapp, its maker; a link to mikapp.nl only says it came from Questpin, never who you are.',
          'No cookies: your device keeps a key that keeps you signed in, your choices for the map and the sound, and how many quests you completed until that note has shown.',
          'We never receive where you are, only your home if you share it (see below). If you allow it, your device uses your location to open the map where you are and show you on it; it stays on your device. It also remembers the last place it found, to about 100 m, so the map opens there at once next time; signing out forgets it. A quest only has the place its maker chose. For a quest that is ticked off at the spot, your device compares your location with the pin; we still never receive it.',
          'Your home, if you put it on the map, is kept on your device too, for your account only, and we never receive it while only you see it. Once you share it with friends or a crew, our server keeps its place and who may see it, so they see it too: exactly, or as a circle of about 400 m round a point we pick at random. When nobody sees it any more, we delete it. Taking it away, or deleting your account, removes it. A quest at a friend\'s home is only for people who see that home exactly, and goes as soon as one of them no longer does.',
        ],
      },
      {
        title: 'Your choice',
        body: [
          'Delete your account under your profile, and everything you made goes at once. Points others earned on your quests stay theirs.',
          'Questions? Get in touch through mikapp.nl/contact.',
        ],
      },
    ],
  },
  nl: {
    title: 'Privacy',
    lead: `${appName} is een gratis project van Mikapp (Mika Schmitz, Landgraaf). Het bewaart alleen wat het spel nodig heeft, en verkoopt of deelt dat nooit.`,
    back: 'Terug naar de kaart',
    sections: [
      {
        title: 'Wat we bewaren',
        body: [
          'Je naam, kleur en emoji, en je taal.',
          'De quests die je maakt: wat er moet gebeuren, de plek op de kaart, de adresregel en de beloning.',
          'In welke crews je zit en hun namen, kleuren, emblemen en hangout (een plek op de kaart die de kapitein koos en die alleen de crew ziet), wie welke quest ziet, wie hem voltooide, en je punten, in totaal en per crew.',
          'Wie de kapitein uit een crew haalde, zodat diegene niet via de links van die crew terugkomt. Niemand krijgt daar bericht van. Verlaat je zelf een crew, dan kun je altijd terug.',
          'Of je hebt gezegd dat je erbij bent bij een quest met een begintijd die iedereen doet. Iedereen die die quest ziet, ziet dat, tot je het terugdraait.',
          'Een quest achter een QR-code is de uitzondering: wie hem scant ziet de quest, niet de crew, en de maker ziet hoeveel mensen hem deden, niet wie.',
          'Je vrienden, wie wie als vriend vroeg, de vriendenlinks die je maakte tot ze gebruikt zijn of een week oud, en wie je blokkeerde. Niemand krijgt bericht als je nee zegt, een vriend weghaalt of iemand blokkeert.',
          'Je e-mailadres, pas als je dat toevoegt om je account te bewaren.',
          'Als je een toegangssleutel toevoegt: de openbare helft ervan en de naam van het apparaat. Je vingerafdruk of gezicht verlaat je apparaat nooit.',
          'Als je een authenticator-app instelt: de geheime sleutel ervan, versleuteld, zodat we de codes uit de app kunnen controleren.',
          'In de Android-app, als je meldingen toestaat: het adres dat Google je telefoon daarvoor geeft, bewaard bij je login op die telefoon. Uitloggen haalt het weg.',
        ],
      },
      {
        title: 'Waar het naartoe gaat',
        body: [
          'Alles staat op servers van Render in Frankfurt, Duitsland.',
          'Onze mails gaan via Resend, een e-maildienst uit de Verenigde Staten. Die krijgt alleen je adres en de mail zelf: een code, een berichtje dat je manier van inloggen veranderde, een berichtje dat iemand je adres aan een ander account wilde toevoegen, of de titel van een quest die iemand voor je maakte, met diens naam. Zet de questmails uit onder je profiel.',
          'De kaart komt van OpenFreeMap, met gegevens van OpenStreetMap. Je browser vraagt hun om stukjes kaart, dus zij zien je internetadres, maar niet wie je bent.',
          'Een adres dat je zoekt gaat via onze server naar Photon van komoot, en als die niets vindt naar het adressenregister van de overheid (PDOK). Zo zien zij nooit wie er zoekt.',
          'Meldingen in de Android-app gaan via Firebase Cloud Messaging van Google: dat krijgt het meldingsadres van je telefoon en de melding zelf, zoals de titel van een quest en de naam van wie hem maakte.',
          'Alleen als je bij een quest op “Route” tikt, gaat de plek (de pin en het adres) naar de kaarten-app die je kiest, zoals Google Maps of Apple Kaarten, die de weg uitzoekt. Die app heeft zijn eigen privacyregels.',
        ],
      },
      {
        title: 'Wat we niet doen',
        body: [
          'Geen advertentienetwerken, geen tracking en geen statistieken. Eén keer, na drie voltooide quests, toont de app een berichtje over Mikapp, de maker; een link naar mikapp.nl zegt alleen dat je van Questpin komt, nooit wie je bent.',
          'Geen cookies: je apparaat bewaart een sleutel die je ingelogd houdt, je keuzes voor de kaart en het geluid, en hoeveel quests je voltooide tot dat berichtje is getoond.',
          'We krijgen nooit te zien waar je bent, alleen je huis als je het deelt (zie hieronder). Als je het toestaat, gebruikt je apparaat je locatie om de kaart te openen waar je bent en jou erop te tonen; die blijft op je apparaat. Het onthoudt ook de laatste plek die het vond, tot op zo\'n 100 m, zodat de kaart daar de volgende keer meteen opent; uitloggen wist die. Een quest heeft alleen de plek die de maker koos. Bij een quest die je op de plek afvinkt, vergelijkt je apparaat je locatie met de pin; ook dan krijgen wij hem niet.',
          'Je huis, als je het op de kaart zet, blijft ook op je apparaat, alleen bij je eigen account, en zolang alleen jij het ziet, krijgen wij het niet. Deel je het met vrienden of een crew, dan bewaart onze server de plek en wie het mag zien, zodat zij het ook zien: precies, of als een cirkel van ongeveer 400 m rond een punt dat wij willekeurig kiezen. Ziet niemand het meer, dan wissen we het. Weghalen, of je account verwijderen, wist het. Een quest bij het huis van een vriend is alleen voor wie dat huis precies ziet, en verdwijnt zodra een van hen dat niet meer doet.',
        ],
      },
      {
        title: 'Jij beslist',
        body: [
          'Verwijder je account onder je profiel, en alles wat je maakte is meteen weg. Punten die anderen met jouw quests verdienden, blijven van hen.',
          'Vragen? Neem contact op via mikapp.nl/contact.',
        ],
      },
    ],
  },
});

export function PrivacyPage() {
  const t = useText();
  const page = t(content);

  return (
    <main className="min-h-full bg-night px-4 py-6 text-on-night">
      <div className="mx-auto max-w-2xl">
        <div className="flex items-center justify-between gap-3">
          <a href="/" className="flex min-h-11 items-center gap-1.5 text-on-night-muted underline underline-offset-4 hover:text-on-night">
            <ArrowLeft size={18} aria-hidden="true" />
            {page.back}
          </a>
          <LanguageSwitch />
        </div>
        <h1 className="title mt-6 border-t-4 border-accent pt-4 text-5xl">{page.title}</h1>
        <p className="mt-3 text-lg">{page.lead}</p>
        {page.sections.map((section) => (
          <section key={section.title} className="mt-8">
            <h2 className="title text-2xl">{section.title}</h2>
            <ul className="mt-2 flex list-disc flex-col gap-2 pl-5 marker:text-accent">
              {section.body.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
