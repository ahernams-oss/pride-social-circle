/** Chave da permissão (matriz de níveis de acesso) que libera ocultar comentários. */
export const COMMENT_MODERATION_KEY = "comment-moderation";

export type CommentView = "visible" | "hidden-for-moderator" | "hidden-for-author" | "removed";

/**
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
