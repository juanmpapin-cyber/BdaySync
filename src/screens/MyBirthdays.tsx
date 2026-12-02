import { Link } from 'react-router-dom';
import { copy } from '../copy/es';
import { collectionTotals } from '../domain/collection';
import type { Celebration } from '../domain/types';
import { isOwnCelebration } from '../domain/visibility';
import { useDataStore } from '../store/dataStore';
import { useSessionStore } from '../store/sessionStore';
import { formatDay, formatMoney } from '../ui/format';

function CelebrationList({ items }: { items: Celebration[] }) {
  const currency = useDataStore((s) => s.settings.currency);
  return (
    <ul className="birthday-list">
      {items.map((c) => {
        const totals = c.collection === undefined ? null : collectionTotals(c.collection);
        return (
          <li key={c.id}>
            <Link to={`/mis-cumpleanos/${c.id}`}>{formatDay(c.date)} · {c.personName}</Link>
            <span className="text-muted">
              {totals === null
                ? copy.mine.noCollection
                : copy.mine.collectedOf(formatMoney(totals.collected, currency), formatMoney(totals.expected, currency))}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function MyBirthdays() {
  const mine = useDataStore((s) => s.mine);
  const today = useDataStore((s) => s.today)();
  const email = useSessionStore((s) => s.email);

  const visible = mine.filter((c) => !isOwnCelebration(c, email));
  const upcoming = visible.filter((c) => c.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  const past = visible.filter((c) => c.date < today).sort((a, b) => b.date.localeCompare(a.date));

  return (
    <section className="section">
      <h2>{copy.mine.title}</h2>
      <p className="text-muted">{copy.mine.intro}</p>
      {visible.length === 0 ? (
        <p>{copy.mine.empty}</p>
      ) : (
        <>
          {upcoming.length === 0 ? <p>{copy.mine.emptyUpcoming}</p> : <CelebrationList items={upcoming} />}
          {past.length === 0 ? null : (
            <details>
              <summary>{copy.mine.past}</summary>
              <CelebrationList items={past} />
            </details>
          )}
        </>
      )}
    </section>
  );
}
