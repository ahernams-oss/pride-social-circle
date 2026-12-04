import { test } from "node:test";
import { deepStrictEqual, strictEqual } from "node:assert";

test("consulta pública não expõe documentos não ativados", async () => {
  const url = process.env["VITE_SUPABASE_URL"];
  const key = process.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Configuração pública necessária para testar a visibilidade do manual.");
  const endpoint = new URL("/rest/v1/connecta_legal_documents", url);
  endpoint.searchParams.set("select", "version");
  endpoint.searchParams.set("enabled", "eq.false");
  const response = await fetch(endpoint, { headers: { apikey: key } });
  strictEqual(response.status, 200);
  deepStrictEqual(await response.json(), []);
});