// Builds web/live.js: the compiled engine and two sample contracts, for running a drill in the browser.
import { build } from "esbuild";
import { fileURLToPath } from "node:url";

const at = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));
const shims = { "node:fs/promises": "live/shims/fs.js", "node:crypto": "live/shims/crypto.js", "node:path": "live/shims/path.js" };

await build({
  entryPoints: [at("live/entry.js")],
  outfile: at("web/live.js"),
  bundle: true,
  minify: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
  loader: { ".wasm": "binary" },
  define: { "process.env.FREEZEDRILL_CONCURRENCY": "undefined" },
  legalComments: "eof",
  plugins: [{
    name: "node-shims",
    setup: (b) => b.onResolve({ filter: /^node:/ }, ({ path }) => (shims[path] ? { path: at(shims[path]) } : undefined)),
  }],
});
