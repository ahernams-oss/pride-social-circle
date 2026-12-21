import { test } from "node:test";
import { strictEqual } from "node:assert";
import { canBulkApproveRegistration } from "./registration-review";

test("a aprovação em lote permite apenas cadastros pendentes verificados", () => {
  strictEqual(canBulkApproveRegistration("pending", true), true);
  strictEqual(canBulkApproveRegistration("pending", false), false);
  strictEqual(canBulkApproveRegistration("pending", undefined), false);
  strictEqual(canBulkApproveRegistration("approved", true), false);
  strictEqual(canBulkApproveRegistration("rejected", true), false);
});