import { describe, test } from "node:test";
import { strictEqual } from "node:assert";
import { canMemorialAction, memorialDisplayName, memorialPhotoError } from "./memorial";

describe("Memorial permissions", () => {
  test("administrators can manage tributes", () => {
    strictEqual(canMemorialAction(true, false, false), true);
  });

  test("authorized members need view and the specific action", () => {
    strictEqual(canMemorialAction(false, true, true), true);
    strictEqual(canMemorialAction(false, true, false), false);
    strictEqual(canMemorialAction(false, false, true), false);
  });
});

describe("Memorial presentation and photos", () => {
  test("the Lions title initials precede the member name", () => {
    strictEqual(memorialDisplayName({ full_name: "Anselmo Hernams", lions_title: "MJF PDG" }), "MJF PDG Anselmo Hernams");
    strictEqual(memorialDisplayName({ full_name: "Anselmo Hernams", lions_title: "PDG — Past-Governador Distrital" }), "PDG Anselmo Hernams");
    strictEqual(memorialDisplayName({ full_name: "Anselmo Hernams", lions_title: null }), "Anselmo Hernams");
  });

  test("photos over 2 MB or in another format are rejected", () => {
    strictEqual(memorialPhotoError({ size: 2 * 1024 * 1024 + 1, type: "image/jpeg" }) !== null, true);
    strictEqual(memorialPhotoError({ size: 1024, type: "image/gif" }), "Use uma foto JPG, PNG ou WEBP.");
    strictEqual(memorialPhotoError({ size: 1024, type: "image/png" }), null);
  });
});
