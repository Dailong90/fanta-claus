import { redirect } from "next/navigation";
import { currentAccount } from "@/lib/auth";
import { rpcFailure } from "@/lib/edition";
import { userClient } from "@/lib/supabase/server";
import { parseParticipants, parseAdminEdition } from "@/lib/identity-contracts";
import EditionFrame from "@/components/EditionFrame";
import EditionAdmin from "./EditionAdmin";
import { Button, Stack } from '@mui/material';
import { fantaPrimaryButtonSx } from '@/theme/fantaPalette';
import { secretRpc } from '@/lib/secret-santa';
import { parseSecretStatus } from '@/lib/secret-santa-contracts';
import { canPreviewFanta } from '@/lib/fanta-preview';
import { officialFantaRpc } from '@/lib/fanta-official';
import { parseOfficialAdmin } from '@/lib/fanta-official-contracts';
import FantaOfficialAdmin from './FantaOfficialAdmin';
import { canViewSecretSantaPairs } from '@/lib/secret-santa-admin-reveal';
import { parseVotingAdmin } from '@/lib/official-voting-contracts';
import { parseOfficialScoreStatus } from '@/lib/official-scoring-contracts';
import {resultsPublished} from '@/lib/official-publication';
export default async function AdminPage() {
  const account = await currentAccount(); if (!account) redirect("/login"); if (!account.isAdmin) redirect("/profilo");
  const client = await userClient(); const { data, error } = await client.rpc("admin_participants"); if (error) rpcFailure(error);
  const registration = await client.rpc("admin_registration"); if (registration.error) rpcFailure(registration.error);
  const secret = parseSecretStatus(await secretRpc('secret_admin_status', { p_game_id: null }));
  const fanta = parseOfficialAdmin(await officialFantaRpc('fanta_official_admin'));
  const voting = parseVotingAdmin(await officialFantaRpc('fanta_official_voting_admin'));
  const score = parseOfficialScoreStatus(await officialFantaRpc('fanta_official_score_status'));
  const published=canViewSecretSantaPairs(account)&&await resultsPublished();
  return <EditionFrame title="Amministrazione" wide><Stack direction={{xs:'column', sm:'row'}} flexWrap="wrap" gap={1.5} mb={3} alignItems={{xs:'stretch', sm:'center'}}>
    <Button href="/admin/utenti" variant="contained" sx={fantaPrimaryButtonSx}>Gestisci utenti</Button>
    <Button href="/admin/simulazioni" variant="contained" sx={fantaPrimaryButtonSx}>Gestisci simulazioni</Button>
    <Button href="/admin/fanta" variant="contained" sx={fantaPrimaryButtonSx}>Simulazioni Fanta</Button>
    <Button href="/admin/regali" variant="contained" sx={fantaPrimaryButtonSx}>Registrazione regali</Button>
    {canViewSecretSantaPairs(account) && <Button href="/admin/secret-santa" variant="contained" sx={fantaPrimaryButtonSx}>Secret Santa</Button>}
    <Button href="/admin/regolamento" variant="contained" sx={fantaPrimaryButtonSx}>Regolamento e punteggi</Button>
  </Stack><EditionAdmin initialEdition={parseAdminEdition(registration.data)} initialParticipants={parseParticipants(data)} initialSecret={secret} deliveryPreview={canPreviewFanta(account)} /><FantaOfficialAdmin initial={fanta} voting={voting} score={score} canPreview={canViewSecretSantaPairs(account)} published={published}/></EditionFrame>;
}
