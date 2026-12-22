import { quelle, type QuellenId } from '../data/belege';

const Verweis = ({ id }: { id: QuellenId }) => {
  const q = quelle(id);
  return (
    <a href={q.url} target="_blank" rel="noopener noreferrer" title={q.titel}>
      {q.kurz}
    </a>
  );
};

/** Verweise mit Komma getrennt. */
export function Verweise({ ids }: { ids: readonly QuellenId[] }) {
  return (
    <>
      {ids.map((id, i) => (
        <span key={id}>
          {i > 0 && ', '}
          <Verweis id={id} />
        </span>
      ))}
    </>
  );
}

/** Quellen am Fuß einer Karte. */
export function Quellenzeile({ ids }: { ids: readonly QuellenId[] }) {
  if (!ids.length) return null;
  return (
    <p class="quellen">
      Quellen: <Verweise ids={ids} />
    </p>
  );
}
