import type { ComponentChildren } from 'preact';
import type { QuellenId } from '../data/belege';
import { Quellenzeile } from './Quellen';

interface KarteProps {
  titel: string;
  text?: ComponentChildren;
  quellen: readonly QuellenId[];
  children: ComponentChildren;
  klasse?: string;
}

export function Karte({ titel, text, quellen, children, klasse = '' }: KarteProps) {
  return (
    <section class={`karte ${klasse}`}>
      <h2>{titel}</h2>
      {text && <p class="karte-text">{text}</p>}
      {children}
      <Quellenzeile ids={quellen} />
    </section>
  );
}
