import { describe, test } from "node:test";
import { strictEqual } from "node:assert";
import { commentView } from "./comment-moderation";

const visible = { author_id: "autor", hidden_at: null };
const hidden = { author_id: "autor", hidden_at: "2026-12-16T01:00:00Z" };

describe("comentários ocultados pela moderação", () => {
  test("comentário não ocultado aparece para todos", () => {
    strictEqual(commentView(visible, "outro", false), "visible");
  });
  test("comentário ocultado some para os demais associados", () => {
    strictEqual(commentView(hidden, "outro", false), "removed");
  });
  test("quem modera continua vendo o comentário ocultado, para poder reexibir", () => {
    strictEqual(commentView(hidden, "moderador", true), "hidden-for-moderator");
  });
  test("o autor é avisado de que o comentário foi ocultado", () => {
    strictEqual(commentView(hidden, "autor", false), "hidden-for-author");
  });
});
