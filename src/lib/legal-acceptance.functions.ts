import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";

export const getManual = createServerFn({ method: "GET" }).handler(async () => {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Não foi possível carregar o manual.");
  const client = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
      headers.set("apikey", key);
      return fetch(input, { ...init, headers });
    } },
  });
  const { data, error } = await client.from("connecta_legal_documents")
    .select("version,manual_text,privacy_url,privacy_version,effective_date,enabled")
    .order("effective_date", { ascending: false }).order("version", { ascending: false }).limit(1).maybeSingle();
  if (error) throw new Error("Não foi possível carregar o manual.");
  return data;
});

export const getLegalAcceptance = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: document, error } = await context.supabase.from("connecta_legal_documents")
      .select("version,manual_text,privacy_url,privacy_version,effective_date,enabled")
      .eq("enabled", true).order("effective_date", { ascending: false }).order("version", { ascending: false }).limit(1).maybeSingle();
    if (error) throw new Error("Não foi possível conferir seu aceite. Tente novamente.");
    if (!document) return { document: null, acceptedVersion: null };
    const { data: receipt, error: receiptError } = await context.supabase.from("connecta_legal_acceptances")
      .select("manual_version").eq("user_id", context.userId).eq("manual_version", document.version).maybeSingle();
    if (receiptError) throw new Error("Não foi possível conferir seu aceite. Tente novamente.");
    return { document, acceptedVersion: receipt?.manual_version ?? null };
  });

export const acceptLegalDocument = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ version: z.string().min(1), agreed: z.literal(true) }).parse(input))
  .handler(async ({ context, data }) => {
    const { data: acceptedAt, error } = await context.supabase.rpc("accept_connecta_manual", {
      _version: data.version, _agreed: data.agreed,
    });
    if (error) throw new Error("Não foi possível registrar o aceite. Recarregue e tente novamente.");
    return { acceptedAt };
  });