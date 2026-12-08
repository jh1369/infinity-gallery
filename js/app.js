"use strict";

async function readDataset(name) {
  const embedded = document.getElementById(name + "-data");
  if (embedded) return JSON.parse(embedded.textContent);
  const response = await fetch("data/" + name + ".json");
  if (!response.ok) throw Error("数据读取失败 (" + response.status + "): " + name);
  return response.json();
}

async function startGallery() {
  const element = id => document.getElementById(id);
  const [collection, works, categories] = await Promise.all([
    readDataset("collection"), readDataset("works"), readDataset("categories")
  ]);
  const home = element("home");
  const catalog = element("collection");
  const grid = element("model-grid");
  const search = element("catalog-search");
  const filters = Object.entries(categories).map(([id, category]) => {
    const button = document.createElement("button");
    button.className = "filter";
    button.type = "button";
    button.dataset.room = id;
    button.textContent = category.label;
    return button;
  });
  document.querySelector(".filters").replaceChildren(...filters);
  const countLabel = element("result-count");
  const detail = {
    dialog: element("detail-dialog"),
    image: element("detail-image"),
    title: element("detail-title"),
    english: element("detail-english"),
    category: element("detail-series"),
    close: element("detail-close"),
    actions: element("detail-actions"),
    related: element("detail-related"),
    catalogLink: element("detail-catalog-link"),
    angle: element("detail-angle"),
    photoNote: element("detail-photo-note"),
    previous: element("previous-model"),
    next: element("next-model")
  };
  let activeRoom = "all";
  let routeMode = "home";
  let linkedCatalogId = "";
  let shown = [];
  let detailItems = [];
  let detailIndex = 0;
  let detailPhotos = [];
  let detailPhotoIndex = 0;
  let returnFocus;

  element("header-count").textContent = collection.length + " 件馆藏";
  for (const wing of ["science", "fantasy"]) {
    const count = collection.filter(model => model.room === wing).length;
    element(wing + "-count").textContent = count + " 件馆藏";
  }

  function route() {
    const [hash, modelId] = location.hash.slice(1).split("/");
    const isCatalog = hash === "collection" || (hash !== "all" && Object.hasOwn(categories, hash));
    const nextMode = isCatalog ? "catalog" : "home";
    const linkedModel = hash === "collection" && collection.find(model => model.id === modelId);
    if (nextMode !== routeMode || linkedModel || linkedCatalogId) {
      search.value = linkedModel ? (linkedModel.english || linkedModel.name) : "";
    }
    linkedCatalogId = linkedModel ? linkedModel.id : "";
    routeMode = nextMode;
    home.hidden = isCatalog;
    catalog.hidden = !isCatalog;
    const nav = isCatalog ? "nav-catalog" : hash === "works" ? "nav-works" : "nav-home";
    for (const id of ["nav-home", "nav-works", "nav-catalog"]) {
      if (id === nav) element(id).setAttribute("aria-current", "page");
      else element(id).removeAttribute("aria-current");
    }
    if (isCatalog) {
      activeRoom = hash === "collection" ? "all" : hash;
      renderCatalog();
    } else {
      grid.replaceChildren();
      renderWorks();
    }
    requestAnimationFrame(() => {
      if (!isCatalog && ["works", "halls"].includes(hash)) {
        element(hash).scrollIntoView();
      } else {
        window.scrollTo(0, 0);
      }
    });
  }

  function makeModelCard(model, index) {
    const card = document.createElement("button");
    card.className = "model-card";
    card.type = "button";
    card.dataset.wing = model.room;
    card.setAttribute("aria-label", "查看 " + model.name);
    const media = document.createElement("span");
    media.className = "model-image";
    const picture = document.createElement("img");
    picture.alt = "";
    picture.loading = index < 8 ? "eager" : "lazy";
    if (model.thumbnail) picture.srcset = model.thumbnail + " 1x, " + model.image + " 2x";
    picture.src = model.image;
    const caption = document.createElement("span");
    caption.className = "model-caption";
    const series = document.createElement("span");
    series.className = "model-series";
    series.textContent = model.series;
    const title = document.createElement("span");
    title.className = "model-name";
    const prefix = model.series + "：";
    title.textContent = model.name.startsWith(prefix) ? model.name.slice(prefix.length) : model.name;
    media.append(picture);
    caption.append(series, title);
    if (model.progress) {
      const progress = document.createElement("span");
      progress.className = "work-status";
      progress.textContent = model.progress;
      caption.append(progress);
    }
    card.append(media, caption);
    card.addEventListener("click", () => openDetail(shown, index, card));
    return card;
  }

  function renderCatalog() {
    const terms = search.value.toLowerCase().replace(/[’‘]/g, "'").replace(/[–—]/g, "-").trim().split(/\s+/).filter(Boolean);
    shown = collection.filter(model => (
      (activeRoom === "all" || model.room === activeRoom) &&
      terms.every(term => model.searchText.includes(term))
    ));
    element("catalog-title").textContent = categories[activeRoom].title;
    for (const filter of filters) {
      filter.setAttribute("aria-pressed", String(filter.dataset.room === activeRoom));
    }
    grid.replaceChildren(...shown.map(makeModelCard));
    countLabel.textContent = shown.length + " 件馆藏";
    element("no-results").hidden = shown.length > 0;
  }

  function renderWorks() {
    const ordered = [...works].sort((a, b) => Number(Boolean(b.image)) - Number(Boolean(a.image)));
    const photographed = ordered.filter(work => work.image);
    const tiles = ordered.map((work, index) => {
      const tile = document.createElement(work.image ? "button" : "article");
      tile.className = "work";
      tile.dataset.status = work.status;
      if (work.image) {
        tile.type = "button";
        tile.dataset.photo = "";
        tile.setAttribute("aria-label", "查看作品 " + work.name);
        const media = document.createElement("span");
        media.className = "work-media";
        const photo = document.createElement("img");
        photo.className = "work-image";
        photo.alt = "";
        photo.loading = index < 2 ? "eager" : "lazy";
        photo.src = work.image;
        const backdrop = photo.cloneNode(false);
        backdrop.className = "work-backdrop";
        if (typeof work.coverZoom === "number") photo.style.setProperty("--cover-zoom", work.coverZoom);
        media.append(backdrop, photo);
        tile.append(media);
        tile.addEventListener("click", () => openDetail(photographed, photographed.indexOf(work), tile));
      }
      const copy = document.createElement("span");
      copy.className = "work-copy";
      const name = document.createElement("strong");
      name.textContent = work.name;
      const status = document.createElement("span");
      status.className = "work-status";
      status.textContent = work.status;
      copy.append(name, status);
      tile.append(copy);
      return tile;
    });
    element("work-grid").replaceChildren(...tiles);
  }

  function showDetailPhoto(index) {
    detailPhotoIndex = index;
    const record = detailItems[detailIndex];
    detail.image.src = detailPhotos[index];
    detail.image.alt = detailPhotos.length > 1
      ? record.name + " · 角度 " + (index + 1)
      : record.name;
    detail.photoNote.textContent = record.photoNotes?.[index] || "";
    detail.photoNote.hidden = !detail.photoNote.textContent;
    detail.angle.hidden = detailPhotos.length < 2;
    detail.angle.textContent = "切换照片 " + (index + 1) + "/" + detailPhotos.length;
  }

  function showDetail(index) {
    const record = detailItems[index];
    if (!record) return;
    detailIndex = index;
    detailPhotos = [record.image, ...(record.additionalImages || [])];
    showDetailPhoto(0);
    detail.dialog.dataset.view = record.status ? "work" : "catalog";
    detail.title.textContent = record.name;
    detail.category.textContent = record.status || [record.series, record.progress].filter(Boolean).join(" · ");
    detail.english.textContent = record.english || "";
    detail.english.hidden = !record.english || record.english === record.name;
    const matchingModel = collection.find(model => model.id === record.collectionId);
    detail.catalogLink.hidden = !matchingModel;
    if (matchingModel) detail.catalogLink.href = "#collection/" + matchingModel.id;
    else detail.catalogLink.removeAttribute("href");
    const relatedRecords = works.filter(work => work.collectionId === record.id && work.image);
    detail.related.replaceChildren(...relatedRecords.map(related => {
      const button = document.createElement("button");
      button.className = "secondary";
      button.type = "button";
      button.textContent = "查看我的涂装";
      if (relatedRecords.length > 1) button.textContent += " · " + related.name;
      button.addEventListener("click", () => {
        detailItems = relatedRecords;
        showDetail(relatedRecords.indexOf(related));
        detail.close.focus();
      });
      return button;
    }));
    detail.related.hidden = !relatedRecords.length;
    detail.actions.hidden = detailItems.length < 2;
    detail.previous.disabled = index === 0;
    detail.next.disabled = index === detailItems.length - 1;
  }

  function openDetail(items, index, opener) {
    returnFocus = opener;
    detailItems = items;
    showDetail(index);
    detail.dialog.showModal();
    detail.close.focus();
  }

  for (const button of filters) {
    button.addEventListener("click", () => {
      if (linkedCatalogId) {
        search.value = "";
        linkedCatalogId = "";
      }
      activeRoom = button.dataset.room;
      const hash = activeRoom === "all" ? "collection" : activeRoom;
      history.replaceState(null, "", "#" + hash);
      renderCatalog();
    });
  }
  element("nav-catalog").addEventListener("click", () => {
    if (location.hash === "#collection") {
      search.value = "";
      renderCatalog();
    }
  });
  search.addEventListener("input", renderCatalog);
  detail.close.addEventListener("click", () => detail.dialog.close());
  detail.catalogLink.addEventListener("click", () => detail.dialog.close());
  detail.angle.addEventListener("click", () => showDetailPhoto((detailPhotoIndex + 1) % detailPhotos.length));
  detail.previous.addEventListener("click", () => showDetail(detailIndex - 1));
  detail.next.addEventListener("click", () => showDetail(detailIndex + 1));
  detail.dialog.addEventListener("click", event => {
    if (event.target === detail.dialog) detail.dialog.close();
  });
  detail.dialog.addEventListener("close", () => returnFocus?.focus());
  detail.dialog.addEventListener("keydown", event => {
    if (event.key === "ArrowLeft") showDetail(detailIndex - 1);
    if (event.key === "ArrowRight") showDetail(detailIndex + 1);
  });
  element("back-top").addEventListener("click", event => {
    event.preventDefault();
    window.scrollTo(0, 0);
  });
  installEditor(element, works, async (existing, updated) => {
    const replacement = { ...existing, ...updated };
    if (existing?.image !== updated.image) delete replacement.coverZoom;
    const next = existing
      ? works.map(work => work === existing ? replacement : work)
      : [...works, replacement];
    await downloadGallery({ collection, works: next, categories });
    works.splice(0, works.length, ...next);
    renderWorks();
  });
  window.addEventListener("hashchange", route);
  route();
}

startGallery().catch(error => {
  document.getElementById("load-error").hidden = false;
  console.error(error);
});
