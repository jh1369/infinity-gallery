import fs from "node:fs";
import {resolve,extname} from "node:path";
import {fileURLToPath} from "node:url";
import assert from "node:assert/strict";

const output = resolve(process.argv[2] || "../infinity-offline.html");
process.chdir(fileURLToPath(new URL("../",import.meta.url)));
assert(!output.startsWith(process.cwd()+"/") && output.endsWith(".html"),"把离线副本存到发布目录外");
const read = f => fs.readFileSync(f.split("?")[0],"utf8");
const type = {".webp":"image/webp",".jpeg":"image/jpeg",".jpg":"image/jpeg",".png":"image/png",".svg":"image/svg+xml",".woff":"font/woff"};
const embed = f => "data:" + type[extname(f)] + ";base64," + fs.readFileSync(f).toString("base64");
let html = read("index.html")
  .replace("script-src 'self'; connect-src 'self'","script-src 'unsafe-inline'; connect-src 'none'")
  .replace(/<link rel="preload".*>/g,"")
  .replace(/href="\.\/(assets\/crest.svg)"/, (_,f) => 'href="' + embed(f) + '"')
  .replace(/<link rel="stylesheet" href="\.\/([^"]+)">/g,(_,f) =>
    "<style>" + read(f).replace(/url\(\.\.\/(assets\/[^)]+)\)/g,(__,asset) => "url(" + embed(asset) + ")") + "</style>");
const data = JSON.parse(read("data/works.json"));
for (const w of data.works) for (const p of w.photos) {
  p.src = embed(p.src);
  p.thumb = embed(p.thumb);
}
const scripts = [];
html = html.replace(/<script defer src="\.\/([^"]+)"><\/script>/g,(_,f)=>{ scripts.push(read(f)); return ""; });
const saver = `
  const original = "<!doctype html>" + document.documentElement.outerHTML;
  document.querySelector("#offline").onclick = () => {
    const url = URL.createObjectURL(new Blob([original],{type:"text/html;charset=utf-8"}));
    const a = document.createElement("a");
    a.href = url;
    a.download = "无限回廊.html";
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  };
`;
const launcher = "<script>window.INFINITY_DATA=" + JSON.stringify(data).replaceAll("<","\\u003c") + ";\n" + scripts.join("\n") + "\n" + saver + "</script>";
html = html.replace("</footer>",'<p><button id="offline">保存离线副本</button></p></footer>').replace("</body>",()=>launcher+"\n</body>");
assert(!/(?:src|href)="\.\/|url\(\.\.\//.test(html));
fs.writeFileSync(output,html);
console.log("Offline bytes",fs.statSync(output).size);
