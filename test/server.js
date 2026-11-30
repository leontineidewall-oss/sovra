// local server: static files + /api/sovra on the mock chain
const http = require("http"), fs = require("fs"), path = require("path");
const M = require("./mock")(); const A = require("../api/sovra"), L = require("../api/_lib");
const root = path.join(__dirname, ".."), types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".woff": "font/woff", ".jpg": "image/jpeg", ".png": "image/png" };
const srv = http.createServer((req, res) => {
  if (req.url.startsWith("/api/sovra")) return A(req, res);
  if (req.url.startsWith("/__hour")) { M.now += 3600e3; L.memo.clear(); res.end("ok"); return; }
  let p = decodeURIComponent(req.url.split("?")[0].split("#")[0]); if (p === "/") p = "/index.html"; if (!path.extname(p)) p += ".html";
  let f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || /\/(test|api)\//.test(f)) { res.statusCode = 404; f = path.join(root, "404.html"); }
  res.setHeader("content-type", types[path.extname(f)] || "application/octet-stream"); fs.createReadStream(f).pipe(res);
});
module.exports = { srv, M }; if (require.main === module) srv.listen(+process.env.PORT || 4441, () => console.log("up"));
