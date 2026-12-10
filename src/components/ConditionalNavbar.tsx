"use client";

import dynamic from "next/dynamic";
import { usePathname } from 'next/navigation';

// Carichiamo la MainNavbar solo lato client (niente SSR)
const MainNavbar = dynamic(
  () => import("./MainNavbar/MainNavbar"),
  { ssr: false }
);

export default function ConditionalNavbar() {
  const pathname = usePathname();
  if (pathname === '/profilo' || pathname === '/profilo/squadra' || pathname === '/profilo/regole' || pathname === '/profilo/votazioni' || pathname === '/classifica') return null;
  return <MainNavbar />;
}
