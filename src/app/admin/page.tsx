import { redirect } from "next/navigation";
import { currentAccount } from "@/lib/auth";
import { rpcFailure } from "@/lib/edition";
import { userClient } from "@/lib/supabase/server";
import { parseParticipants, parseAdminEdition } from "@/lib/identity-contracts";
import EditionFrame from "@/components/EditionFrame";
import EditionAdmin from "./EditionAdmin";
import Link from 'next/link';
import { secretRpc } from '@/lib/secret-santa';
import { parseSecretStatus } from '@/lib/secret-santa-contracts';
import { canPreviewFanta } from '@/lib/fanta-preview';
import { officialFantaRpc } from '@/lib/fanta-official';
import { parseOfficialAdmin } from '@/lib/fanta-official-contracts';
import FantaOfficialAdmin from './FantaOfficialAdmin';
export default async function AdminPage() {
  const account = await currentAccount(); if (!account) redirect("/login"); if (!account.isAdmin) redirect("/profilo");
  const client = await userClient(); const { data, error } = await client.rpc("admin_participants"); if (error) rpcFailure(error);
  const registration = await client.rpc("admin_registration"); if (registration.error) rpcFailure(registration.error);
  const secret = parseSecretStatus(await secretRpc('secret_admin_status', { p_game_id: null }));
  const fanta = parseOfficialAdmin(await officialFantaRpc('fanta_official_admin'));
  return <EditionFrame title="Amministrazione" wide><p><Link href="/admin/utenti">Gestisci utenti</Link></p><p><Link href="/admin/simulazioni">Gestisci simulazioni</Link></p><p><Link href="/admin/fanta">Simulazioni Fanta</Link></p><p><Link href="/admin/regali">Registrazione regali</Link> · <Link href="/admin/regolamento">Regolamento e punteggi</Link></p><EditionAdmin initialEdition={parseAdminEdition(registration.data)} initialParticipants={parseParticipants(data)} initialSecret={secret} deliveryPreview={canPreviewFanta(account)} /><FantaOfficialAdmin initial={fanta}/></EditionFrame>;
}
