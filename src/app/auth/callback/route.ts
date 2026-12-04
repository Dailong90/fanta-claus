import { NextResponse } from "next/server";
import { userClient } from "@/lib/supabase/server";
import { appOrigin } from "@/lib/supabase/config";
export async function GET(req: Request) {
  const url = new URL(req.url); const code = url.searchParams.get("code"); let success = false; let recovery = false;
  if (code && code.length <= 2048 && !url.searchParams.has("next")) {
    const client = await userClient(true); const { data, error } = await client.auth.exchangeCodeForSession(code); success = !error;
    // The pinned SDK returns the PKCE recovery marker at runtime; validate the extra field.
    recovery = !!data && 'redirectType' in data && data.redirectType === 'recovery';
  }
  const response = NextResponse.redirect(`${appOrigin()}${success ? recovery ? '/auth/password' : '/profilo' : "/login?error=invalid_link"}`, 303);
  response.headers.set("Cache-Control", "private, no-store"); response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
