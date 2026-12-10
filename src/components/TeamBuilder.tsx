"use client";

import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import type { Participant } from "@/data/participants";
import { Box, Typography, Button, Alert } from "@mui/material";
import TeamBuilderCards from "@/components/TeamBuilderCards";
import { fantaPalette } from "@/theme/fantaPalette";
import { parseTeamResponse } from "@/lib/contracts";
import { requestJson } from "@/lib/clientApi";

type Team = { members: string[]; captain_id: string | null };
export type TeamBuilderHandle = { confirm: () => Promise<boolean> };
export type TeamBuilderState = { selectedCount: number; isComplete: boolean; hasCaptain: boolean; persisted: boolean };
type Props = {
  participants: Participant[]; playerId: string; isLocked: boolean; maxMembers?: number;
  saveRef?: Ref<TeamBuilderHandle>;
  onPersisted?: () => void;
  onTeamStateChange?: (state: TeamBuilderState) => void;
};
export default function TeamBuilder({ participants, playerId, isLocked, maxMembers = 7, saveRef, onTeamStateChange, onPersisted }: Props) {
  const [team, setTeam] = useState<Team>({ members: [], captain_id: null });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [persisted, setPersisted] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const version = useRef<string | null>(null);
  const pending = useRef<Promise<boolean> | null>(null);
  const latest = useRef(team);
  const selectedIds = team.members;
  const captainId = team.captain_id ?? "";
  const disabled = isLocked || loading || saving || error !== null;

  useEffect(() => {
    let cancelled = false;
    version.current = null;
    const load = async () => {
      setLoading(true); setLoaded(false); setError(null); setPersisted(false);
      try {
        const result = await requestJson("/api/team", parseTeamResponse);
        if (cancelled) return;
        version.current = result.version; setLoaded(true);
        const initial = result.team ?? { members: [], captain_id: null };
        latest.current = initial; setTeam(initial); setPersisted(result.team !== null);
      } catch { if (!cancelled) setError("Caricamento squadra fallito. Nessuna modifica verrà salvata finché non ricarichi."); }
      finally { if (!cancelled) setLoading(false); }
    };
    void load();
    return () => { cancelled = true; };
  }, [playerId, reload]);

  const save = useCallback((next: Team) => {
    if (pending.current || !version.current || isLocked) return;
    latest.current = next; setTeam(next); setSaving(true); setPersisted(false); setError(null);
    const operation = (async () => {
      try {
        const result = await requestJson("/api/team", parseTeamResponse, {
          method: "PUT", body: JSON.stringify({ ...next, version: version.current }),
        });
        if (!result.team) throw new Error("Salvataggio non confermato.");
        version.current = result.version; latest.current = result.team;
        setTeam(result.team); setPersisted(true); onPersisted?.(); return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : "Salvataggio fallito."); return false;
      } finally { pending.current = null; setSaving(false); }
    })();
    pending.current = operation;
  }, [isLocked, onPersisted]);

  useImperativeHandle(saveRef, () => ({ confirm: async () => {
    if (pending.current) return await pending.current;
    return persisted && !loading && !error;
  } }), [persisted, loading, error]);

  const toggleMember = (id: string) => {
    if (disabled || pending.current) return;
    const current = latest.current;
    const members = current.members.includes(id) ? current.members.filter(member => member !== id) : [...current.members, id];
    if (members.length > maxMembers) return;
    save({ members, captain_id: current.captain_id === id ? null : current.captain_id });
  };
  const handleSetCaptain = (id: string) => {
    if (disabled || pending.current || !latest.current.members.includes(id)) return;
    save({ ...latest.current, captain_id: id });
  };
  const hasFullTeam = selectedIds.length === maxMembers;
  const missingSlots = Math.max(0, maxMembers - selectedIds.length);
  const hasCaptain = !!captainId;
  useEffect(() => {
    onTeamStateChange?.({ selectedCount: selectedIds.length, isComplete: hasFullTeam, hasCaptain, persisted: persisted && !saving && !loading && !error });
  }, [selectedIds.length, hasFullTeam, hasCaptain, persisted, saving, loading, error, onTeamStateChange]);

  return (
    <Box>
      {error && <Alert severity="error" action={<Button color="inherit" onClick={() => setReload(value => value + 1)}>Ricarica</Button>}>{error}</Alert>}
      {error && loaded && <Button disabled={isLocked || saving} onClick={() => save(latest.current)}>Riprova salvataggio</Button>}
      <Typography role="status" variant="body2">{saving ? "Salvataggio in corso..." : persisted ? "Squadra salvata sul server." : ""}</Typography>
      {isLocked && (
        <Typography color="error" sx={{ mb: 1 }}>
          Il periodo per modificare la squadra è terminato. Puoi solo
          visualizzare i membri e il capitano scelti.
        </Typography>
      )}

      {/* Barra di stato con 7 pacchi + messaggio contestuale */}
      <Box sx={{ mb: 2 }}>
        {/* Messaggio dinamico sopra i pacchi */}
        {!hasFullTeam && (
          <Typography
            variant="subtitle1"
            sx={{
              mb: 1,
              color: fantaPalette.textSecondary,
              fontWeight: 600,
            }}
          >
            {missingSlots === 1
              ? "Ti manca ancora 1 giocatore per completare la squadra (7 su 7)."
              : `Ti mancano ancora ${missingSlots} giocatori per completare la squadra (7 su 7).`}
          </Typography>
        )}

        {hasFullTeam && !hasCaptain && (
          <Typography
            variant="subtitle1"
            sx={{
              mb: 1,
              color: fantaPalette.textSecondary,
              fontWeight: 600,
            }}
          >
            La squadra è completa! Ora scegli il{" "}
            <strong>capitano</strong> cliccando sull&apos;icona regalo su una
            delle card rosse.
          </Typography>
        )}

        {hasFullTeam && hasCaptain && (
          <Typography
            variant="subtitle1"
            sx={{
              mb: 1,
              color: fantaPalette.textSecondary,
              fontWeight: 700,
            }}
          >
            Hai finito! <strong>Buona fortuna!</strong>
          </Typography>
        )}

      </Box>
      {loading && <Typography variant="body2" sx={{ mb: 2 }}>Caricamento squadra...</Typography>}
      <TeamBuilderCards
        participants={participants}
        members={selectedIds}
        captainId={team.captain_id}
        maxMembers={maxMembers}
        disabled={disabled}
        isLocked={isLocked}
        onToggleMember={toggleMember}
        onSetCaptain={handleSetCaptain}
      />
    </Box>
  );
}
