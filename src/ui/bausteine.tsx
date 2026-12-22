import type { ComponentChildren } from 'preact';

interface FeldProps {
  id: string;
  label: string;
  hilfe?: ComponentChildren;
  fehler?: string | undefined;
  children: ComponentChildren;
}

/** Zeile in einer gruppierten Liste: Bezeichnung links, Bedienelement rechts. */
export function Feld({ id, label, hilfe, fehler, children }: FeldProps) {
  return (
    <div class="feld">
      <div class="feld-zeile">
        <label for={id}>{label}</label>
        {children}
      </div>
      {hilfe && (
        <p class="hilfe" id={`${id}-hilfe`}>
          {hilfe}
        </p>
      )}
      {fehler && (
        <p class="fehler" id={`${id}-fehler`}>
          {fehler}
        </p>
      )}
    </div>
  );
}

export const beschrieben = (id: string, hilfe: boolean, fehler?: string) => ({
  'aria-describedby':
    [hilfe && `${id}-hilfe`, fehler && `${id}-fehler`].filter(Boolean).join(' ') || undefined,
  'aria-invalid': fehler ? true : undefined,
});

interface TextProps {
  id: string;
  label: string;
  wert: string;
  setze: (s: string) => void;
  hilfe?: ComponentChildren;
  fehler?: string | undefined;
  einheit?: string;
  platzhalter?: string;
  art?: 'text' | 'numeric' | 'decimal';
  autocomplete?: string;
  /** Bringt die Eingabe beim Verlassen des Feldes in Form. */
  ordne?: (s: string) => string;
}

export function Textfeld(p: TextProps) {
  return (
    <Feld id={p.id} label={p.label} hilfe={p.hilfe} fehler={p.fehler}>
      <span class="eingabe">
        <input
          id={p.id}
          type="text"
          inputMode={p.art ?? 'text'}
          autoComplete={p.autocomplete ?? 'off'}
          placeholder={p.platzhalter}
          value={p.wert}
          onInput={(e) => p.setze(e.currentTarget.value)}
          onBlur={() => p.ordne && p.ordne(p.wert) !== p.wert && p.setze(p.ordne(p.wert))}
          {...beschrieben(p.id, !!p.hilfe, p.fehler)}
        />
        {p.einheit && <span class="einheit">{p.einheit}</span>}
      </span>
    </Feld>
  );
}

interface StepperProps {
  id: string;
  label: string;
  wert: number;
  max: number;
  setze: (n: number) => void;
  hilfe?: ComponentChildren;
  fehler?: string | undefined;
}

export function Stepper({ id, label, wert, max, setze, hilfe, fehler }: StepperProps) {
  return (
    <div class="feld" role="group" aria-labelledby={`${id}-label`}>
      <div class="feld-zeile">
        <span id={`${id}-label`}>{label}</span>
        <span class="stepper">
          <button
            type="button"
            aria-label={`${label}: weniger`}
            disabled={wert <= 0}
            onClick={() => setze(wert - 1)}
          >
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M5 10h10" />
            </svg>
          </button>
          <output id={id} aria-live="polite">
            {wert}
          </output>
          <button
            type="button"
            aria-label={`${label}: mehr`}
            disabled={wert >= max}
            onClick={() => setze(wert + 1)}
          >
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M5 10h10M10 5v10" />
            </svg>
          </button>
        </span>
      </div>
      {hilfe && <p class="hilfe">{hilfe}</p>}
      {fehler && (
        <p class="fehler" role="alert">
          {fehler}
        </p>
      )}
    </div>
  );
}

interface SchalterProps {
  id: string;
  label: string;
  an: boolean;
  setze: (b: boolean) => void;
  hilfe?: ComponentChildren;
}

export function Schalter({ id, label, an, setze, hilfe }: SchalterProps) {
  return (
    <Feld id={id} label={label} hilfe={hilfe}>
      <input
        id={id}
        class="schalter"
        type="checkbox"
        role="switch"
        checked={an}
        onChange={(e) => setze(e.currentTarget.checked)}
        {...beschrieben(id, !!hilfe)}
      />
    </Feld>
  );
}

interface SegmenteProps<T extends string> {
  name: string;
  legende: string;
  wert: T;
  optionen: readonly (readonly [T, string])[];
  setze: (t: T) => void;
}

export function Segmente<T extends string>(p: SegmenteProps<T>) {
  return (
    <fieldset class="segmente">
      <legend class="nur-vorlesen">{p.legende}</legend>
      {p.optionen.map(([wert, text]) => (
        <label key={wert}>
          <input
            type="radio"
            name={p.name}
            value={wert}
            checked={p.wert === wert}
            onChange={() => p.setze(wert)}
          />
          <span>{text}</span>
        </label>
      ))}
    </fieldset>
  );
}
