import { heutigerMonat, jahrVon } from '../data/werte';

interface Props {
  geburt: number | null;
  berufsstart: number | null;
  rente: number | null;
}

const BIS_ALTER = 90 * 12;

/** Das Leben als Linie: Geburt, Berufsstart, heute, Rente. Füllt sich mit den Angaben. */
export function Lebenslinie({ geburt, berufsstart, rente }: Props) {
  const heute = heutigerMonat();
  const start = geburt ?? 0;
  const ort = (m: number) => Math.min(100, Math.max(0, ((m - start) / BIS_ALTER) * 100));
  const jetzt = geburt === null ? 0 : ort(heute);
  const beruf = berufsstart === null ? null : ort(berufsstart);
  const ziel = rente === null ? null : ort(rente);

  const beschreibung =
    geburt === null
      ? 'Ihre Lebenslinie. Sie füllt sich mit Ihren Angaben.'
      : [
          `Ihre Lebenslinie: geboren ${jahrVon(geburt)}`,
          berufsstart !== null && `Berufsstart ${jahrVon(berufsstart)}`,
          `heute ${jahrVon(heute)}`,
          rente !== null && `Rente ab ${jahrVon(rente)}`,
        ]
          .filter(Boolean)
          .join(', ');

  return (
    <div
      class={`linie${geburt === null ? ' linie-leer' : ''}`}
      role="img"
      aria-label={beschreibung}
    >
      <div class="linie-bahn">
        {geburt !== null && (
          <>
            {beruf !== null && (
              <i
                class="strecke arbeit"
                style={{ left: `${beruf}%`, width: `${Math.max(0, jetzt - beruf)}%` }}
              />
            )}
            {beruf !== null && ziel !== null && (
              <i
                class="strecke kommend"
                style={{ left: `${jetzt}%`, width: `${Math.max(0, ziel - jetzt)}%` }}
              />
            )}
            {ziel !== null && (
              <i class="strecke rente" style={{ left: `${ziel}%`, width: `${100 - ziel}%` }} />
            )}
            <b class="punkt heute" style={{ left: `${jetzt}%` }} />
            {ziel !== null && <b class="punkt ziel" style={{ left: `${ziel}%` }} />}
          </>
        )}
      </div>
      {geburt !== null && (
        <div class="linie-text">
          <span class="oben" style={{ left: `${jetzt}%` }}>
            Heute
          </span>
          {beruf !== null && jetzt - beruf > 9 && (
            <span class="unten" style={{ left: `${beruf}%` }}>
              Berufsstart {jahrVon(berufsstart!)}
            </span>
          )}
          {ziel !== null && (
            <span class="unten ziel-text" style={{ left: `${ziel}%` }}>
              Rente {jahrVon(rente!)}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
