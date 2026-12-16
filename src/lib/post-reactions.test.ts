import { describe, test } from "node:test";
import { deepStrictEqual, strictEqual } from "node:assert";
import { POST_REACTIONS, nextReaction, reactionsForPost } from "./post-reactions";

describe("reações nas publicações", () => {
  test("mantém Curtir e os seis emojis solicitados", () => {
    deepStrictEqual(POST_REACTIONS.map((r) => r.emoji), ["❤️", "🙏🏻", "👏🏻", "🥳", "😨", "😡", "😔"]);
  });
  test("permite escolher e trocar a reação", () => {
    strictEqual(nextReaction(null, "thanks"), "thanks");
    strictEqual(nextReaction("like", "applause"), "applause");
  });
  test("clicar na mesma reação a retira", () => {
    for (const reaction of POST_REACTIONS) strictEqual(nextReaction(reaction.key, reaction.key), null);
  });
  test("separa os totais por publicação e preserva as curtidas", () => {
    deepStrictEqual(reactionsForPost([
      { post_id: "a", reaction: "like", total: 3, mine: false },
      { post_id: "a", reaction: "celebrate", total: 2, mine: true },
      { post_id: "b", reaction: "sad", total: 9, mine: true },
    ], "a"), { reaction_counts: { like: 3, celebrate: 2 }, my_reaction: "celebrate", likes_count: 3, liked_by_me: false });
  });
});