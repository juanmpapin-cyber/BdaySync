import { useState } from 'react';
import { Link } from 'react-router-dom';
import { copy } from '../copy/es';
import type { Person } from '../domain/types';
import { useDataStore } from '../store/dataStore';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/EmptyState';
import { Field, SelectInput, TextInput } from '../ui/Field';
import { Tag } from '../ui/Tag';
import { formatBirthday } from '../ui/format';
import { PersonDrawer } from '../app/drawers/PersonDrawer';

export function People() {
  const teams = useDataStore((s) => s.teams);
  const people = useDataStore((s) => s.people);
  const [teamFilter, setTeamFilter] = useState('');
  const [search, setSearch] = useState('');
  const [showInactive, setShowInactive] = useState(false);
  const [editing, setEditing] = useState<{ person?: Person } | null>(null);

  if (teams.length === 0) {
    return (
      <section className="section">
        <h2>{copy.people.title}</h2>
        <EmptyState
          title={copy.people.noTeams}
          body=""
          action={<Link to="/equipos">{copy.people.goToTeams}</Link>}
        />
      </section>
    );
  }

  const teamName = (id: string) => teams.find((t) => t.id === id)?.name ?? '—';
  const q = search.trim().toLowerCase();
  const visible = people
    .filter((p) => showInactive || p.active)
    .filter((p) => teamFilter === '' || p.teamId === teamFilter)
    .filter((p) => q === '' || p.name.toLowerCase().includes(q))
    .sort((a, b) => a.name.localeCompare(b.name, 'es'));

  return (
    <section className="section">
      <div className="section-head">
        <h2>{copy.people.title}</h2>
        <div className="row-actions">
          <Button variant="primary" onClick={() => setEditing({})}>{copy.people.new}</Button>
        </div>
      </div>

      <div className="filters">
        <Field label={copy.people.search} htmlFor="people-search">
          <TextInput id="people-search" value={search} onChange={(e) => setSearch(e.target.value)} />
        </Field>
        <Field label={copy.people.filterTeam} htmlFor="people-team">
          <SelectInput
            id="people-team"
            options={[{ value: '', label: copy.people.allTeams }, ...teams.map((t) => ({ value: t.id, label: t.name }))]}
            value={teamFilter}
            onChange={(e) => setTeamFilter(e.target.value)}
          />
        </Field>
        <label className="checkbox">
          <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} />{' '}
          {copy.people.showInactive}
        </label>
      </div>

      {visible.length === 0 ? (
        <p className="text-muted">{copy.people.empty}</p>
      ) : (
        <div className="table-scroll">
          <table className="table">
            <thead>
              <tr>
                <th>{copy.people.colName}</th>
                <th>{copy.people.colBirthday}</th>
                <th>{copy.people.colTeam}</th>
                <th>{copy.people.colTags}</th>
                <th>{copy.people.colEmail}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {visible.map((p) => (
                <tr key={p.id}>
                  <td>{p.name}</td>
                  <td>{formatBirthday(p.birthday)}</td>
                  <td>{teamName(p.teamId)}</td>
                  <td>
                    {p.active ? null : <Tag tone="neutral">{copy.people.tagInactive}</Tag>}
                    {p.excludedFromParticipating ? <Tag tone="outline">{copy.people.tagNoParticipa}</Tag> : null}
                    {p.excludedFromOrganizing ? <Tag tone="outline">{copy.people.tagNoOrganiza}</Tag> : null}
                  </td>
                  <td>{p.email ?? '—'}</td>
                  <td>
                    <Button variant="ghost" onClick={() => setEditing({ person: p })}>{copy.people.edit}</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing === null ? null : (
        <PersonDrawer
          open
          {...(editing.person === undefined ? {} : { person: editing.person })}
          onClose={() => setEditing(null)}
        />
      )}
    </section>
  );
}
