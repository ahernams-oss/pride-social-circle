/** Chave da permissão (matriz de níveis de acesso) que libera ocultar comentários. */
export const COMMENT_MODERATION_KEY = "comment-moderation";

/** Permissão que libera ocultar publicações. */
export const POST_MODERATION_KEY = "post-moderation";
/** Permissão que libera suspender e reativar usuários. */
export const USER_SUSPENSION_KEY = "user-suspension";

/**
 * Quem pode ver o botão de suspender no perfil. O banco repete e garante a regra:
 * ninguém suspende a si mesmo, e só administradores suspendem administradores.
 */
export function canSuspendMember(opts: {
  hasPermission: boolean;
  viewerId: string | null | undefined;
  viewerIsAdmin: boolean;
  targetId: string;
  targetLevel: string | null | undefined;
}): boolean {
  if (!opts.hasPermission || !opts.viewerId) return false;
  if (opts.viewerId === opts.targetId) return false;
  if (opts.targetLevel === "admin" && !opts.viewerIsAdmin) return false;
  return true;
}

export type CommentView = "visible" | "hidden-for-moderator" | "hidden-for-author" | "removed";

/**
 * Vale para comentários e publicações.
 * Como um comentário aparece para quem está vendo. O banco já filtra os ocultos
 * para os demais associados; esta regra decide o que autor e moderação enxergam.
 */
export function commentView(
  comment: { author_id: string; hidden_at: string | null },
  viewerId: string | null | undefined,
  canModerate: boolean,
): CommentView {
  if (!comment.hidden_at) return "visible";
  if (canModerate) return "hidden-for-moderator";
  if (viewerId && comment.author_id === viewerId) return "hidden-for-author";
  return "removed";
}
