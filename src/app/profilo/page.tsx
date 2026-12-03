import { redirect } from "next/navigation";
import { currentAccount } from "@/lib/auth";
import { currentEdition } from "@/lib/edition";
import EditionFrame from "@/components/EditionFrame";
import ProfileEditor from "./ProfileEditor";
import { simulationRpc } from '@/lib/simulations';
import { parseSimulations } from '@/lib/simulation-contracts';
export default async function ProfiloPage() {
  const account = await currentAccount(); if (!account) redirect("/login");
  const [edition, simulations] = await Promise.all([currentEdition(), simulationRpc('my_simulations').then(parseSimulations)]);
  return <EditionFrame title="Il tuo profilo"><ProfileEditor initialAccount={account} edition={edition} initialSimulations={simulations} /></EditionFrame>;
}
