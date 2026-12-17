import { crewFills } from '../../lib/crewLook';
import type { HangoutTierId } from '../../lib/hangout';
import type { CrewColour } from '../../types/api';

type Props = { tier: HangoutTierId; colour: CrewColour; size: number };

// The flats' windows that are lit, as column and row, so the building does not look like a grid of the same squares.
const flatLit = new Set(['0,1', '2,0', '1,2', '0,3', '2,3']);

/**
 * A crew's hangout as our own flat drawing: a white building on night blue, with the lights, the flag or the flame in
 * the crew's colour. Drawn on a 48 grid, so every step reads at its own size.
 */
export function HangoutIcon({ tier, colour, size }: Props) {
  const lit = crewFills[colour];
  const white = 'fill-on-night';
  const dark = 'fill-night';

  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
      {tier === 'Camp' && (
        <>
          <polygon points="5,40 19,12 33,40" className={white} />
          <polygon points="19,24 14,40 24,40" className={dark} />
          <path d="M35 41 45 37M35 37l10 4" className="stroke-on-night" strokeWidth={2.5} strokeLinecap="round" />
          <path d="M40 35c-4-2-4-7 0-12 1 3 4 4 4 8 0 2-2 4-4 4z" className={lit} />
        </>
      )}
      {tier === 'Caravan' && (
        <>
          <rect x="4" y="14" width="34" height="21" rx="4" className={white} />
          <rect x="9" y="19" width="11" height="7" className={lit} />
          <rect x="26" y="19" width="7" height="16" className={dark} />
          <path d="M38 32l7 3" className="stroke-on-night" strokeWidth={2.5} strokeLinecap="round" />
          <circle cx="16" cy="37" r="5" className={`${white} stroke-night`} strokeWidth={2} />
          <circle cx="16" cy="37" r="1.6" className={dark} />
        </>
      )}
      {tier === 'Clubhouse' && (
        <>
          <path d="M24 3v10" className="stroke-on-night" strokeWidth={2} />
          <polygon points="24,3 32,6 24,9" className={lit} />
          <polygon points="6,25 24,12 42,25" className={white} />
          <rect x="9" y="25" width="30" height="17" className={white} />
          <rect x="21" y="32" width="7" height="10" className={dark} />
          <rect x="12" y="28" width="6" height="6" className={lit} />
          <rect x="31" y="28" width="6" height="6" className={lit} />
        </>
      )}
      {tier === 'Flat' && (
        <>
          <rect x="10" y="6" width="28" height="37" className={white} />
          {[0, 1, 2, 3, 4].flatMap((row) =>
            [0, 1, 2]
              .filter((column) => !(row === 4 && column === 1))
              .map((column) => (
                <rect key={`${column},${row}`} x={14 + column * 8} y={10 + row * 6.5} width="5" height="4" className={flatLit.has(`${column},${row}`) ? lit : dark} />
              )),
          )}
          <rect x="21" y="36" width="6" height="7" className={dark} />
        </>
      )}
      {tier === 'Tower' && (
        <>
          <path d="M24 1v7" className="stroke-on-night" strokeWidth={2} />
          <circle cx="24" cy="2" r="1.6" className={lit} />
          <polygon points="15,44 18,8 30,8 33,44" className={white} />
          {[0, 1, 2, 3, 4, 5, 6].map((row) => (
            <rect key={row} x={19 - row * 0.4} y={12 + row * 4.4} width={10 + row * 0.8} height="2" className={row === 1 || row === 4 ? lit : dark} />
          ))}
        </>
      )}
      {tier === 'Penthouse' && (
        <>
          <path d="M30 0v7" className="stroke-on-night" strokeWidth={2} />
          <rect x="9" y="7" width="30" height="2.5" className={white} />
          <rect x="11" y="9.5" width="26" height="7" className={lit} />
          <path d="M18 9.5v7M26 9.5v7" className="stroke-night" strokeWidth={1.2} />
          <rect x="13" y="16.5" width="22" height="28" className={white} />
          {[0, 1, 2, 3, 4].flatMap((row) =>
            [0, 1, 2].map((column) => <rect key={`${column},${row}`} x={16 + column * 6.5} y={20 + row * 5} width="3.5" height="3" className={dark} />),
          )}
        </>
      )}
    </svg>
  );
}
