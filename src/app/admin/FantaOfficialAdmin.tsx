'use client';
import { useState } from 'react';
import { Alert, Button, Chip, Stack, TextField, Typography } from '@mui/material';
import { requestJson } from '@/lib/clientApi';
import { parseOfficialAdmin, type OfficialAdmin } from '@/lib/fanta-official-contracts';
import { eventDate, localDate } from '@/components/secret-santa/SecretSantaAdmin';
import type { VotingAdmin } from '@/lib/official-voting-contracts';
import OfficialVotingAdmin from './OfficialVotingAdmin';
import OfficialScoreAdmin from './OfficialScoreAdmin';
import type {OfficialScoreStatus} from '@/lib/official-scoring-contracts';
import StartCorrections from './StartCorrections';

export default function FantaOfficialAdmin({ initial, voting, score, canPreview, published=false }: { initial: OfficialAdmin; voting: VotingAdmin | null; score: OfficialScoreStatus; canPreview: boolean; published?:boolean }) {
  const [game, setGame] = useState(initial);
  const [deadline, setDeadline] = useState(initial.teamClosesAt ? localDate(initial.teamClosesAt) : '');
  const [saving, setSaving] = useState(false), [error, setError] = useState(''), [saved, setSaved] = useState('');
  const names = new Map(game.participants.map(person => [person.id, `${person.firstName} ${person.lastName}`]));
  const teams = new Map(game.teams.map(team => [team.ownerId, team]));
  const complete = game.teams.filter(team => team.members.length === 7 && team.captainId !== null).length;

  async function refresh() {
    setSaving(true); setError(''); setSaved('');
    try {
      const current = await requestJson('/api/admin/fanta-official', parseOfficialAdmin);
      setGame(current); setDeadline(current.teamClosesAt ? localDate(current.teamClosesAt) : '');
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Aggiornamento non riuscito.'); }
    finally { setSaving(false); }
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (saving || !deadline || !Number.isFinite(Date.parse(deadline))) return;
    setSaving(true); setError(''); setSaved('');
    try {
      const updated = await requestJson('/api/admin/fanta-official', parseOfficialAdmin, {
        method: 'PATCH', body: JSON.stringify({ revision: game.revision, teamClosesAt: new Date(deadline).toISOString() }),
      });
      setGame(updated); setDeadline(updated.teamClosesAt ? localDate(updated.teamClosesAt) : '');
      setSaved('Scadenza salvata.');
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Salvataggio non riuscito.'); }
    finally { setSaving(false); }
  }
  return <Stack component="section" spacing={2} sx={{ p: { xs: 2, sm: 3 }, border: '1px solid', borderColor: 'divider', borderRadius: 4 }}>
    <Typography component="h2" variant="h5" sx={{ fontWeight: 700 }}>Fanta Claus</Typography>
    {voting&&<OfficialVotingAdmin initial={voting}/>}
    <OfficialScoreAdmin initial={score} canPreview={canPreview}/>
    {canPreview&&published&&<StartCorrections/>}
    <Stack component="form" spacing={1.5} onSubmit={event => void submit(event)}>
      <TextField required type="datetime-local" label="Scadenza squadre (ora del dispositivo)" value={deadline}
        onChange={event => setDeadline(event.target.value)} disabled={saving} slotProps={{ inputLabel: { shrink: true } }}/>
      <Button type="submit" variant="outlined" disabled={saving || !deadline}>Salva scadenza</Button>
    </Stack>
    {game.teamClosesAt && <Typography variant="body2">Scadenza: <time dateTime={game.teamClosesAt}>{eventDate(game.teamClosesAt)}</time></Typography>}
    {saved && <Alert severity="success" role="status">{saved}</Alert>}
    {error && <Alert severity="error">{error}</Alert>}
    <Stack direction="row" justifyContent="space-between" alignItems="center" gap={1} flexWrap="wrap">
      <Typography component="h3" variant="h6">Squadre complete · {complete}/{game.participants.length}</Typography>
      <Button color="secondary" disabled={saving} onClick={() => void refresh()}>Aggiorna squadre</Button>
    </Stack>
    <Stack component="ul" spacing={1} sx={{ listStyle: 'none', p: 0, m: 0 }}>
      {game.participants.map(person => {
        const team = teams.get(person.id);
        const state = !team ? 'Da creare' : team.members.length === 7 && team.captainId ? 'Completa' : 'Incompleta';
        return <li key={person.id}>
          <details>
            <Stack component="summary" direction="row" gap={1} alignItems="center" sx={{ cursor: 'pointer', py: 1, borderBottom: '1px solid', borderColor: 'divider' }}>
              <Typography sx={{ flex: 1, overflowWrap: 'anywhere' }}>{person.firstName} {person.lastName}</Typography>
              <Chip size="small" label={state} color={state === 'Completa' ? 'success' : 'default'}/>
            </Stack>
            {team && <Stack component="ol" spacing={0.5} sx={{ pl: 4, py: 1, m: 0 }}>
              {team.members.map(id => <li key={id}><Typography>{names.get(id)}{id === team.captainId ? ' · Capitano' : ''}</Typography></li>)}
            </Stack>}
          </details>
        </li>;
      })}
    </Stack>
  </Stack>;
}
