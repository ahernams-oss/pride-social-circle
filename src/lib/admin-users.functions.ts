import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { userDeletionError } from "./user-deletion";

export const adminDeleteInactiveUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.object({ userId: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId, _role: "admin",
    });
    if (roleError || !isAdmin) throw new Error("Apenas administradores podem excluir usuários.");
    const { data: caller, error: callerError } = await context.supabase.from("profiles")
      .select("is_active").eq("id", context.userId).single();
    if (callerError || !caller.is_active) throw new Error("Sua conta precisa estar ativa para excluir usuários.");
    const { data: target, error: targetError } = await context.supabase.from("profiles")
      .select("is_active, status").eq("id", data.userId).single();
    if (targetError || !target) throw new Error("Usuário não encontrado.");
    const { data: isSuper, error: superError } = await context.supabase.rpc("is_super_admin", { _user_id: data.userId });
    if (superError) throw new Error("Não foi possível verificar a proteção deste usuário.");
    const denied = userDeletionError({ viewerIsAdmin: !!isAdmin, viewerId: context.userId,
      targetId: data.userId, targetIsActive: target.is_active, targetIsRejected: target.status === "rejected", targetIsSuperAdmin: !!isSuper });
    if (denied) throw new Error(denied);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // The profile trigger rechecks inactive-or-rejected status atomically during the cascade.
    const { error } = await supabaseAdmin.auth.admin.deleteUser(data.userId);
    if (error) throw new Error("Não foi possível excluir. O usuário pode ter sido reativado ou aprovado, ou possuir registros vinculados que precisam ser preservados.");
    return { ok: true };
  });

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  full_name: z.string().min(3),
  club_name: z.string().default(""),
  city: z.string().default(""),
  phone: z.string().default(""),
  cpf: z.string().default(""),
  lion_number: z.string().default(""),
  level: z.enum(["user", "approved", "moderator", "admin"]),
});

export const adminCreateUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => schema.parse(data))
  .handler(async ({ data, context }) => {
    // Somente administradores podem criar contas com nível definido
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (roleError) throw new Error(roleError.message);
    if (!isAdmin) throw new Error("Apenas administradores podem criar usuários");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
      email: data.email,
      password: data.password,
      email_confirm: true,
      user_metadata: {
        full_name: data.full_name,
        club_name: data.club_name,
        city: data.city,
        cpf: data.cpf,
        lion_number: data.lion_number,
      },
    });
    if (error || !created.user) throw new Error(error?.message ?? "Falha ao criar usuário");

    const uid = created.user.id;

    await supabaseAdmin
      .from("profiles")
      .update({
        full_name: data.full_name,
        club_name: data.club_name,
        city: data.city,
        phone: data.phone,
        email: data.email,
        cpf: data.cpf.replace(/\D/g, ""),
        lion_number: data.lion_number.replace(/\D/g, ""),
      })
      .eq("id", uid);

    // Aplica o nível escolhido usando a função auditada (executa como o admin logado)
    const { error: lvlError } = await context.supabase.rpc("admin_set_access_level", {
      _user_id: uid,
      _level: data.level,
      _reason: "Usuário criado pelo administrador",
    });
    if (lvlError) throw new Error(lvlError.message);

    return { id: uid, email: data.email, level: data.level };
  });
