// fix-web.js - run after "npx expo export --platform web"
// Cloudflare Pages skips folders named node_modules, which would hide the app's icons.
const fs = require("fs");
const path = require("path");

const dist = path.join(__dirname, "dist");
const from = path.join(dist, "assets", "node_modules");
const to = path.join(dist, "assets", "vendor");

if (!fs.existsSync(path.join(dist, "index.html"))) {
  console.log('dist/index.html is missing. In app.json set "output": "single", then export again.');
  process.exit(1);
}
if (fs.existsSync(from)) fs.renameSync(from, to);

const jsDir = path.join(dist, "_expo", "static", "js", "web");
for (const name of fs.readdirSync(jsDir).filter((n) => n.endsWith(".js"))) {
  const file = path.join(jsDir, name);
  const code = fs.readFileSync(file, "utf8");
  fs.writeFileSync(file, code.split("assets/node_modules").join("assets/vendor"));
}
console.log("Done. Upload the dist folder now.");
