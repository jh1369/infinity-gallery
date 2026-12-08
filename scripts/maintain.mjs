import { createHash } from "node:crypto";
import { readFileSync, readdirSync, renameSync, writeFileSync } from "node:fs";
import { extname, resolve } from "node:path";

const root = new URL("../", import.meta.url);
const read = file => readFileSync(new URL(file, root));
const readJson = file => JSON.parse(read(file));
const digest = bytes => createHash("sha256").update(bytes).digest("hex");
const present = value => typeof value === "string" && value.trim().length > 0;
const pathPattern = /^assets\/(?:images\/(?:collection|gallery|ui)(?:\/thumbs)?|fonts)\/[a-z\d][a-z\d-]*\.(?:webp|png|jpe?g|avif|woff)$/;
const assetType = { webp: "image/webp", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", avif: "image/avif", woff: "font/woff" };
const photos = record => [record.image, ...(record.additionalImages || []), record.thumbnail].filter(Boolean);

function requireValue(condition, message) {
  if (!condition) throw Error(message);
}

function fileType(bytes) {
  if (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  if (bytes.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))) return "image/png";
  if (bytes.subarray(0, 3).equals(Buffer.from("ffd8ff", "hex"))) return "image/jpeg";
  if (bytes.toString("ascii", 4, 8) === "ftyp" && /avif|avis/.test(bytes.toString("ascii", 8, 32))) return "image/avif";
  if (bytes.toString("ascii", 0, 4) === "wOFF") return "font/woff";
}

function validate({ collection, works, categories }, pending = new Map()) {
  requireValue(Array.isArray(collection) && Array.isArray(works), "馆藏和作品必须是数组");
  requireValue(categories && typeof categories === "object" && Object.hasOwn(categories, "all"), "缺少总览分类");
  for (const [id, category] of Object.entries(categories)) {
    requireValue(/^[a-z][a-z-]*$/.test(id) && present(category?.title) && present(category?.label), "分类无效 " + id);
    requireValue(!["collection", "top", "works", "halls"].includes(id), "分类与站点路由冲突 " + id);
  }
  const found = new Map();
  function checkAsset(file) {
    requireValue(typeof file === "string" && pathPattern.test(file), "无效的本地资源路径 " + String(file).slice(0, 120));
    if (found.has(file)) return;
    const bytes = pending.get(file) || read(file);
    const type = assetType[extname(file).slice(1)];
    requireValue(fileType(bytes) === type, "文件格式与扩展名不符 " + file);
    found.set(file, type);
  }
  const modelIds = new Set();
  const workIds = new Set();
  for (const [records, ids, kind] of [[collection, modelIds, "馆藏"], [works, workIds, "作品"]]) {
    for (const record of records) {
      requireValue(record && /^[A-Za-z0-9][A-Za-z0-9-]*$/.test(record.id) && typeof record.id === "string", kind + " ID 无效");
      requireValue(!ids.has(record.id), kind + " ID 重复 " + record.id);
      ids.add(record.id);
      requireValue(present(record.name), "缺少名称 " + record.id);
      if (kind === "馆藏") {
        requireValue(record.room !== "all" && Object.hasOwn(categories, record.room), "未知展厅 " + record.id);
        requireValue(present(record.series) && present(record.searchText) && present(record.image), "缺少系列、搜索词或主图 " + record.id);
      } else {
        requireValue(["涂装中", "已完成"].includes(record.status), "未知作品进度 " + record.id);
        requireValue(record.collectionId === undefined || modelIds.has(record.collectionId), "关联的馆藏 ID 不存在 " + record.id);
        if (record.coverZoom !== undefined) {
          requireValue(present(record.image) && typeof record.coverZoom === "number" &&
            record.coverZoom >= 1 && record.coverZoom <= 1.25, "作品封面缩放须在 1 至 1.25 之间 " + record.id);
        }
      }
      if (record.additionalImages !== undefined) {
        requireValue(present(record.image) && Array.isArray(record.additionalImages) && record.additionalImages.every(present), "额外照片无效 " + record.id);
      }
      if (record.photoNotes !== undefined) {
        requireValue(present(record.image) && Array.isArray(record.photoNotes) &&
          record.photoNotes.length <= 1 + (record.additionalImages?.length || 0) &&
          record.photoNotes.every(note => typeof note === "string"), "照片备注无效 " + record.id);
      }
      for (const file of photos(record)) {
        checkAsset(file);
        requireValue(found.get(file).startsWith("image/"), "记录照片须为图片 " + record.id);
      }
    }
  }
  const html = read("index.html").toString();
  for (const [, file] of html.matchAll(/<img\b[^>]*\ssrc="([^"]+)"/g)) checkAsset(file);
  for (const [, file] of read("css/main.css").toString().matchAll(/url\(\s*["']?\.\.\/([^"'\s)]+)["']?\s*\)/g)) checkAsset(file);
  for (const file of ["index.html", ...["css", "js", "data"].flatMap(dir =>
    readdirSync(new URL(dir + "/", root)).map(file => dir + "/" + file)
  )]) {
    if (!/\.(html|css|js|json)$/.test(file)) continue;
    requireValue(!/data:[\w/+.\-]+;base64,[A-Za-z0-9+/=]{512}/.test(read(file).toString()), "源文件含大段内嵌资源 " + file);
  }
  return found;
}

function embeddedData(html, name) {
  for (const [, attributes, data] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (new RegExp('\\bid=["\']' + name + '-data["\']').test(attributes)) return JSON.parse(data);
  }
  throw Error("HTML 中找不到 " + name + " 数据");
}

function decodeImage(source) {
  const match = /^data:(image\/(?:webp|png|jpeg|avif));base64,([A-Za-z0-9+/]+={0,2})$/.exec(source);
  requireValue(match, "此导出文件中的作品照片须为内嵌的 WebP、PNG、JPEG 或 AVIF");
  const bytes = Buffer.from(match[2], "base64");
  requireValue(fileType(bytes) === match[1], "内嵌照片格式无效");
  return { bytes, extension: match[1].slice(6).replace("jpeg", "jpg") };
}

const data = {
  collection: readJson("data/collection.json"),
  works: readJson("data/works.json"),
  categories: readJson("data/categories.json")
};
const [command, file, id, flag, ...rest] = process.argv.slice(2);
try {
  const referenced = validate(data);
  if (command === "check" && !file) {
    const imagePaths = [...referenced.values()].filter(type => type.startsWith("image/")).length;
    console.log(`检查通过：${data.collection.length} 件馆藏，${data.works.length} 件作品，${imagePaths} 个图片路径，${referenced.size - imagePaths} 个字体路径。`);
  } else if (command === "list-works" && file && !id) {
    for (const work of embeddedData(readFileSync(resolve(file), "utf8"), "works")) {
      console.log([work.id, work.name, work.status].join("\t"));
    }
  } else if (command === "import-work" && file && id && (!flag || flag === "--write") && !rest.length) {
    const records = embeddedData(readFileSync(resolve(file), "utf8"), "works");
    const matches = records.filter(record => record.id === id);
    requireValue(matches.length === 1 && /^[A-Za-z0-9][A-Za-z0-9-]*$/.test(id), "找不到唯一的作品 ID " + id);
    const work = { ...matches[0] };
    const pending = new Map();
    const existing = new Map([...referenced.keys()].map(path => [digest(read(path)), path]));
    function extract(source, label) {
      const { bytes, extension } = decodeImage(source);
      const hash = digest(bytes);
      if (existing.has(hash)) return existing.get(hash);
      const target = "assets/images/gallery/" + id.toLowerCase() + label + "-" + hash.slice(0, 12) + "." + extension;
      pending.set(target, bytes);
      existing.set(hash, target);
      return target;
    }
    if (work.image) work.image = extract(work.image, "");
    if (work.thumbnail) work.thumbnail = extract(work.thumbnail, "-thumb");
    if (work.additionalImages) work.additionalImages = work.additionalImages.map((source, i) => extract(source, "-angle-" + (i + 2)));
    const index = data.works.findIndex(record => record.id === id);
    data.works.splice(index < 0 ? data.works.length : index, index < 0 ? 0 : 1, work);
    validate(data, pending);
    if (flag === "--write") {
      for (const [target, bytes] of pending) {
        try {
          writeFileSync(new URL(target, root), bytes, { flag: "wx" });
        } catch (error) {
          if (error.code !== "EEXIST" || !read(target).equals(bytes)) throw error;
        }
      }
      const temporary = new URL("data/works.json." + process.pid + ".tmp", root);
      writeFileSync(temporary, JSON.stringify(data.works, null, 2) + "\n");
      renameSync(temporary, new URL("data/works.json", root));
    }
    console.log(`${flag ? "已写入" : "预览"}：${index < 0 ? "新增" : "更新"} ${id}（${work.name}），${pending.size} 个新图片路径。`);
  } else {
    throw Error("用法：node scripts/maintain.mjs check | list-works <独立 HTML> | import-work <独立 HTML> <作品 ID> [--write]");
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
