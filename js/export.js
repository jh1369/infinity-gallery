"use strict";

async function downloadGallery(datasets) {
  const page = document.documentElement.cloneNode(true);
  const downloads = new Map();
  const base = document.baseURI;

  async function fetchAsset(url) {
    const response = await fetch(url);
    if (!response.ok) throw Error("导出时无法读取文件 (" + response.status + "): " + new URL(url).pathname);
    return response;
  }

  function embedAsset(source, relativeTo = base) {
    if (source.startsWith("data:")) return source;
    const url = new URL(source, relativeTo).href;
    if (!downloads.has(url)) {
      downloads.set(url, fetchAsset(url).then(response => response.blob()).then(blob => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.addEventListener("load", () => resolve(reader.result));
        reader.addEventListener("error", () => reject(Error("导出时无法读取资源。")));
        reader.readAsDataURL(blob);
      })));
    }
    return downloads.get(url);
  }

  async function embedRecord(record) {
    const output = { ...record };
    delete output.thumbnail;
    if (record.image) output.image = await embedAsset(record.image);
    if (record.additionalImages) output.additionalImages = await Promise.all(record.additionalImages.map(source => embedAsset(source)));
    return output;
  }

  async function embedStylesheet(link) {
    const url = new URL(link.getAttribute("href"), base).href;
    const css = await (await fetchAsset(url)).text();
    const urls = [...css.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^\s)]+))\s*\)/gi)];
    const replacements = new Map(await Promise.all(urls.map(async match =>
      [match[0], await embedAsset(match[1] ?? match[2] ?? match[3], url)]
    )));
    const style = document.createElement("style");
    style.textContent = css.replace(/url\(\s*(?:"[^"]*"|'[^']*'|[^\s)]+)\s*\)/gi,
      match => 'url("' + replacements.get(match) + '")');
    link.replaceWith(style);
  }

  async function embedScript(script) {
    const url = new URL(script.getAttribute("src"), base).href;
    const source = await (await fetchAsset(url)).text();
    script.removeAttribute("src");
    script.removeAttribute("defer");
    script.textContent = source.replace(/<\/script/gi, "<\\/script");
  }

  for (const selector of ["#model-grid", "#work-grid", "#choose-work", ".filters", "#detail-related"]) {
    page.querySelector(selector).replaceChildren();
  }
  for (const popup of page.querySelectorAll("dialog")) popup.removeAttribute("open");
  for (const selector of ["#collection", "#detail-angle", "#detail-photo-note", "#detail-catalog-link", "#studio-message", "#load-error"]) {
    page.querySelector(selector).hidden = true;
  }
  page.querySelector("#detail-photo-note").textContent = "";
  page.querySelector("#detail-catalog-link").removeAttribute("href");
  page.querySelector("#detail-image").removeAttribute("src");
  page.querySelector("#detail-image").alt = "";
  page.querySelector("#home").hidden = false;
  page.querySelector("#save-studio").disabled = false;
  page.querySelector("#cancel-studio").disabled = false;
  page.querySelector('[http-equiv="Content-Security-Policy"]').content =
    "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'";

  const [collection, works] = await Promise.all([
    Promise.all(datasets.collection.map(embedRecord)),
    Promise.all(datasets.works.map(embedRecord)),
    ...Array.from(page.querySelectorAll("img[src]"), async img => {
      img.setAttribute("src", await embedAsset(img.getAttribute("src")));
    }),
    ...Array.from(page.querySelectorAll('link[rel="stylesheet"]'), embedStylesheet),
    ...Array.from(page.querySelectorAll("script[src]"), embedScript)
  ]);
  const firstScript = page.querySelector("script:not([type])");
  for (const [name, data] of Object.entries({ collection, works, categories: datasets.categories })) {
    const script = page.querySelector("#" + name + "-data") || document.createElement("script");
    script.id = name + "-data";
    script.type = "application/json";
    script.textContent = JSON.stringify(data).replaceAll("<", "\\u003c");
    firstScript.before(script);
  }

  const blob = new Blob(["<!doctype html>\n", page.outerHTML], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "无限回廊.html";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
