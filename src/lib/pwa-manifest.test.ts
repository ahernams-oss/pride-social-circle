import { test } from "node:test";
import { strictEqual, ok } from "node:assert";
import { readFileSync, existsSync } from "node:fs";

const manifest = JSON.parse(readFileSync(new URL("../../public/manifest.webmanifest", import.meta.url), "utf8"));

test("home-screen installation opens Lions Connecta in standalone mode", () => {
  strictEqual(manifest.name, "Lions Connecta");
  strictEqual(manifest.display, "standalone");
  strictEqual(manifest.start_url, "/");
  strictEqual(manifest.scope, "/");
  for (const size of ["192x192", "512x512"]) {
    const icon = manifest.icons.find((item: { sizes: string; purpose: string }) => item.sizes === size && item.purpose === "any");
    ok(icon);
    ok(existsSync(new URL(`../../public${icon.src}`, import.meta.url)));
  }
});

test("home-screen support does not introduce an offline service worker", () => {
  strictEqual(existsSync(new URL("../../public/sw.js", import.meta.url)), false);
  strictEqual(existsSync(new URL("../../public/service-worker.js", import.meta.url)), false);
  const pkg = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8"));
  strictEqual(pkg.dependencies["vite-plugin-pwa"], undefined);
  strictEqual(pkg.devDependencies["vite-plugin-pwa"], undefined);
});