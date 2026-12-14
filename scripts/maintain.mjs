import fs from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

process.chdir(fileURLToPath(new URL("..", import.meta.url)));
const action = process.argv[2] || "check";
assert(["check", "build"].includes(action), "use build or check");
const read = f => JSON.parse(fs.readFileSync(f));
const works = read("_source/works.json");
const edition = read("_source/curation.json");
const ids = new Set(), numbers = new Set(), images = new Set(), hashes = new Set();
const thumbs = new Set();
const publicWorks = [];
const magick = args => execFileSync("magick", args, {encoding:"utf8"}).trim();
const path = "assets/images/gallery/";
const preview = "assets/images/thumbs/";
if (action === "build") fs.mkdirSync("" + preview, {recursive:true});
for (const work of works) {
  const {id, name, english, number, completed, brand, series, room, status, views} = work;
  assert.equal(status, "已完成", id + " 仅可提交完工作品");
  assert([name, english, brand, series].every(s => typeof s === "string" && s.trim()), id);
  assert(/^[a-z0-9-]+$/.test(id) && !ids.has(id), id);
  assert(Number.isSafeInteger(number) && number > 0 && !numbers.has(number), id);
  ids.add(id);
  numbers.add(number);
  assert(["fantasy", "science"].includes(room));
  assert(/^\d{4}(-\d\d-\d\d)?$/.test(completed) &&
    (completed.length === 4 || new Date(completed).toISOString().slice(0,10) === completed), id);
  const files = [work.image, ...work.additionalImages || []];
  assert(views.length === files.length && views[0].kind === "studio", id);
  const photos = files.map((src,i) => {
    const {kind,label} = views[i];
    assert(["studio","scene","detail"].includes(kind) && label?.trim(), id);
    assert(/^assets\/images\/gallery\/[a-z\d-]+\.(?:webp|jpe?g|png)$/.test(src) && !images.has(src), src);
    const file = "" + src;
    const hash = createHash("sha256").update(fs.readFileSync(file)).digest("hex");
    assert(!hashes.has(hash), "重复图片 " + src);
    hashes.add(hash);
    images.add(src);
    const [format,x,y,...meta] = magick(["identify","-quiet","-format","%m %w %h %[EXIF:*] %[IPTC:*]",file]).split(" ");
    assert(["WEBP","JPEG","PNG"].includes(format) && +x && +y, src);
    assert(!/gpslatitude|gpslongitude|gpsposition/i.test(meta.join(" ")), "位置数据 " + src);
    const thumb = preview + hash.slice(0,16) + ".webp";
    thumbs.add(thumb);
    if (action === "build" && !fs.existsSync("" + thumb)) {
      magick([file,"-resize","720x840>","-strip","-quality","86","" + thumb]);
    }
    assert(fs.statSync("" + thumb).size > 0, thumb);
    return {src,thumb,width:+x,height:+y,kind,label};
  });
  publicWorks.push({id,number,name,english,completed,approximate:work.approximate===true,brand,series,room,photos});
}
assert(works.length > 0 && edition.featured.every(id=>ids.has(id)));
assert.equal(new Set(edition.featured).size, edition.featured.length);
const result = {featured:edition.featured,works:publicWorks};
if (action === "build") fs.writeFileSync("data/works.json", JSON.stringify(result,null,2) + "\n");
assert.deepEqual(result,read("data/works.json"),"运行 build 刷新公开数据");
for (const [prefix,expected] of [[path,images],[preview,thumbs]]) {
  for (const f of fs.readdirSync(""+prefix)) assert(expected.has(prefix+f),"未引用的文件 "+f);
}
assert(!fs.existsSync("data/collection.json") && !fs.existsSync("assets/images/collection"));
console.log("OK", ids.size, "works", images.size, "images", thumbs.size, "thumbnails");
