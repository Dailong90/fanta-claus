'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Button, Box } from '@mui/material';
import TeamAlbum from '@/components/team-album/TeamAlbum';
import { requestJson } from '@/lib/clientApi';
import { useHydrated } from '@/lib/useHydrated';
import { parseOfficialFanta, type OfficialFanta } from '@/lib/fanta-official-contracts';

type Selection = { members: string[]; captainId: string | null };
type Pending = { selection: Selection; resolve: (persisted: boolean) => void };
const selected = (game: OfficialFanta): Selection => ({ members: game.team?.members ?? [], captainId: game.team?.captainId ?? null });
const same = (a: Selection, b: Selection) => a.captainId === b.captainId && a.members.length === b.members.length && a.members.every(id => b.members.includes(id));
function parseGame(value: unknown): OfficialFanta {
  const game = parseOfficialFanta(value);
  if (!game) throw new Error('Fanta Claus non disponibile.');
  return game;
}

export default function OfficialSquadView({ initial }: { initial: OfficialFanta }) {
  const router = useRouter(), hydrated = useHydrated();
  const [game, setGame] = useState(initial), [draft, setDraft] = useState(() => selected(initial));
  const [now, setNow] = useState(initial.now);
  const [sending, setSending] = useState<Selection | null>(null);
  const [saving, setSaving] = useState(false), [stale, setStale] = useState(false), [error, setError] = useState('');
  const confirmed = useRef(initial), queue = useRef<Pending[]>([]);
  const inFlight = useRef(false), uncertain = useRef(false), mounted = useRef(true);
  const clockOffset = useRef(0);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    clockOffset.current = Date.now() - Date.parse(initial.now);
    const tick = () => setNow(new Date(Date.now() - clockOffset.current).toISOString());
    const timer = window.setInterval(tick, 1000);
    const poll = async () => {
      if (inFlight.current || document.visibilityState === 'hidden') return;
      inFlight.current = true;
      try {
        const fresh = await requestJson('/api/fanta/team', parseGame);
        confirmed.current = fresh;
        clockOffset.current = Date.now() - Date.parse(fresh.now);
        if (mounted.current) { setGame(fresh); setDraft(selected(fresh)); setNow(fresh.now); }
      } catch { /* The next save or explicit refresh reports the error. */ }
      finally { inFlight.current = false; if (queue.current.length) void drain(); }
    };
    const interval = window.setInterval(() => { void poll(); }, 15000);
    const onFocus = () => { void poll(); };
    window.addEventListener('focus', onFocus);
    return () => { window.clearInterval(timer); window.clearInterval(interval); window.removeEventListener('focus', onFocus); };
  }, [initial.now]);

  async function drain() {
    if (inFlight.current) return;
    inFlight.current = true; setSaving(true);
    try {
      while (queue.current.length) {
        const batch = queue.current.splice(0), target = batch[batch.length - 1].selection;
        if (mounted.current) setSending(target);
        try {
          const saved = await requestJson('/api/fanta/team', parseGame, {
            method: 'PATCH', body: JSON.stringify({ revision: confirmed.current.revision, ...target }),
          });
          confirmed.current = saved; const accepted = selected(saved);
          clockOffset.current = Date.now() - Date.parse(saved.now);
          if (mounted.current) { setGame(saved); setNow(saved.now); if (!queue.current.length) setDraft(accepted); }
          for (const item of batch) item.resolve(same(item.selection, accepted));
        } catch (reason) {
          uncertain.current = true;
          if (mounted.current) { setDraft(selected(confirmed.current)); setError(reason instanceof Error ? reason.message : 'Salvataggio non riuscito.'); setStale(true); }
          for (const item of [...batch, ...queue.current.splice(0)]) item.resolve(false);
          break;
        }
      }
    } finally { inFlight.current = false; if (mounted.current) { setSending(null); setSaving(false); } }
  }
  function save(members: string[], captainId: string | null): Promise<boolean> {
    if (!hydrated || uncertain.current || confirmed.current.phase !== 'teams' || Date.parse(now) >= Date.parse(confirmed.current.teamClosesAt)) return Promise.resolve(false);
    const selection = { members: [...members], captainId }; setDraft(selection); setError('');
    return new Promise(resolve => { queue.current.push({ selection, resolve }); void drain(); });
  }
  async function reload() {
    if (inFlight.current) return;
    inFlight.current = true; setSaving(true);
    try {
      const saved = await requestJson('/api/fanta/team', parseGame);
      confirmed.current = saved; clockOffset.current = Date.now() - Date.parse(saved.now);
      uncertain.current = false; setGame(saved); setNow(saved.now); setDraft(selected(saved)); setStale(false); setError('');
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Caricamento non riuscito.'); setStale(true); uncertain.current = true; }
    finally { inFlight.current = false; setSaving(false); }
  }
  const persisted = selected(game);
  const differs = (value: Selection, id: string) => value.members.includes(id) !== persisted.members.includes(id)
    || (value.captainId !== persisted.captainId && (id === value.captainId || id === persisted.captainId));
  const pendingIds = saving ? game.participants.filter(person => differs(draft, person.id) || (sending && differs(sending, person.id))).map(person => person.id) : [];
  return <main id="contenuto" aria-busy={saving}>
    <TeamAlbum participants={game.participants.filter(person => person.id !== game.ownerId)} members={draft.members} captainId={draft.captainId}
      pendingIds={pendingIds} saving={saving} disabled={!hydrated || stale} locked={game.phase !== 'teams' || Date.parse(now) >= Date.parse(game.teamClosesAt)}
      now={now} closesAt={game.teamClosesAt} onChange={save}
      onConfirmed={() => { router.replace('/profilo'); router.refresh(); }} backHref="/profilo" />
    {saving && <Box role="status" sx={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}>Salvataggio…</Box>}
    {error && <Alert severity="error" sx={{ position: 'fixed', bottom: 'calc(96px + env(safe-area-inset-bottom))', left: 16, right: 16, zIndex: 1300, maxWidth: 600, mx: 'auto' }} action={<Button color="inherit" disabled={saving} onClick={() => void reload()}>Aggiorna</Button>}>{error}</Alert>}
  </main>;
}
