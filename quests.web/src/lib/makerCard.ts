// Kept on the device, like the sound and the map: the card is a one-time note, not something to sync across phones.
const countKey = 'questsDone';
const doneKey = 'makerCardDone';

/** Someone shows they like the app by playing it, so the card waits for this many completed quests. */
export const makerCardAfter = 3;

export function countQuestDone(): void {
  if (localStorage.getItem(doneKey)) return;
  localStorage.setItem(countKey, String(Number(localStorage.getItem(countKey) ?? 0) + 1));
}

export function showMakerCard(): boolean {
  return !localStorage.getItem(doneKey) && Number(localStorage.getItem(countKey) ?? 0) >= makerCardAfter;
}

export function makerCardDone(): void {
  localStorage.setItem(doneKey, 'yes');
  localStorage.removeItem(countKey);
}
