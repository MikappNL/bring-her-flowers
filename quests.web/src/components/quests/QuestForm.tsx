import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createQuest, updateQuest } from '../../api/quests';
import { questsKey } from '../../hooks/useQuests';
import { localized, useText } from '../../i18n/locale';
import { questKindIcons, questKindNames, questKinds, questPoints } from '../../lib/questKinds';
import { QuestKind, type Quest, type QuestRequest } from '../../types/api';
import { Button } from '../ui/Button';
import { FormError } from '../ui/FormError';
import { Sheet } from '../ui/Sheet';
import { TextField } from '../ui/TextField';

const texts = {
  newTitle: localized({ en: 'New quest', nl: 'Nieuwe quest' }),
  editTitle: localized({ en: 'Change quest', nl: 'Quest aanpassen' }),
  title: localized({ en: 'What is the quest?', nl: 'Wat is de quest?' }),
  titlePlaceholder: localized({ en: 'Bring her flowers', nl: 'Neem bloemen mee' }),
  kind: localized({ en: 'Kind', nl: 'Soort' }),
  description: localized({ en: 'Details (optional)', nl: 'Toelichting (mag leeg)' }),
  descriptionPlaceholder: localized({ en: 'Tulips, any colour', nl: 'Tulpen, maakt niet uit welke kleur' }),
  address: localized({ en: 'Address (optional)', nl: 'Adres (mag leeg)' }),
  addressHint: localized({ en: 'The pin on the map is the place; this line helps to find it.', nl: 'De pin op de kaart is de plek; deze regel helpt om hem te vinden.' }),
  points: localized({ en: 'Reward', nl: 'Beloning' }),
  pointsUnit: localized({ en: 'points', nl: 'punten' }),
  create: localized({ en: 'Drop the quest', nl: 'Zet de quest neer' }),
  save: localized({ en: 'Save', nl: 'Opslaan' }),
};

type Props = {
  /** The quest to change; without it a new one is made at `place`. */
  quest?: Quest;
  place: { latitude: number; longitude: number; address: string | null };
  onDone: (quest: Quest) => void;
  onClose: () => void;
};

export function QuestForm({ quest, place, onDone, onClose }: Props) {
  const t = useText();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState(quest?.title ?? '');
  const [kind, setKind] = useState<QuestKind>(quest?.kind ?? QuestKind.Flowers);
  const [description, setDescription] = useState(quest?.description ?? '');
  const [address, setAddress] = useState(quest?.address ?? place.address ?? '');
  const [points, setPoints] = useState(quest?.points ?? 25);

  const save = useMutation({
    mutationFn: (request: QuestRequest) => (quest ? updateQuest(quest.id, request) : createQuest(request)),
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({ queryKey: questsKey });
      onDone(saved);
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    save.mutate({
      title,
      kind,
      description: description || null,
      latitude: quest?.latitude ?? place.latitude,
      longitude: quest?.longitude ?? place.longitude,
      address: address || null,
      points,
    });
  }

  return (
    <Sheet title={t(quest ? texts.editTitle : texts.newTitle)} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <TextField
          label={t(texts.title)}
          placeholder={t(texts.titlePlaceholder)}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={60}
          required
        />
        <fieldset>
          <legend className="mb-2 text-[15px] text-on-night-muted">{t(texts.kind)}</legend>
          <div className="flex flex-wrap gap-2">
            {questKinds.map((option) => {
              const Icon = questKindIcons[option];
              return (
                <label
                  key={option}
                  className={`flex min-h-11 cursor-pointer items-center gap-1.5 border px-3 has-focus-visible:outline-3 has-focus-visible:outline-accent ${option === kind ? 'border-accent bg-accent text-on-accent' : 'border-night-line text-on-night'}`}
                >
                  <input type="radio" name="kind" value={option} checked={option === kind} onChange={() => setKind(option)} className="sr-only" />
                  <Icon size={16} aria-hidden="true" />
                  {t(questKindNames[option])}
                </label>
              );
            })}
          </div>
        </fieldset>
        <div>
          <label htmlFor="quest-description" className="mb-1 block text-[15px] text-on-night-muted">
            {t(texts.description)}
          </label>
          <textarea
            id="quest-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder={t(texts.descriptionPlaceholder)}
            maxLength={300}
            rows={3}
            className="w-full border border-night-line bg-night-raised p-3 text-base text-on-night placeholder:text-on-night-muted focus-visible:border-accent"
          />
        </div>
        <TextField label={t(texts.address)} hint={t(texts.addressHint)} value={address} onChange={(event) => setAddress(event.target.value)} maxLength={150} />
        <fieldset>
          <legend className="mb-2 text-[15px] text-on-night-muted">{t(texts.points)}</legend>
          <div className="grid grid-cols-4">
            {questPoints.map((option) => (
              <label
                key={option}
                className={`title grid min-h-12 cursor-pointer place-items-center border text-xl has-focus-visible:outline-3 has-focus-visible:outline-accent ${option === points ? 'border-accent bg-accent text-on-accent' : 'border-night-line text-on-night'}`}
              >
                <input type="radio" name="points" value={option} checked={option === points} onChange={() => setPoints(option)} className="sr-only" />
                <span>
                  +{option}
                  <span className="sr-only"> {t(texts.pointsUnit)}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <FormError error={save.error} />
        <Button type="submit" disabled={save.isPending}>
          {t(quest ? texts.save : texts.create)}
        </Button>
      </form>
    </Sheet>
  );
}
