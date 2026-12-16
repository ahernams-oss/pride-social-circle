export const POST_REACTIONS = [
  { key: "like", emoji: "❤️", label: "Curtir" },
  { key: "thanks", emoji: "🙏🏻", label: "Gratidão" },
  { key: "applause", emoji: "👏🏻", label: "Aplausos" },
  { key: "celebrate", emoji: "🥳", label: "Comemorar" },
  { key: "surprised", emoji: "😨", label: "Surpresa" },
  { key: "angry", emoji: "😡", label: "Indignação" },
  { key: "sad", emoji: "😔", label: "Tristeza" },
] as const;

export type PostReaction = typeof POST_REACTIONS[number]["key"];
export type ReactionSummary = { post_id: string; reaction: string; total: number; mine: boolean };

export function nextReaction(current: PostReaction | null, selected: PostReaction) {
  return current === selected ? null : selected;
}

export function reactionsForPost(rows: ReactionSummary[], postId: string) {
  const counts: Partial<Record<PostReaction, number>> = {};
  let mine: PostReaction | null = null;
  for (const row of rows) {
    if (row.post_id !== postId) continue;
    const option = POST_REACTIONS.find((r) => r.key === row.reaction);
    if (!option) continue;
    counts[option.key] = row.total;
    if (row.mine) mine = option.key;
  }
  return { reaction_counts: counts, my_reaction: mine, likes_count: counts.like ?? 0, liked_by_me: mine === "like" };
}