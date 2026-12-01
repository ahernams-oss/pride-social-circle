import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { codigoUrna } from "./vf-credencial";

export const sendCredencialEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ delegadoId: z.string().uuid(), email: z.string().email().max(255) }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!isAdmin) throw new Error("Apenas administradores podem enviar credenciais");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: d, error } = await supabaseAdmin.from("vf_delegados")
      .select("id, nome, tipo, codigo_acesso, associado_id, eleicao_id").eq("id", data.delegadoId).maybeSingle();
    if (error || !d) throw new Error("Delegado não encontrado");
    const { data: e } = await supabaseAdmin.from("vf_eleicoes").select("titulo, data_eleicao").eq("id", d.eleicao_id).maybeSingle();
    if (!e) throw new Error("Eleição não encontrada");
    let birth: string | null = null;
    if (d.associado_id) {
      const { data: p } = await supabaseAdmin.from("profiles").select("birth_date").eq("id", d.associado_id).maybeSingle();
      birth = p?.birth_date ?? null;
    }
    const { sendTemplateEmail } = await import("./email-templates/send-email");
    let r;
    try {
      r = await sendTemplateEmail("credencial-delegado", data.email, {
      templateData: {
        nome: d.nome, tipo: d.tipo, eleicao: e.titulo,
        data: new Date(e.data_eleicao + "T12:00:00").toLocaleDateString("pt-BR"),
        codigo: codigoUrna(d.codigo_acesso, birth),
      },
      replyTo: "connecta@lionslc11.org.br",
      idempotencyKey: `credencial-delegado-${d.id}-${data.email.toLowerCase()}-${Date.now()}`,
    });
    } catch (err: any) {
      const m = String(err?.code ?? err?.message ?? "");
      if (m.includes("domain_not_verified")) throw new Error("O domínio de e-mail ainda está em verificação. Assim que for confirmado, o envio funcionará — tente novamente mais tarde.");
      console.error("credencial email", err);
      throw new Error("Não foi possível enviar o e-mail agora. Tente novamente em instantes.");
    }
    return { sent: r.sent };
  });

export const getLoginEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ userId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!isAdmin) throw new Error("Sem permissão");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: u } = await supabaseAdmin.auth.admin.getUserById(data.userId);
    return { email: u.user?.email ?? null };
  });
