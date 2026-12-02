import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { copy } from '../copy/es';
import { collectionTotals, syncContributors } from '../domain/collection';
import type { Celebration, Collection, Contributor } from '../domain/types';
import { isOwnCelebration } from '../domain/visibility';
import { useDataStore } from '../store/dataStore';
import { useSessionStore } from '../store/sessionStore';
import { useUiStore } from '../store/uiStore';
import { Button } from '../ui/Button';
import { Field, NumberInput, TextInput, Textarea } from '../ui/Field';
import { formatDay, formatMoney } from '../ui/format';

/** '' → undefined; cualquier otra cosa → número entero >= 0. */
function parseAmount(raw: string): number | undefined {
  if (raw.trim() === '') return undefined;
  const n = Math.round(Number(raw));
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

function setOptional<K extends 'giftCost' | 'giftDescription' | 'notes'>(
  c: Collection, key: K, value: Collection[K] | undefined,
): Collection {
  const next = { ...c };
  if (value === undefined || value === '') delete next[key];
  else next[key] = value;
  return next;
}

export function MyBirthdayDetail() {
  const { celebrationId } = useParams();
  const mine = useDataStore((s) => s.mine);
  const email = useSessionStore((s) => s.email);
  const celebration = mine.find((c) => c.id === celebrationId);

  if (celebration === undefined || isOwnCelebration(celebration, email)) {
    return (
      <section className="section">
        <p>{copy.mine.notFound}</p>
        <Link to="/mis-cumpleanos">{copy.mine.back}</Link>
      </section>
    );
  }
  // El editor se monta recién con la celebración cargada: su borrador parte de la colecta guardada.
  return <CollectionEditor key={celebration.id} celebration={celebration} />;
}

function CollectionEditor({ celebration }: { celebration: Celebration }) {
  const people = useDataStore((s) => s.people);
  const settings = useDataStore((s) => s.settings);
  const saveCollection = useDataStore((s) => s.saveCollection);
  const showToast = useUiStore((s) => s.showToast);
  const [draft, setDraft] = useState<Collection | undefined>(celebration.collection);
  const [search, setSearch] = useState('');

  const currency = settings.currency;
  const money = (n: number) => formatMoney(n, currency);

  function buildList() {
    setDraft((d) => syncContributors(d, people, celebration.personId, settings.defaultAmountPerPerson ?? 0));
  }

  function patchContributor(id: string, patch: (c: Contributor) => Contributor) {
    setDraft((d) => {
      const who = d?.contributors[id];
      if (d === undefined || who === undefined) return d;
      return { ...d, contributors: { ...d.contributors, [id]: patch(who) } };
    });
  }

  async function save() {
    if (draft === undefined) return;
    try {
      await saveCollection(celebration.id, draft);
      showToast(copy.mine.saved);
    } catch (e) {
      showToast(e instanceof Error ? e.message : String(e));
    }
  }

  const totals = draft === undefined ? null : collectionTotals(draft);
  const q = search.trim().toLowerCase();
  const contributors = draft === undefined ? [] : Object.entries(draft.contributors)
    .filter(([, c]) => q === '' || c.name.toLowerCase().includes(q))
    .sort(([, a], [, b]) => a.name.localeCompare(b.name, 'es'));

  return (
    <>
      <section className="section">
        <Link to="/mis-cumpleanos">{copy.mine.back}</Link>
        <h2>{copy.mine.detailTitle(celebration.personName)}</h2>
        <p className="text-muted">{formatDay(celebration.date)}</p>
      </section>

      <section className="section">
        <div className="section-head">
          <h3>{copy.mine.contributors}</h3>
          <div className="row-actions">
            <Button variant={draft === undefined ? 'primary' : 'secondary'} onClick={buildList}>
              {draft === undefined ? copy.mine.buildList : copy.mine.updateList}
            </Button>
          </div>
        </div>
        <p className="text-muted">{copy.mine.contributorsHelp}</p>

        {draft === undefined || totals === null ? null : (
          <>
            <div className="stat-row">
              {[
                [copy.mine.totalExpected, totals.expected],
                [copy.mine.totalCollected, totals.collected],
                [copy.mine.totalPending, totals.pending],
                [copy.mine.totalGift, totals.giftCost],
                [copy.mine.totalBalance, totals.balance],
              ].map(([label, value]) => (
                <div className="stat" key={label}>
                  <div className="stat-value">{money(value as number)}</div>
                  <div className="stat-label">{label}</div>
                </div>
              ))}
            </div>

            <div className="filters">
              <Field label={copy.mine.amountPerPerson} htmlFor="col-amount">
                <NumberInput
                  id="col-amount"
                  step="1"
                  value={String(draft.amountPerPerson)}
                  onChange={(e) => setDraft({ ...draft, amountPerPerson: parseAmount(e.target.value) ?? 0 })}
                />
              </Field>
              <Field label={copy.mine.search} htmlFor="col-search">
                <TextInput id="col-search" value={search} onChange={(e) => setSearch(e.target.value)} />
              </Field>
            </div>

            <div className="table-scroll">
              <table className="table">
                <thead>
                  <tr>
                    <th>{copy.mine.colName}</th>
                    <th>{copy.mine.colPaid}</th>
                    <th>{copy.mine.colAmount}</th>
                  </tr>
                </thead>
                <tbody>
                  {contributors.map(([id, c]) => (
                    <tr key={id}>
                      <td>{c.name}</td>
                      <td>
                        <input
                          type="checkbox"
                          aria-label={copy.mine.paidLabel(c.name)}
                          checked={c.paid}
                          onChange={(e) => patchContributor(id, (w) => ({ ...w, paid: e.target.checked }))}
                        />
                      </td>
                      <td>
                        <NumberInput
                          step="1"
                          aria-label={copy.mine.amountLabel(c.name)}
                          placeholder={String(draft.amountPerPerson)}
                          value={c.amount === undefined ? '' : String(c.amount)}
                          onChange={(e) => patchContributor(id, (w) => {
                            const { amount: _a, ...rest } = w;
                            const amount = parseAmount(e.target.value);
                            return amount === undefined ? rest : { ...rest, amount };
                          })}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {draft === undefined ? null : (
        <section className="section">
          <h3>{copy.mine.gift}</h3>
          <Field label={copy.mine.giftDescription} htmlFor="col-gift">
            <TextInput
              id="col-gift"
              value={draft.giftDescription ?? ''}
              onChange={(e) => setDraft(setOptional(draft, 'giftDescription', e.target.value))}
            />
          </Field>
          <Field label={copy.mine.giftCost} htmlFor="col-gift-cost">
            <NumberInput
              id="col-gift-cost"
              step="1"
              value={draft.giftCost === undefined ? '' : String(draft.giftCost)}
              onChange={(e) => setDraft(setOptional(draft, 'giftCost', parseAmount(e.target.value)))}
            />
          </Field>
          <Field label={copy.mine.notes} htmlFor="col-notes">
            <Textarea
              id="col-notes"
              value={draft.notes ?? ''}
              onChange={(e) => setDraft(setOptional(draft, 'notes', e.target.value))}
            />
          </Field>
          <Button variant="primary" onClick={() => void save()}>{copy.mine.save}</Button>
        </section>
      )}
    </>
  );
}
