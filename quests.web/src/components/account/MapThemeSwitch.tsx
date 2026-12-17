import { useMapTheme } from '../../hooks/useMapTheme';
import { localized, useText, type Localized } from '../../i18n/locale';
import { saveMapTheme } from '../../lib/mapTheme';
import { mapThemes, type MapTheme } from '../../map/palette';

const themeNames: Record<MapTheme, Localized<string>> = {
  city: localized({ en: 'City', nl: 'Stad' }),
  oldMap: localized({ en: 'Old map', nl: 'Oude kaart' }),
  north: localized({ en: 'North', nl: 'Noorden' }),
};

const texts = {
  legend: localized({ en: 'Map', nl: 'Kaart' }),
};

/** Switches at once, so the map behind the profile shows the choice. */
export function MapThemeSwitch() {
  const t = useText();
  const current = useMapTheme();

  return (
    <fieldset>
      <legend className="mb-2 text-[15px] text-on-night-muted">{t(texts.legend)}</legend>
      <div className="flex flex-wrap gap-2">
        {(Object.keys(mapThemes) as MapTheme[]).map((theme) => {
          const palette = mapThemes[theme];
          return (
            <button
              key={theme}
              type="button"
              aria-pressed={theme === current}
              onClick={() => saveMapTheme(theme)}
              className={`flex min-h-11 cursor-pointer items-center gap-2 border-2 px-3 ${theme === current ? 'border-accent text-on-night' : 'border-night-line text-on-night-muted hover:text-on-night'}`}
            >
              {/* A swatch of the theme's own land and water, so the choice shows before it is made. */}
              <span aria-hidden="true" className="flex size-5 overflow-hidden">
                <span className="w-1/2" style={{ background: palette.land }} />
                <span className="w-1/2" style={{ background: palette.water }} />
              </span>
              {t(themeNames[theme])}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
