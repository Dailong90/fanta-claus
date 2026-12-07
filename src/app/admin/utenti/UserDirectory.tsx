'use client';
import { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Alert, Box, Button, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Pagination, Stack, TextField, Tooltip, Typography } from '@mui/material';
import DraftsRoundedIcon from '@mui/icons-material/DraftsRounded';
import MailOutlineRoundedIcon from '@mui/icons-material/MailOutlineRounded';
import AvatarImage from '@/components/AvatarImage';
import { requestJson, notifyAuthChanged } from '@/lib/clientApi';
import { parseUserDirectory, parseUserSaved, type ManagedUser, type UserDirectory as Directory } from '@/lib/admin-user-contracts';
import { fantaPrimaryButtonSx } from '@/theme/fantaPalette';
import CompleteProfileDialog from './CompleteProfileDialog';

type Editor = { action: 'password' | 'games' | 'delete'; user: ManagedUser };
const blockLabels = { self: 'Il tuo account', admin: 'Amministratore', drawn: 'Partite già sorteggiate', history: 'Storico amministrativo' };
const name = (user: ManagedUser) => user.profile ? `${user.profile.firstName} ${user.profile.lastName}` : user.email;
const date = (value: string | null) => value ? new Date(value).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Rome' }) : 'Mai';
export default function UserDirectory({ initial, currentUserId }: { initial: Directory; currentUserId: string }) {
  const [directory, setDirectory] = useState(initial);
  const [search, setSearch] = useState(''); const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [message, setMessage] = useState('');
  const [editor, setEditor] = useState<Editor | null>(null); const [dialogError, setDialogError] = useState('');
  const [profileUser, setProfileUser] = useState<ManagedUser | null>(null);
  const [password, setPassword] = useState(''); const [repeat, setRepeat] = useState('');
  const [confirmation, setConfirmation] = useState(''); const [gameIds, setGameIds] = useState<string[]>([]);
  const firstField = useRef<HTMLInputElement>(null);
  const router = useRouter();
  async function load(searchValue = query, page = directory.page) {
    setBusy(true); setError('');
    try {
      let next = await requestJson(`/api/admin/users?${new URLSearchParams({ search: searchValue, page: String(page) })}`, parseUserDirectory);
      if (!next.users.length && next.total && page > 1) next = await requestJson(`/api/admin/users?${new URLSearchParams({ search: searchValue, page: String(Math.ceil(next.total / next.pageSize)) })}`, parseUserDirectory);
      setDirectory(next); setQuery(searchValue);
    } catch (e) { setError(e instanceof Error ? e.message : 'Caricamento non riuscito.'); }
    finally { setBusy(false); }
  }
  function open(action: Editor['action'], user: ManagedUser) {
    setEditor({ action, user }); setDialogError(''); setPassword(''); setRepeat(''); setConfirmation(''); setGameIds([...user.gameIds]); setMessage('');
  }
  function close() { if (!busy) { setEditor(null); setPassword(''); setRepeat(''); setConfirmation(''); setDialogError(''); } }
  async function save(event: React.FormEvent) {
    event.preventDefault(); if (!editor || busy) return;
    if (editor.action === 'password' && password !== repeat) { setDialogError('Le password non coincidono.'); return; }
    setBusy(true); setDialogError(''); setMessage(''); setError('');
    const { user, action } = editor;
    try {
      const base = `/api/admin/users/${user.id}`;
      await requestJson(base + (action === 'delete' ? '' : `/${action}`), parseUserSaved, {
        method: action === 'delete' ? 'DELETE' : 'PATCH',
        body: JSON.stringify(action === 'password' ? { password } : action === 'games' ? { gameIds, expectedGameIds: user.gameIds } : { confirmation }),
      });
      setEditor(null); setPassword(''); setRepeat(''); setConfirmation('');
      if (action === 'password' && user.id === currentUserId) { notifyAuthChanged(); router.replace('/login'); router.refresh(); return; }
      setMessage(action === 'delete' ? 'Utente eliminato.' : action === 'password' ? 'Password aggiornata.' : 'Partecipazioni aggiornate.');
      await load();
    } catch (e) { setDialogError(e instanceof Error ? e.message : 'Salvataggio non riuscito.'); }
    finally { setBusy(false); }
  }
  const changedGames = editor?.action === 'games' && (gameIds.length !== editor.user.gameIds.length || gameIds.some(id => !editor.user.gameIds.includes(id)));
  return <Stack spacing={3}>
    <Link href="/admin">Amministrazione 2026</Link>
    <Stack component="form" direction={{ xs: 'column', sm: 'row' }} gap={1.5} onSubmit={e => { e.preventDefault(); void load(search.trim(), 1); }}>
      <TextField label="Cerca per nome o email" value={search} onChange={e => setSearch(e.target.value)} disabled={busy} slotProps={{ htmlInput: { maxLength: 200 } }} sx={{ flex: 1 }}/>
      <Button type="submit" variant="contained" disabled={busy}>Cerca</Button>
      <Button color="secondary" disabled={busy} onClick={() => void load()}>Aggiorna</Button>
    </Stack>
    <Typography component="h2" variant="h6">{directory.total} utenti</Typography>
    {busy && <Typography role="status">Caricamento…</Typography>}
    {message && <Alert severity="success" role="status">{message}</Alert>}{error && <Alert severity="error">{error}</Alert>}
    {!directory.users.length && <Typography>{query ? 'Nessun utente trovato.' : 'Nessun utente iscritto.'}</Typography>}
    <Stack component="ul" spacing={2} sx={{ listStyle: 'none', p: 0, m: 0 }} aria-label="Utenti iscritti" aria-busy={busy}>
      {directory.users.map(user => <Box component="li" key={user.id} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3, p: { xs: 2, sm: 2.5 }, minWidth: 0 }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1.3fr) minmax(0, 1fr)' }, gap: 2 }}>
          <Stack direction="row" gap={1.5} alignItems="center" sx={{ minWidth: 0 }}>
            {user.profile && <Box sx={{ flexShrink: 0 }} aria-hidden="true"><AvatarImage avatarId={user.profile.avatarId} size={48}/></Box>}
            <Stack sx={{ minWidth: 0 }}><Typography component="h3" variant="subtitle1" sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>{name(user)}</Typography>
              {user.profile && <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>{user.email}</Typography>}
              {user.isAdmin && <Chip size="small" label="Amministratore" sx={{ alignSelf: 'flex-start', mt: 0.5 }}/>}</Stack>
          </Stack>
          <Stack spacing={1}>
            <Stack direction="row" gap={1} flexWrap="wrap"><Chip size="small" label={user.emailConfirmed ? 'Email confermata' : 'Email da confermare'} color={user.emailConfirmed ? 'success' : 'warning'}/>
              <Chip size="small" label={user.profile ? 'Profilo completo' : 'Profilo da completare'} variant="outlined"/>
              {user.officialLetterOpened !== null && <Tooltip title={user.officialLetterOpened ? 'Lettera aperta' : 'Lettera non ancora aperta'}>
                <Box component="span" role="img" tabIndex={0} aria-label={user.officialLetterOpened ? 'Lettera aperta' : 'Lettera non ancora aperta'}
                  sx={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 32, height: 28, borderRadius: 2, color: user.officialLetterOpened ? 'success.main' : 'text.disabled', boxShadow: user.officialLetterOpened ? '0 0 10px currentColor' : 'none', '&:focus-visible': { outline: '2px solid currentColor', outlineOffset: 2 } }}>
                  {user.officialLetterOpened ? <DraftsRoundedIcon fontSize="small"/> : <MailOutlineRoundedIcon fontSize="small"/>}
                </Box>
              </Tooltip>}</Stack>
            <Typography variant="body2">Ultimo accesso: {date(user.lastSignInAt)}</Typography>
          </Stack>
          <Stack direction="row" gap={1} flexWrap="wrap" sx={{ gridColumn: '1 / -1' }}>
            {user.gameIds.length ? user.gameIds.map(id => <Chip key={id} size="small" variant="outlined" label={directory.games.find(g => g.id === id)?.name ?? 'Partita'}/>) : <Typography variant="body2" color="text.secondary">Nessuna partita</Typography>}
          </Stack>
          <Stack direction="row" gap={1} flexWrap="wrap" alignItems="center" sx={{ gridColumn: '1 / -1', pt: 1, borderTop: '1px solid', borderColor: 'divider' }}>
            {!user.profile && <Button size="small" color="secondary" disabled={busy || !user.emailConfirmed} aria-label={`Completa profilo di ${user.email}`} onClick={() => { setMessage(''); setProfileUser(user); }}>Completa profilo</Button>}
            <Button size="small" color="secondary" disabled={busy} aria-label={`Password di ${name(user)}`} onClick={() => open('password', user)}>Password</Button>
            <Button size="small" color="secondary" disabled={busy} aria-label={`Partite di ${name(user)}`} onClick={() => open('games', user)}>Partite</Button>
            <Button size="small" color="error" disabled={busy || user.deletionBlock !== null} aria-label={`Elimina ${name(user)}`} onClick={() => open('delete', user)}>Elimina</Button>
            {user.deletionBlock && <Typography variant="caption" color="text.secondary">{blockLabels[user.deletionBlock]}</Typography>}
          </Stack>
        </Box>
      </Box>)}
    </Stack>
    {directory.total > directory.pageSize && <Pagination aria-label="Pagine utenti" count={Math.ceil(directory.total / directory.pageSize)} page={directory.page} disabled={busy} onChange={(_, page) => void load(query, page)} sx={{ alignSelf: 'center' }}/>}
    {profileUser && <CompleteProfileDialog key={profileUser.id} user={profileUser} onClose={() => setProfileUser(null)} onSaved={() => { setProfileUser(null); setMessage('Profilo salvato.'); void load(); }}/>}
    <Dialog open={editor !== null} onClose={close} fullWidth maxWidth="sm" aria-labelledby="user-action-title" slotProps={{ transition: { onEntered: () => firstField.current?.focus() } }}>
      <Stack component="form" method="post" onSubmit={save}>
        <DialogTitle id="user-action-title">{editor?.action === 'password' ? 'Modifica password' : editor?.action === 'games' ? 'Gestisci partite' : 'Elimina utente'}</DialogTitle>
        <DialogContent><Stack spacing={2} sx={{ pt: 1 }}>
          {editor && <Stack><Typography sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>{name(editor.user)}</Typography>{editor.user.profile && <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>{editor.user.email}</Typography>}</Stack>}
          {editor?.action === 'password' && <><TextField autoFocus inputRef={firstField} required label="Nuova password" type="password" autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} disabled={busy} slotProps={{ htmlInput: { minLength: 8, maxLength: 72 } }}/>
            <TextField required label="Conferma password" type="password" autoComplete="new-password" value={repeat} onChange={e => setRepeat(e.target.value)} disabled={busy}/></>}
          {editor?.action === 'games' && directory.games.map(game => <Stack key={game.id} direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} gap={0.5}>
            <FormControlLabel sx={{ m: 0, minWidth: 0, flex: 1, '& .MuiFormControlLabel-label': { overflowWrap: 'anywhere' }, '& .MuiFormControlLabel-label.Mui-disabled': { color: 'text.secondary' } }} label={game.name} control={<Checkbox checked={gameIds.includes(game.id)} disabled={busy || game.locked || (!editor.user.emailConfirmed || !editor.user.profile) && !gameIds.includes(game.id)} onChange={(_, checked) => setGameIds(ids => checked ? [...ids, game.id] : ids.filter(id => id !== game.id))}/>}/>
            {game.locked && <Chip size="small" label="Sorteggiata" sx={{ ml: { xs: 5, sm: 0 } }}/>}
          </Stack>)}
          {editor?.action === 'games' && (!editor.user.emailConfirmed || !editor.user.profile) && <Alert severity="info">Servono email confermata e profilo completo.</Alert>}
          {editor?.action === 'delete' && <TextField autoFocus inputRef={firstField} required label="Riscrivi l’email per eliminare" type="email" autoComplete="off" value={confirmation} onChange={e => setConfirmation(e.target.value)} disabled={busy}/>}
          {dialogError && <Alert severity="error">{dialogError}</Alert>}
        </Stack></DialogContent>
        <DialogActions><Button disabled={busy} onClick={close}>Annulla</Button><Button type="submit" variant="contained" color={editor?.action === 'delete' ? 'error' : 'primary'} sx={editor?.action === 'delete' ? undefined : fantaPrimaryButtonSx}
          disabled={busy || !editor || (editor.action === 'delete' ? confirmation !== editor.user.email : editor.action === 'password' ? password.length < 8 || !repeat : !changedGames)}>{busy ? 'Salvataggio…' : editor?.action === 'delete' ? 'Elimina utente' : 'Salva'}</Button></DialogActions>
      </Stack>
    </Dialog>
  </Stack>;
}
