"use client";

import { Box, Card, CardActionArea, CardContent, IconButton, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import RedeemIcon from "@mui/icons-material/Redeem";
import AvatarImage from "@/components/AvatarImage";
import { fantaPalette } from "@/theme/fantaPalette";

export type TeamCardParticipant = { id: string; name: string; avatarId?: string };
type Props = {
  participants: TeamCardParticipant[];
  members: string[];
  captainId: string | null;
  maxMembers?: number;
  disabled: boolean;
  isLocked?: boolean;
  captainLabel?: string;
  onToggleMember: (id: string) => void;
  onSetCaptain: (id: string) => void;
};

export default function TeamBuilderCards({ participants, members, captainId, maxMembers = 7, disabled, isLocked = false, captainLabel = "Capitano", onToggleMember, onSetCaptain }: Props) {
  return <Box>
    <Box role="img" aria-label={`Squadra: ${members.length}/${maxMembers}${captainId ? ", capitano scelto" : ""}`} data-team-slots="" sx={{ display: "grid", gridTemplateColumns: `repeat(${maxMembers}, minmax(0, 1fr))`, width: "100%", maxWidth: { xs: maxMembers * 32 + (maxMembers - 1) * 4, sm: maxMembers * 40 + (maxMembers - 1) * 8, md: maxMembers * 50 + (maxMembers - 1) * 8 }, gap: { xs: 0.5, sm: 1 }, mb: 2 }}>
      {Array.from({ length: maxMembers }, (_, index) => {
        const state = captainId && index === 0 ? "captain" : index < members.length ? "filled" : "empty";
        return <Box key={index} component="img" src={`/icons/team/slot-${state}.png`} alt="" data-team-slot={state} sx={{ width: "100%", aspectRatio: "1", objectFit: "contain", userSelect: "none" }} />;
      })}
    </Box>
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", md: "1fr 1fr 1fr" }, gap: 2 }}>
      {participants.map(person => {
        const selected = members.includes(person.id);
        const captain = captainId === person.id;
        const parts = person.name.split(" ");
        const toggleDisabled = disabled || (!selected && members.length >= maxMembers);
        return <Card key={person.id} data-team-member={person.id} data-captain={captain} sx={{
          position: "relative", minWidth: 0, borderRadius: 3, overflow: "hidden",
          bgcolor: selected ? fantaPalette.teamSlotFilled : fantaPalette.cardBg,
          color: selected ? "#fef2f2" : fantaPalette.textPrimary,
          boxShadow: selected ? "0 18px 45px rgba(0,0,0,0.35)" : fantaPalette.cardShadow,
          opacity: isLocked && !selected ? 0.5 : 1,
          transition: "transform 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease",
          ...(!toggleDisabled && { "&:hover": { transform: "translateY(-3px)", boxShadow: "0 20px 50px rgba(0,0,0,0.4)" } }),
          ...(captain && {
            "&::before": { content: '\"\"', position: "absolute", right: 24, top: 0, width: 18, height: "100%", background: "linear-gradient(180deg, #facc15 0%, #eab308 40%, #f59e0b 100%)" },
            "&::after": { content: '\"\"', position: "absolute", left: 0, bottom: 20, width: "100%", height: 14, background: "linear-gradient(90deg, #facc15 0%, #eab308 40%, #f59e0b 100%)", pointerEvents: "none" },
            animation: "captainPop 0.35s ease-out",
            "@keyframes captainPop": { "0%": { transform: "scale(1)" }, "40%": { transform: "scale(1.04)" }, "100%": { transform: "scale(1)" } },
          }),
          "@media (prefers-reduced-motion: reduce)": { animation: "none", transition: "none", "&:hover": { transform: "none" } },
        }}>
          <CardActionArea disabled={toggleDisabled} aria-label={`${selected ? "Rimuovi" : "Aggiungi"} ${person.name}`} aria-pressed={selected} onClick={() => onToggleMember(person.id)} sx={{ height: "100%", minHeight: 160, display: "flex", alignItems: "flex-start", justifyContent: "flex-start", color: "inherit", "&.Mui-focusVisible": { outline: "3px solid #166534", outlineOffset: -4 }, "& .MuiCardActionArea-focusHighlight": { borderRadius: 3 } }}>
            <CardContent sx={{ position: "relative", width: "100%", minWidth: 0, display: "flex", alignItems: "center", gap: 1.5, pt: 2.5, pb: 7, pr: 7, "&:last-child": { pb: 7 } }}>
              {person.avatarId && <Box sx={{ width: 56, flexShrink: 0, borderRadius: "50%", bgcolor: "#fff7ed", p: 0.5 }}><AvatarImage avatarId={person.avatarId} size={56} /></Box>}
              <Typography variant="subtitle1" sx={{ minWidth: 0, fontWeight: 600, overflowWrap: "anywhere" }}>{parts[0]}{" "}<br />{parts.slice(1).join(" ") || "\u00A0"}</Typography>
            </CardContent>
            <Box component="span" sx={{ position: "absolute", right: 8, top: 8, width: 32, height: 32, display: "grid", placeItems: "center", borderRadius: "50%", bgcolor: selected ? "rgba(248,250,252,0.12)" : "rgba(22,163,74,0.08)" }}>
              {selected ? <RemoveIcon fontSize="small" sx={{ color: "#fee2e2" }} /> : <AddIcon fontSize="small" sx={{ color: "#166534" }} />}
            </Box>
          </CardActionArea>
          {selected && !captain && <IconButton aria-label={`Nomina capitano ${person.name}`} disabled={disabled} onClick={() => onSetCaptain(person.id)} sx={{ position: "absolute", bottom: 8, right: 8, width: 44, height: 44, bgcolor: "#facc15", color: "#713f12", "&:hover": { bgcolor: "#fde047" }, "&.Mui-focusVisible": { outline: "3px solid #166534", outlineOffset: 2 } }}><RedeemIcon fontSize="small" /></IconButton>}
          {captain && <Typography variant="caption" sx={{ position: "absolute", bottom: 12, left: 16, zIndex: 1, px: 1, borderRadius: 1, bgcolor: fantaPalette.teamSlotFilled, color: "#fef2f2", fontWeight: 700, pointerEvents: "none" }}>{captainLabel}</Typography>}
        </Card>;
      })}
    </Box>
  </Box>;
}
