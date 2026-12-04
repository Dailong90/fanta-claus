"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Alert, Button, Stack } from "@mui/material";
import { notifyAuthChanged, requestJson } from "@/lib/clientApi";
import { useHydrated } from '@/lib/useHydrated';
export default function ConfirmLink({ tokenHash, tokenType = 'email' }: { tokenHash: string | null; tokenType?: 'email' | 'recovery' }) {
  const [saving, setBusy] = useState(false); const [error, setError] = useState(""); const router = useRouter();
  const hydrated = useHydrated(); const busy = saving || !hydrated;
  async function confirm() {
    if (!tokenHash || busy) return; setBusy(true); setError(""); window.history.replaceState(null, "", "/auth/confirm");
    try {
      await requestJson("/api/auth/confirm", () => undefined, { method: "POST", body: JSON.stringify({ tokenHash, ...(tokenType === 'recovery' ? { type: tokenType } : {}) }) });
      notifyAuthChanged(); router.replace(tokenType === 'recovery' ? '/auth/password' : '/profilo'); router.refresh();
    } catch (error) { setError(error instanceof Error ? error.message : "Accesso non riuscito."); setBusy(false); }
  }
  return <Stack spacing={2}>
    {tokenHash ? <Button variant="contained" disabled={busy} onClick={confirm}>{!hydrated ? 'Caricamento…' : saving ? "Accesso in corso…" : "Conferma e accedi"}</Button> : <Alert severity="error">Link scaduto o non valido.</Alert>}
    {error && <Alert severity="error">{error}</Alert>}<Link href="/login">Richiedi un nuovo link</Link>
  </Stack>;
}
