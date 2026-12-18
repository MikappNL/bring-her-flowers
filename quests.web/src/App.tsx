import { useCallback, useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Map as MapLibreMap } from 'maplibre-gl';
import { LocateFixed, Plus } from 'lucide-react';
import { ApiError } from './api/client';
import { joinInvite, previewInvite } from './api/invites';
import { joinCrew, previewCrewInvite, setHangout } from './api/crews';
import { acceptFriendLink, crewForFriend, previewFriendLink } from './api/friends';
import { CrewsSheet } from './components/crews/CrewsSheet';
import { HangoutCard, HangoutPin } from './components/crews/Hangout';
import { HomeCard, HomePin, RoughHomeLabel, SharedHomeCard, homeSize } from './components/home/HomePin';
import { HomeSheet } from './components/home/HomeSheet';
import { AdminSheet } from './components/admin/AdminSheet';
import { getAdminStats } from './api/admin';
import { MapView, type MapMarker } from './map/MapView';
import type { TappedPlace } from './map/tappedPlace';
import { startView } from './map/startView';
import { Avatar } from './components/account/Avatar';
import { TopBar } from './components/TopBar';
import { ProfileSheet } from './components/account/ProfileSheet';
import { Intro } from './components/account/Intro';
import { isDone } from './lib/questDone';
import { timeProgress, timeState } from './lib/questTime';
import { useNow } from './hooks/useNow';
import { WelcomeCard } from './components/account/WelcomeCard';
import { CompleteButton } from './components/quests/CompleteButton';
import { MakerActions } from './components/quests/MakerActions';
import { RemovedBar } from './components/quests/RemovedBar';
import { QuestComplete } from './components/quests/QuestComplete';
import { MakerCard } from './components/account/MakerNote';
import { countQuestDone, makerCardDone, showMakerCard } from './lib/makerCard';
import { PlacePicker } from './components/quests/PlacePicker';
import { QuestCard } from './components/quests/QuestCard';
import { QuestForm } from './components/quests/QuestForm';
import { QuestPin } from './components/quests/QuestPin';
import { Button } from './components/ui/Button';
import { FormError } from './components/ui/FormError';
import { crewsKey, useCrews } from './hooks/useCrews';
import { friendsKey } from './hooks/useFriends';
import { useHome } from './hooks/useHome';
import { ownHomeKey, sharedHomesKey, useOwnHome, useSharedHomes } from './hooks/useHomes';
import { shareHome } from './api/home';
import { saveHome } from './lib/home';
import { homeTiles, peopleWhoSee, type HomeTile } from './lib/homes';
import { inShownCrew, savedCrewId, saveCrewId, shownCrewId } from './lib/crewFilter';
import { crewLooks } from './lib/crewLook';
import { hangoutTier } from './lib/hangout';
import { meKey, useMe } from './hooks/useMe';
import { savePushToken, updateMe } from './api/me';
import { startPush } from './native/push';
import { useMyLocation } from './hooks/useMyLocation';
import { questsKey, useQuests } from './hooks/useQuests';
import { useQuestRemoval } from './hooks/useQuestRemoval';
import { localized, useLocale, useText, type Localized } from './i18n/locale';
import { inviteLink } from './lib/invite';
import { readLastPlace } from './lib/lastPlace';
import { sessionKey } from './lib/session';
import type { Person, Quest } from './types/api';

const texts = {
  map: localized({ en: 'Quest map', nl: 'Questkaart' }),
  example: localized({ en: 'Example', nl: 'Voorbeeld' }),
  newQuest: localized({ en: 'New quest', nl: 'Nieuwe quest' }),
  unreachable: localized({
    en: 'We cannot reach the quests right now. Check your connection.',
    nl: 'We kunnen de quests nu niet bereiken. Controleer je verbinding.',
  }),
  retry: localized({ en: 'Try again', nl: 'Opnieuw proberen' }),
  you: localized({ en: 'You are here', nl: 'Hier ben jij' }),
  finding: localized({ en: 'Finding where you are', nl: 'We zoeken waar je bent' }),
  ok: localized({ en: 'OK', nl: 'Oké' }),
};

// Shows a visitor how a quest looks before they sign in; it is marked as an example.
const exampleQuest: Localized<Quest> = (() => {
  const base = {
    id: 'example',
    kind: 'Flowers',
    latitude: 52.3731,
    longitude: 4.8927,
    address: 'Dam, Amsterdam',
    points: 50,
    maker: { id: 'example', name: 'Jess', colour: 'Pink', emoji: null },
    crewId: 'example',
    forWholeCrew: false,
    isMine: false,
    shareCode: null,
    invitees: [] as Quest['invitees'],
    completedBy: null,
    completedOn: null,
    createdOn: '',
    everyoneCompletes: false,
    completions: [] as Quest['completions'],
    doneByMe: false,
    isPublic: false,
    completionCount: 0,
    onlyAtSpot: false,
    atHomeOf: null,
    startsOn: null,
    endsOn: null,
    going: [] as Quest['going'],
    goingByMe: false,
  } as const;
  return localized({
    en: { ...base, title: 'Bring her flowers', description: 'Tulips, any colour. Surprise me.' },
    nl: { ...base, title: 'Neem bloemen mee', description: 'Tulpen, maakt niet uit welke kleur. Verras me.' },
  });
})();

type Mode =
  | { kind: 'browse' }
  // hangoutFor: the crew whose hangout the captain is placing, instead of a new quest; home: their own home.
  | { kind: 'placing'; at?: TappedPlace; hangoutFor?: string; home?: boolean; crewId?: string; inviteeId?: string }
  | { kind: 'form'; quest?: Quest; place: { latitude: number; longitude: number; address: string | null }; crewId?: string; inviteeId?: string; homeOf?: Person };

export function App() {
  const t = useText();
  const { setLocale } = useLocale();
  const me = useMe();
  const queryClient = useQueryClient();
  // These need only the session key, like /me, so they go out beside it rather than one round trip after it. While /me
  // has failed they wait: after a 401 the session is gone, and an API out of reach gets "Try again", which asks /me and
  // so lets them go out beside it again.
  const meFailed = me.isError && !me.data;
  const besideMe = sessionKey() !== null && !meFailed;
  const quests = useQuests(besideMe);
  const crews = useCrews(besideMe);
  const [invite, setInvite] = useState(() => inviteLink(location.pathname));
  const [savedCrew, setSavedCrew] = useState(savedCrewId);
  const crewId = shownCrewId(savedCrew, crews.data ?? []);
  const [people, setPeople] = useState<'crews' | 'friends' | null>(null);
  // Someone who opens a link already knows why they came, so only a visit without one starts with the intro.
  const [introDone, setIntroDone] = useState(invite !== null);
  const [map, setMap] = useState<MapLibreMap | null>(null);
  const [mode, setMode] = useState<Mode>({ kind: 'browse' });
  const [selectedId, setSelectedId] = useState<string | null>('example');
  const [profileOpen, setProfileOpen] = useState(false);
  const [homeOpen, setHomeOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [celebrating, setCelebrating] = useState<number | null>(null);
  const [makerCard, setMakerCard] = useState(showMakerCard);
  // The card waits for the celebration to end, so the moment of the quest stays its own.
  const endCelebration = useCallback(() => {
    setCelebrating(null);
    setMakerCard(showMakerCard());
  }, []);

  const language = me.data?.language;
  useEffect(() => {
    // The account's language wins over the device's, so every device of theirs speaks the same.
    if (language) setLocale(language === 'Nl' ? 'nl' : 'en');
  }, [language, setLocale]);

  function showCrew(id: string | null) {
    saveCrewId(id);
    setSavedCrew(id);
  }

  const removal = useQuestRemoval();
  // A quest waiting for its undo window to end is already gone for the maker.
  const now = useNow();
  // A quest that ran out leaves the map of whoever did not do it; the maker keeps it, faded, to change or remove.
  const ownQuests = inShownCrew(quests.data ?? [], crewId, crews.data ?? []).filter(
    (quest) => quest.id !== removal.pending && (quest.isMine || isDone(quest) || timeState(quest, now) !== 'ended'),
  );
  const finished = (quest: Quest) => isDone(quest) || timeState(quest, now) === 'ended';
  const doneCount = ownQuests.filter(finished).length;
  const hideCompleted = me.data?.hideCompleted ?? false;
  // A done quest someone just picked stays, so ticking one off never makes its card vanish under the finger.
  const visible = hideCompleted ? ownQuests.filter((quest) => !finished(quest) || quest.id === selectedId) : ownQuests;
  const signedIn = me.data !== undefined;
  const shown = signedIn ? visible : [t(exampleQuest)];
  const selected = shown.find((quest) => quest.id === selectedId) ?? null;
  // Hangouts are only ever in the crews someone is in, so only the crew sees them; the map's crew choice holds too.
  const hangouts = signedIn ? (crews.data ?? []).filter((crew) => crew.hangout && (crewId === null || crew.id === crewId)) : [];
  const selectedHangout = hangouts.find((crew) => `hangout-${crew.id}` === selectedId) ?? null;
  const home = useHome(me.data?.id);
  const ownHome = useOwnHome(besideMe);
  const sharedHomes = useSharedHomes(besideMe);
  // A question that is switched off still finishes its retries (and those of the homes' minute), so they stop here: an
  // unreachable start sent 21 requests in 75 s without this, and sends 5.
  useEffect(() => {
    if (meFailed) for (const queryKey of [questsKey, crewsKey, ownHomeKey, sharedHomesKey]) void queryClient.cancelQueries({ queryKey });
  }, [meFailed, queryClient]);
  const homeShares = ownHome.data?.shares ?? [];
  const tiles = homeTiles(home && me.data ? { owner: me.data, latitude: home.latitude, longitude: home.longitude } : null, sharedHomes.data ?? []);
  const tileId = (tile: HomeTile) => (tile.own ? 'home' : `home-${tile.owners[0].id}`);
  const selectedTile = tiles.find((tile) => tileId(tile) === selectedId) ?? null;
  const roughHomes = (sharedHomes.data ?? []).filter((shared) => !shared.exact);

  // A shared home lives on the server too, so a new device gets it back instead of starting without one.
  const serverLatitude = ownHome.data?.latitude ?? null;
  const serverLongitude = ownHome.data?.longitude ?? null;
  const meId = me.data?.id;
  const hasHome = home !== null;
  useEffect(() => {
    if (meId && serverLatitude !== null && serverLongitude !== null && !hasHome) {
      saveHome(meId, { latitude: serverLatitude, longitude: serverLongitude, address: null });
    }
  }, [meId, serverLatitude, serverLongitude, hasHome]);

  // A quest at a friend's home goes to a crew the two share, like any quest for a friend, and starts for that friend.
  const questAtHome = useMutation({
    mutationFn: async (tile: HomeTile) => ({ crew: await crewForFriend(tile.owners[0].id), tile }),
    onSuccess: async ({ crew, tile }) => {
      await queryClient.invalidateQueries({ queryKey: crewsKey });
      if (crewId !== null && crewId !== crew.id) showCrew(crew.id);
      setSelectedId(null);
      const owner = tile.owners[0];
      setMode({ kind: 'form', place: { latitude: tile.latitude, longitude: tile.longitude, address: null }, crewId: crew.id, inviteeId: owner.id, homeOf: owner });
    },
  });

  const moveSharedHome = useMutation({
    mutationFn: ({ latitude, longitude }: { latitude: number; longitude: number }) => shareHome(latitude, longitude, homeShares),
    onSuccess: (result) => queryClient.setQueryData(ownHomeKey, result),
  });

  const placeHangout = useMutation({
    mutationFn: ({ id, latitude, longitude }: { id: string; latitude: number; longitude: number }) => setHangout(id, latitude, longitude),
    onSuccess: async (crew) => {
      await queryClient.invalidateQueries({ queryKey: crewsKey });
      setSelectedId(`hangout-${crew.id}`);
    },
  });

  const { location: myLocation, find } = useMyLocation(signedIn);

  // Read once: someone who played before sees the map open where they were last, not in Amsterdam.
  const [lastPlace] = useState(() => (sessionKey() === null ? null : readLastPlace()));

  // The map moves into place once. A quest's link flies to that quest instead, when the join is done.
  const started = useRef(invite?.kind === 'quest');
  const startOn = useRef<[number, number] | null>(null);
  // Opened on the last place, the map follows the fresh fix once, unless it moved in the meantime (a drag, a quest).
  const awaitingFix = useRef(false);
  // The quests can be in before /me, and a failed question counts as fetched too, also while it is asked again (after
  // signing in): the map starts once someone is signed in and the last question for their quests has its answer.
  const questsLoaded = signedIn && quests.isFetched && !quests.isFetching;
  useEffect(() => {
    if (!map || started.current || !questsLoaded) return;
    if (startOn.current) {
      started.current = true;
      map.jumpTo({ center: startOn.current, zoom: 15 });
      return;
    }
    const view = startView({ location: myLocation, lastPlace, quests: quests.data ?? [] });
    if (!view) return;
    started.current = true;
    if (view.kind === 'here') map.jumpTo({ center: view.center, zoom: 14 });
    if (view.kind === 'quests') map.fitBounds(view.corners, { padding: 96, maxZoom: 15, duration: 0 });
    if (myLocation === 'finding') {
      awaitingFix.current = true;
      map.once('movestart', () => (awaitingFix.current = false));
    }
  }, [map, myLocation, lastPlace, questsLoaded, quests.data]);
  useEffect(() => {
    if (!map || !awaitingFix.current || typeof myLocation !== 'object') return;
    awaitingFix.current = false;
    map.flyTo({ center: [myLocation.longitude, myLocation.latitude] });
  }, [map, myLocation]);
  // The first start on a device knows no last place: rather than a map of Amsterdam that jumps away, a calm wait.
  const findingFirstPlace = !lastPlace && invite?.kind !== 'quest' && (myLocation === 'finding' || !questsLoaded);

  const signedOut = !me.data && (sessionKey() === null || (me.error instanceof ApiError && me.error.status === 401));

  // A quest's or crew's link: before a name is chosen it shows what it is, after that it joins at once.
  // Only the admin's account gets an answer; for everyone else it is a 404 and nothing shows.
  const adminStats = useQuery({
    queryKey: ['admin-stats'],
    queryFn: getAdminStats,
    enabled: !!me.data?.email,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const preview = useQuery({
    queryKey: ['invite', invite?.kind, invite?.code],
    queryFn: () => previewInvite(invite!.code),
    enabled: invite?.kind === 'quest' && signedOut,
    retry: false,
  });
  const crewPreview = useQuery({
    queryKey: ['crew-invite', invite?.code],
    queryFn: () => previewCrewInvite(invite!.code),
    enabled: invite?.kind === 'crew' && signedOut,
    retry: false,
  });
  const friendPreview = useQuery({
    queryKey: ['friend-link', invite?.code],
    queryFn: () => previewFriendLink(invite!.code),
    enabled: invite?.kind === 'friend' && signedOut,
    retry: false,
  });

  function leaveInvite() {
    history.replaceState(null, '', '/');
    setInvite(null);
  }

  const join = useMutation({
    mutationFn: async (link: NonNullable<typeof invite>) => {
      if (link.kind === 'crew') return { crew: await joinCrew(link.code) };
      if (link.kind === 'friend') return { friend: await acceptFriendLink(link.code) };
      return { quest: await joinInvite(link.code) };
    },
    onSuccess: async ({ quest, crew, friend }) => {
      // The first load of a new guest's quests can still be on its way from before the join. Without data yet, an
      // invalidation would wait for that load instead of asking again, and the joined quest would not show.
      await queryClient.cancelQueries({ queryKey: questsKey });
      await queryClient.cancelQueries({ queryKey: crewsKey });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: questsKey }),
        queryClient.invalidateQueries({ queryKey: crewsKey }),
      ]);
      if (quest) {
        setSelectedId(quest.id);
        map?.flyTo({ center: [quest.longitude, quest.latitude], zoom: 15 });
      }
      // A crew someone just joined is the one they want to see.
      if (crew) showCrew(crew.id);
      // A new friend shows among the others, where a quest for them is one tap away.
      if (friend) {
        await queryClient.invalidateQueries({ queryKey: friendsKey });
        setPeople('friends');
      }
      leaveInvite();
    },
  });

  const toggleHidden = useMutation({
    mutationFn: () => updateMe({ hideCompleted: !hideCompleted }),
    onSuccess: (updated) => queryClient.setQueryData(meKey, updated),
  });

  const joinIdle = join.isIdle;
  const mutateJoin = join.mutate;
  useEffect(() => {
    if (signedIn && invite && joinIdle) mutateJoin(invite);
  }, [signedIn, invite, joinIdle, mutateJoin]);
  // The app on a phone: notifications for new quests and done ones. Tapping one opens that quest on the map.
  const mapRef = useRef(map);
  useEffect(() => {
    mapRef.current = map;
  }, [map]);
  useEffect(() => {
    if (!signedIn) return;
    return startPush({
      onToken: (token) => void savePushToken(token).catch(() => {}),
      onOpen: async (questId) => {
        await queryClient.refetchQueries({ queryKey: questsKey });
        const quest = queryClient.getQueryData<Quest[]>(questsKey)?.find((q) => q.id === questId);
        if (!quest) return;
        showCrew(quest.crewId);
        setSelectedId(quest.id);
        const center: [number, number] = [quest.longitude, quest.latitude];
        // Tapped while the app was closed, the map may not be there yet; it then starts on the quest.
        if (mapRef.current && started.current) mapRef.current.flyTo({ center, zoom: 15 });
        else startOn.current = center;
      },
      onOpenFriends: () => setPeople('friends'),
      onReceived: () => {
        void queryClient.invalidateQueries({ queryKey: questsKey });
        void queryClient.invalidateQueries({ queryKey: friendsKey });
      },
    });
  }, [signedIn, queryClient]);

  const unreachable = !me.data && !signedOut && me.isError;

  function card(quest: Quest) {
    return (
      <QuestCard quest={quest} tag={quest.id === 'example' ? t(texts.example) : undefined} onClose={() => setSelectedId(null)} viewerId={me.data?.id}>
        {quest.isMine && (
          <MakerActions
            quest={quest}
            crewName={crews.data?.find((crew) => crew.id === quest.crewId)?.name ?? null}
            onEdit={() => setMode({ kind: 'form', quest, place: { latitude: quest.latitude, longitude: quest.longitude, address: quest.address } })}
            onRemove={() => {
              setSelectedId(null);
              removal.start(quest.id);
            }}
          />
        )}
        {!quest.isMine && !isDone(quest) && timeState(quest, now) !== 'ended' && quest.id !== 'example' && (
          <CompleteButton
            quest={quest}
            me={me.data}
            onCompleted={(done) => {
              countQuestDone();
              setCelebrating(done.points);
            }}
            onTooFar={(fix) => {
              // Shows them where they are now, next to the circle they have to get into.
              find();
              map?.fitBounds(
                [
                  [Math.min(fix.longitude, quest.longitude), Math.min(fix.latitude, quest.latitude)],
                  [Math.max(fix.longitude, quest.longitude), Math.max(fix.latitude, quest.latitude)],
                ],
                { padding: { top: 120, bottom: 380, left: 64, right: 64 }, maxZoom: 16 },
              );
            }}
          />
        )}
      </QuestCard>
    );
  }

  const here: MapMarker[] =
    me.data && typeof myLocation === 'object'
      ? [
          {
            id: 'me',
            lng: myLocation.longitude,
            lat: myLocation.latitude,
            anchor: 'center',
            fixed: true,
            content: (
              <span role="img" aria-label={t(texts.you)} className="block border-2 border-night shadow-[0_2px_6px_rgb(0_0_0/0.35)]">
                <Avatar name={me.data.name} colour={me.data.colour} emoji={me.data.emoji} className="size-7 text-base" />
              </span>
            ),
          },
        ]
      : [];

  const looks = crewLooks(crews.data ?? []);
  const crewNames = new Map((crews.data ?? []).map((crew) => [crew.id, crew.name]));

  const markers: MapMarker[] =
    mode.kind === 'placing'
      ? []
      : here.concat(tiles.map((tile) => ({
          id: tileId(tile),
          lng: tile.longitude,
          lat: tile.latitude,
          // The tile and the name under it.
          height: homeSize + 28,
          content: (
            <div className="relative">
              <HomePin
                tile={tile}
                shared={homeShares.length > 0}
                selected={selectedTile === tile}
                onSelect={() => setSelectedId(selectedTile === tile ? null : tileId(tile))}
              />
              {selectedTile === tile && <div className="absolute bottom-0 left-full ml-2 hidden w-sm md:block">{homeCard(tile)}</div>}
            </div>
          ),
        })), roughHomes.map((shared) => ({
          id: `rough-${shared.owner.id}`,
          lng: shared.longitude,
          lat: shared.latitude,
          anchor: 'center' as const,
          content: <RoughHomeLabel owner={shared.owner} />,
        })), hangouts.map((crew) => ({
          id: `hangout-${crew.id}`,
          lng: crew.hangout!.longitude,
          lat: crew.hangout!.latitude,
          // The square and the crew's name under it.
          height: hangoutTier(crew.members.length).size + 28,
          content: (
            <div className="relative">
              <HangoutPin
                crew={crew}
                selected={selectedHangout?.id === crew.id}
                onSelect={() => setSelectedId(selectedHangout?.id === crew.id ? null : `hangout-${crew.id}`)}
              />
              {selectedHangout?.id === crew.id && (
                <div className="absolute bottom-0 left-full ml-2 hidden w-sm md:block">{hangoutCard(crew)}</div>
              )}
            </div>
          ),
        })), shown.map((quest) => ({
          id: quest.id,
          lng: quest.longitude,
          lat: quest.latitude,
          content: (
            <div className="relative">
              <QuestPin
                kind={quest.kind}
                done={isDone(quest)}
                time={timeState(quest, now)}
                progress={timeProgress(quest, now)}
                mine={quest.isMine}
                label={looks.has(quest.crewId) ? `${quest.title} (${crewNames.get(quest.crewId)})` : quest.title}
                crew={looks.get(quest.crewId)}
                selected={quest.id === selectedId}
                onSelect={() => setSelectedId(quest.id === selectedId ? null : quest.id)}
              />
              {me.data && quest.id === selectedId && (
                <div className="absolute bottom-0 left-full ml-2 hidden w-sm md:block">{card(quest)}</div>
              )}
            </div>
          ),
        })));

  function homeCard(tile: HomeTile) {
    if (!tile.own) return <SharedHomeCard tile={tile} onNewQuest={() => questAtHome.mutate(tile)} onClose={() => setSelectedId(null)} />;
    return (
      <HomeCard
        home={home!}
        tile={tile}
        seenBy={peopleWhoSee(homeShares, crews.data ?? [], me.data!.id)}
        onNewQuest={() => {
          setSelectedId(null);
          setMode({ kind: 'form', place: { latitude: tile.latitude, longitude: tile.longitude, address: home!.address } });
        }}
        onClose={() => setSelectedId(null)}
        onOpen={() => {
          setSelectedId(null);
          setHomeOpen(true);
        }}
      />
    );
  }

  function hangoutCard(crew: NonNullable<typeof selectedHangout>) {
    return (
      <HangoutCard
        crew={crew}
        onClose={() => setSelectedId(null)}
        onNewQuest={() => {
          setSelectedId(null);
          setMode({ kind: 'form', place: { latitude: crew.hangout!.latitude, longitude: crew.hangout!.longitude, address: null }, crewId: crew.id });
        }}
      />
    );
  }

  let bottom = null;
  if (signedOut && !introDone) bottom = <Intro onStart={() => setIntroDone(true)} />;
  else if (signedOut) bottom = <WelcomeCard invite={preview.data} crewInvite={crewPreview.data} friendInvite={friendPreview.data} />;
  else if (join.isError)
    bottom = (
      <div className="card-line relative w-full max-w-sm bg-night p-4">
        <FormError error={join.error} />
        <Button
          className="mt-3 w-full"
          onClick={() => {
            // In one event, so the join does not start again in between.
            join.reset();
            leaveInvite();
          }}
        >
          {t(texts.ok)}
        </Button>
      </div>
    );
  else if (unreachable)
    bottom = (
      <div role="alert" className="card-line relative w-full max-w-sm bg-night p-4">
        <p>{t(texts.unreachable)}</p>
        <Button className="mt-3 w-full" onClick={() => me.refetch()}>
          {t(texts.retry)}
        </Button>
      </div>
    );
  else if (me.data && mode.kind === 'browse')
    bottom = (
      <div className="flex w-full max-w-sm flex-col gap-3">
        {(removal.pending || removal.failed) && (
          <RemovedBar
            failed={removal.failed}
            onUndo={() => {
              const id = removal.pending;
              removal.undo();
              setSelectedId(id);
            }}
            onDismiss={removal.dismiss}
            onHold={removal.hold}
            onRelease={removal.release}
          />
        )}
        {makerCard && !selected && !selectedHangout && !selectedTile && (
          <MakerCard
            onDone={() => {
              makerCardDone();
              setMakerCard(false);
            }}
          />
        )}
        {selected && <div className="md:hidden">{card(selected)}</div>}
        {selectedHangout && <div className="md:hidden">{hangoutCard(selectedHangout)}</div>}
        {selectedTile && <div className="md:hidden">{homeCard(selectedTile)}</div>}
        {(placeHangout.isError || moveSharedHome.isError || questAtHome.isError) && (
          <div className="bg-night p-3">
            <FormError error={placeHangout.error ?? moveSharedHome.error ?? questAtHome.error} />
          </div>
        )}
        {/* An open quest of someone else has its own main button, "Done it!", and a hangout "New quest here"; one pink button at a time. */}
        {!(selected && !selected.isMine && !isDone(selected) && selected.id !== 'example') && !selectedHangout && !selectedTile && (
        <Button
          className="flex items-center justify-center gap-2"
          onClick={() => {
            setSelectedId(null);
            setMode({ kind: 'placing' });
          }}
        >
          <Plus size={22} strokeWidth={3} aria-hidden="true" />
          {t(texts.newQuest)}
        </Button>
        )}
      </div>
    );

  return (
    <main className="relative h-full overflow-hidden">
      <MapView
        label={t(texts.map)}
        center={lastPlace ? [lastPlace.longitude, lastPlace.latitude] : [exampleQuest.en.longitude, exampleQuest.en.latitude]}
        zoom={lastPlace ? 14 : 15}
        markers={markers}
        spot={selected?.onlyAtSpot && !isDone(selected) && timeState(selected, now) === 'open' ? selected : null}
        areas={roughHomes.map((shared) => ({ latitude: shared.latitude, longitude: shared.longitude, radius: shared.radiusMetres ?? 400 }))}
        onReady={setMap}
        onTap={(place) => {
          // While placing, any spot moves the pin. An open card closes first, so a tap beside it never starts a quest;
          // otherwise only a place with an icon starts one, so a stray tap on the map never does.
          if (mode.kind === 'placing') setMode({ ...mode, at: place });
          else if (mode.kind === 'browse' && (selected || selectedHangout)) setSelectedId(null);
          else if (mode.kind === 'browse' && me.data && place.name) {
            setSelectedId(null);
            setMode({ kind: 'placing', at: place });
          }
        }}
      />
      {findingFirstPlace && !signedOut && !unreachable && mode.kind === 'browse' && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-night text-on-night-muted" role="status">
          <LocateFixed size={28} aria-hidden="true" />
          <p>{t(texts.finding)}</p>
        </div>
      )}
      {mode.kind !== 'placing' && (
        <TopBar
          me={me.data}
          onOpenProfile={() => setProfileOpen(true)}
          doneCount={doneCount}
          onToggleHidden={() => toggleHidden.mutate()}
          crews={crews.data ?? []}
          crewId={crewId}
          onShowCrew={showCrew}
          onOpenCrews={() => setPeople('crews')}
          onOpenAdmin={adminStats.data ? () => {
            setAdminOpen(true);
            adminStats.refetch();
          } : undefined}
          onLocate={() => find((place) => map?.flyTo({ center: [place.longitude, place.latitude], zoom: 15 }))}
        />
      )}
      {bottom && (
        <div className="absolute inset-x-0 bottom-0 z-10 flex justify-center p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:justify-start">
          {bottom}
        </div>
      )}
      {mode.kind === 'placing' && map && (
        <PlacePicker
          map={map}
          at={mode.at}
          onPick={(place) => {
            if (mode.home) {
              saveHome(me.data!.id, place);
              // Whoever sees it sees it move along; the rough circle moves with it, on the server.
              if (homeShares.length > 0) moveSharedHome.mutate(place);
              setSelectedId('home');
              return setMode({ kind: 'browse' });
            }
            if (!mode.hangoutFor) return setMode({ kind: 'form', place, crewId: mode.crewId, inviteeId: mode.inviteeId });
            placeHangout.mutate({ id: mode.hangoutFor, latitude: place.latitude, longitude: place.longitude });
            setMode({ kind: 'browse' });
          }}
          onCancel={() => setMode({ kind: 'browse' })}
        />
      )}
      {mode.kind === 'form' && (
        <QuestForm
          quest={mode.quest}
          crews={crews.data ?? []}
          crewId={mode.crewId ?? crewId}
          meId={me.data!.id}
          inviteeId={mode.inviteeId}
          homeOf={mode.homeOf}
          ownHome={home}
          place={mode.place}
          onDone={(saved) => {
            setSelectedId(saved.id);
            setMode({ kind: 'browse' });
          }}
          onClose={() => setMode({ kind: 'browse' })}
        />
      )}
      {celebrating !== null && <QuestComplete points={celebrating} onClose={endCelebration} />}
      {profileOpen && me.data && (
        <ProfileSheet
          me={me.data}
          hasHome={home !== null}
          onOpenHome={() => {
            setProfileOpen(false);
            setHomeOpen(true);
          }}
          onClose={() => setProfileOpen(false)}
        />
      )}
      {homeOpen && me.data && (
        <HomeSheet
          meId={me.data.id}
          onClose={() => setHomeOpen(false)}
          onPlace={() => {
            // Moving starts where it stands now, so a small move stays a small move.
            if (home) map?.jumpTo({ center: [home.longitude, home.latitude], zoom: Math.max(map.getZoom(), 16) });
            setHomeOpen(false);
            setSelectedId(null);
            setMode({ kind: 'placing', home: true });
          }}
        />
      )}
      {adminOpen && adminStats.data && <AdminSheet stats={adminStats.data} onClose={() => setAdminOpen(false)} />}
      {people && me.data && (
        <CrewsSheet
          meId={me.data.id}
          meName={me.data.name}
          openCrewId={crewId}
          startOnFriends={people === 'friends'}
          onClose={() => setPeople(null)}
          onQuestFor={(crew, friend) => {
            // The map keeps showing every crew, or moves to this one, so the new quest shows once it is dropped.
            if (crewId !== null && crewId !== crew.id) showCrew(crew.id);
            setPeople(null);
            setSelectedId(null);
            setMode({ kind: 'placing', crewId: crew.id, inviteeId: friend.id });
          }}
          onPlaceHangout={(id) => {
            // Moving starts where it stands now, so a small move stays a small move.
            const now = crews.data?.find((crew) => crew.id === id)?.hangout;
            if (now) map?.jumpTo({ center: [now.longitude, now.latitude], zoom: Math.max(map.getZoom(), 16) });
            setPeople(null);
            setSelectedId(null);
            setMode({ kind: 'placing', hangoutFor: id });
          }}
        />
      )}
    </main>
  );
}
