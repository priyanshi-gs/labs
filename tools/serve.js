/**
 * Local preview for lab bundles. Serves the repo with the same CSP sandbox the portal applies
 * to simulations and badge viewers, so anything that breaks in the portal breaks here too.
 *
 *   node tools/serve.js   →  http://localhost:5500/
 */
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const PORT = Number(process.env.PORT) || 5500;
const TYPES = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml",
  ".glb": "model/gltf-binary", ".txt": "text/plain; charset=utf-8", ".md": "text/plain; charset=utf-8",
};

function listing(dir, urlPath) {
  const items = fs.readdirSync(dir, { withFileTypes: true })
    .map((d) => `<li><a href="${path.posix.join(urlPath, d.name)}${d.isDirectory() ? "/" : ""}">${d.name}${d.isDirectory() ? "/" : ""}</a></li>`)
    .join("");
  return `<!doctype html><meta charset="utf-8"><title>${urlPath}</title><body style="font:15px system-ui;padding:20px"><h3>${urlPath}</h3><ul>${items}</ul>`;
}

http.createServer((req, res) => {
  const urlPath = decodeURIComponent(new URL(req.url, "http://x").pathname);
  const file = path.join(ROOT, urlPath);
  if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
  fs.stat(file, (err, stat) => {
    if (err) { res.writeHead(404).end("Not found"); return; }
    if (stat.isDirectory()) {
      if (!urlPath.endsWith("/")) { res.writeHead(301, { Location: urlPath + "/" }).end(); return; }
      const index = ["index.html", "simulation.html"].map((n) => path.join(file, n)).find((p) => fs.existsSync(p));
      if (!index) { res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }).end(listing(file, urlPath)); return; }
      return send(index);
    }
    send(file);
  });
  function send(p) {
    const headers = {
      "Content-Type": TYPES[path.extname(p).toLowerCase()] || "application/octet-stream",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "no-store",
    };
    // The portal embeds labs in an iframe with this sandbox. Top-level pages (the harness and
    // directory listings) are left unsandboxed so the harness can host the iframe.
    // ?nosandbox=1 (on the page, picked up by its subresources via Referer) turns the sandbox off for
    // browsers that refuse sandboxed frames in local previews.
    const noSandbox = /[?&]nosandbox=1/.test(req.url) || /[?&]nosandbox=1/.test(req.headers.referer || "");
    if (!noSandbox && req.headers["sec-fetch-dest"] !== "document") {
      headers["Content-Security-Policy"] = "sandbox allow-scripts allow-modals allow-forms allow-popups";
    }
    res.writeHead(200, headers);
    fs.createReadStream(p).pipe(res);
  }
}).listen(PORT, () => console.log(`Lab preview on http://localhost:${PORT}/`));
