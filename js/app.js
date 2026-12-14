(() => {
  "use strict";
  const main = document.querySelector("main");
  const mast = document.querySelector("#mast");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const escape = value => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
  const icon = id => `<svg class="icon" aria-hidden="true"><use href="#${id}"/></svg>`;
  const ornament = `<span class="ornament">${icon("star")}</span>`;
  const serial = w => `No. ${String(w.number).padStart(3,"0")}`;
  const link = (w, n = 0) => `#work/${w.id}${n ? "/" + (n + 1) : ""}`;
  const image = (p, alt, lazy = true, large = false) =>
    `<img src="${large ? p.src : p.thumb}" alt="${escape(alt)}" width="${p.width}" height="${p.height}" ${lazy ? 'loading="lazy"' : 'fetchpriority="high"'} decoding="async" draggable="false">`;
  const modes = {studio:"模型鉴赏",scene:"场景欣赏",detail:"细节特写"};
  const titles = {home:"无限回廊", works:"作品长廊", timeline:"涂装年表"};
  const positions = new Map();
  const byId = new Map();
  let works, featured, routeCleanup, masonry, active, noticeTimer;
  const showNotice = text => {
    const node = document.querySelector("#notice");
    node.textContent = text;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => { node.textContent = ""; }, 2300);
  };
  function tile(w) {
    return `<a class="tile" href="${link(w)}">
      <div class="photo">${image(w.photos[0], "")}</div>
      <span class="serial">${serial(w)}</span><h3>${escape(w.name)}</h3></a>`;
  }
  function frame() {
    return `<div class="arch">
      <div class="portrait"></div>
      <svg viewBox="0 0 340 384" fill="none" aria-hidden="true" class="tracery">
        <defs>
          <linearGradient id="goldline" x1="0" x2="0" y1="0" y2="1">
            <stop stop-color="#f8dfa3"/><stop offset=".33" stop-color="#977543"/><stop offset=".55" stop-color="#edd198"/><stop offset=".89" stop-color="#a98c54"/><stop offset="1" stop-color="#efd8a7"/>
          </linearGradient>
          <path id="archway" d="M30 366V164C30 90 111.2 47.5 170 16C228.8 47.5 310 90 310 164V366Z"/>
          <g id="post"><path d="M13 163V366M13 159L19 166L13 173L7 166Z M13 358L18 363L13 368L8 363Z" fill="#091810"/>
          <path d="M10 166H16M5 178V350" stroke-width=".55"/></g>
        </defs>
        <g stroke="url(#goldline)">
          <use href="#archway" transform="translate(-12.15 -10.5) scale(1.0714 1.048)" stroke-width="1.1"/>
          <use href="#archway" transform="translate(-7.3 -5) scale(1.043 1.023)" stroke-width=".6"/>
          <use href="#archway" stroke-width="1.2"/>
          <use href="#archway" transform="translate(5.1 7) scale(.97 .973)" stroke-width=".55" opacity=".8"/>
        </g>
        <g stroke="currentColor" stroke-width=".85"><use href="#post"/><use href="#post" transform="translate(340 0) scale(-1 1)"/>
          <path d="M170 2L179 12L170 22L161 12Z M1 374H339M18 380H322"/></g>
        <use href="#star" x="160" y="-1" width="20" height="26"/>
      </svg></div>`;
  }

  let current = 0, paused = reduced.matches;
  function home() {
    const slides = works;
    const hero = slides[current];
    main.innerHTML = `<section class="hero" aria-roledescription="轮播" aria-label="回廊主展">
      <div class="hall" aria-hidden="true"><i></i><i></i></div>
      <div class="intro"><h1>无限回廊</h1><p class="caps">MINIATURES BY ECHO</p></div>
      <a class="central" href="${link(hero)}">
        ${frame()}
        <div class="inscription"><span class="serial ruled"></span><h2></h2><p class="english" lang="en"></p></div>
        <span class="enter">鉴赏作品</span>
      </a>
      <div class="controls" ${slides.length<2?"hidden":""}>
        ${slides.map((w,i)=>`<button class="gem" aria-label="展示${escape(w.name)}" title="${escape(w.name)}"><span></span></button>`).join("")}
        <button class="rotation"></button>
      </div>
    </section>
    <section class="wrap selection"><div class="headline"><h2>精选作品</h2><a href="#works">查看全部${icon("next")}</a></div>
      <div class="wall">${featured.map(tile).join("")}</div></section>`;
    const area = main.querySelector(".hero");
    const hall = area.querySelector(".hall");
    const central = area.querySelector(".central");
    const portrait = area.querySelector(".portrait");
    const inscription = area.querySelector(".inscription");
    const toggle = area.querySelector(".rotation");
    const gems = Array.from(area.querySelectorAll(".gem"));
    let timer, gesture, visible = true, ignoreClick = 0;
    const signals = new AbortController();
    const on = (el,key,fn) => el.addEventListener(key,fn,{signal:signals.signal});
    function schedule() {
      clearTimeout(timer);
      if (slides.length>1 && visible && !paused && !document.hidden && !gesture) {
        timer = setTimeout(()=>display(current+1),8000);
      }
    }
    function playback(stop) {
      paused = stop;
      toggle.title = paused ? "继续轮播" : "暂停轮播";
      toggle.setAttribute("aria-label",toggle.title);
      toggle.classList.toggle("stopped",paused);
      inscription.setAttribute("aria-live",paused?"polite":"off");
      schedule();
    }
    function display(index,initial=false) {
      current = (index+slides.length)%slides.length;
      const w = slides[current];
      const p = w.photos[0];
      area.dataset.room = w.room;
      const photo = document.createElement("div");
      photo.className = "exhibit" + (p.width>p.height ? " horizontal":"");
      photo.innerHTML = image(p,"",false);
      if (p.width>p.height) photo.prepend(photo.firstChild.cloneNode());
      const previous = portrait.lastElementChild;
      portrait.replaceChildren(photo);
      central.href = link(w);
      central.setAttribute("aria-label","鉴赏作品 · " + w.name);
      inscription.querySelector(".serial").textContent=serial(w);
      inscription.querySelector("h2").textContent=w.name;
      inscription.querySelector(".english").textContent=w.english;
      gems.forEach((g,i)=>g.setAttribute("aria-pressed",i===current));
      if (!initial && !reduced.matches) {
        portrait.prepend(previous);
        previous.animate([{opacity:1},{opacity:0}],{duration:680,fill:"forwards"}).onfinish=()=>previous.remove();
        photo.animate([{opacity:0},{opacity:1}],{duration:700});
        inscription.animate([{opacity:0},{opacity:1}],{duration:580});
      }
      schedule();
    }
    function choose(i) {
      playback(true);
      display(i);
    }
    gems.forEach((g,i)=>g.onclick=()=>choose(i));
    toggle.onclick=()=>playback(!paused);
    on(area,"keydown",e=>{
      if (e.key==="ArrowLeft" || e.key==="ArrowRight") {
        e.preventDefault();
        choose(current+(e.key==="ArrowRight"?1:-1));
        if (e.target.closest(".gem")) gems[current].focus({preventScroll:true});
      }
    });
    on(central,"focus",()=>{ if (central.matches(":focus-visible")) playback(true); });
    on(area,"pointerdown",e=>{
      if (e.button!==0 || !e.isPrimary || e.target.closest("button")) return;
      gesture={x:e.clientX,y:e.clientY,id:e.pointerId};
      e.target.closest("a,section").setPointerCapture(e.pointerId);
      schedule();
    });
    on(central,"dragstart",e=>e.preventDefault());
    on(area,"pointercancel",()=>{gesture=null;schedule();});
    on(area,"pointerup",e=>{
      if (gesture?.id!==e.pointerId) return;
      const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
      gesture=null;
      if (Math.abs(dx)>40 && Math.abs(dx)>Math.abs(dy)*1.25) {
        ignoreClick=performance.now()+360;
        choose(current+(dx<0?1:-1));
      } else schedule();
    });
    on(central,"click",e=>{ if(e.detail && performance.now()<ignoreClick)e.preventDefault(); });
    const parallax = () => {
      hall.style.transform = reduced.matches ? "" : `translateY(${Math.min(56, scrollY * .09)}px)`;
    };
    on(window,"scroll",parallax);
    on(reduced,"change",()=>{parallax();if(reduced.matches) playback(true);});
    on(document,"visibilitychange",schedule);
    const observer = new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      schedule();
    });
    observer.observe(portrait);
    playback(paused);
    display(current,true);
    routeCleanup=()=>{
      signals.abort();
      observer.disconnect();
      clearTimeout(timer);
    };
  }

  function banner(cn,en) {
    return `<header class="banner"><h1>${cn}</h1><p class="caps">${en}</p>${ornament}</header>`;
  }
  function collection() {
    main.innerHTML = `${banner(titles.works,"The Collection")}<section aria-label="全部作品" class="wall wrap">${works.map(tile).join("")}</section>`;
  }
  // Arrange by shortest column; links retain chronological keyboard order.
  function pack(wall) {
    const style = getComputedStyle(wall);
    const cols = Number(style.getPropertyValue("--columns"));
    const gap = parseFloat(style.columnGap), space = parseFloat(style.rowGap);
    const width = (wall.clientWidth - gap * (cols - 1)) / cols;
    const heights = Array(cols).fill(0);
    const tiles = Array.from(wall.children);
    for (const tile of tiles) tile.style.width = width + "px";
    const sizes = tiles.map(tile => tile.getBoundingClientRect().height);
    tiles.forEach((tile, i) => {
      const col = heights.indexOf(Math.min(...heights));
      tile.style.left = (width + gap) * col + "px";
      tile.style.top = heights[col] + "px";
      heights[col] += sizes[i] + space;
    });
    wall.style.height = Math.max(...heights) - space + "px";
  }
  function timeline() {
    const years = [...new Set(works.map(w => w.completed.slice(0,4)))];
    function row(w) {
      const [,m,d] = w.completed.split("-");
      const day = m ? `${w.approximate ? "约 " : ""}${+m} 月 ${+d} 日` : "";
      return `<li><a href="${link(w)}"><div class="time-photo">${image(w.photos[0],"")}</div>
        <div class="time-label"><span class="serial">${serial(w)}</span><time datetime="${w.completed}">${day}</time>
        <h3>${escape(w.name)}</h3>${icon("next")}</div></a></li>`;
    }
    main.innerHTML = banner(titles.timeline,"Painting Chronicle") + `<div class="chronicle">${years.map(y =>
      `<section><h2>${y}</h2><ol>${works.filter(w => w.completed.startsWith(y)).map(row).join("")}</ol></section>`).join("")}</div>`;
  }
  async function share(w) {
    const url = location.href;
    const title = `${w.name} · 无限回廊`;
    if (location.protocol === "file:") return showNotice("离线版本仅在本机浏览");
    try {
      if (navigator.share) return await navigator.share({title,url});
      await navigator.clipboard.writeText(url);
      showNotice("作品链接已复制");
    } catch (e) {
      if (e.name !== "AbortError") window.prompt("复制作品链接",url);
    }
  }
  function detail(w, initial) {
    const photos = w.photos;
    const order = works.indexOf(w);
    const adjacent = (target,caption,side) => target ?
      `<a href="${link(target)}" aria-label="${caption} · ${escape(target.name)}">${icon(side)}${caption}</a>` :
      `<a href="#works">${icon(side)}返回长廊</a>`;
    const formats = Object.keys(modes).filter(type => photos.some(photo => photo.kind === type));
    const extra = formats.length > 1 ? formats.map(type =>
      `<button type="button" data-kind="${type}">${modes[type]}</button>`).join("") : "";
    const back = history.state?.origin === "timeline" ? "timeline" : "works";
    main.innerHTML = `<article class="work ${w.room}">
      <div class="tools"><a href="#${back}">${icon("prev")}${titles[back]}</a>
        <a class="small-crest" href="#home" aria-label="回到首页">${icon("crest")}</a>
        <button type="button" class="share" aria-label="分享当前作品" title="分享当前作品">${icon("share")}</button></div>
      <div class="display">
        <section class="caption"><span class="serial">${serial(w)}</span><h1>${escape(w.name)}</h1>
          <p class="english" lang="en">${escape(w.english)}</p>
          <p class="brand">${escape(w.brand)} · ${escape(w.series)}</p>
        </section>
        <div class="modes" role="group" aria-label="照片类型">${extra}</div>
        <div class="art"><button class="stage" type="button" aria-label="全屏查看作品">
          <img alt="" draggable="false"><span>${icon("expand")}</span></button>
          <div class="thumbs" role="group" aria-label="切换作品照片"></div>
        </div>
        <nav class="step" aria-label="浏览相邻作品">${adjacent(works[order-1],"上一件","prev")}${icon("crest")}${adjacent(works[order+1],"下一件","next")}</nav>
      </div>
    </article>`;
    main.querySelector(".share").onclick = () => share(w);
    const stage = main.querySelector(".stage");
    const photo = stage.querySelector("img");
    const tabs = Array.from(main.querySelectorAll("[data-kind]"));
    const remembered = {};
    let selected;
    const viewer = window.createViewer({
      photos, name:w.name, modes, icon, escape,
      thumbs:main.querySelector(".thumbs"), stage,
      change(i) {
        const p = photos[i];
        remembered[p.kind] = i;
        if (selected !== undefined) history.replaceState(history.state,"",link(w,i));
        selected = i;
        photo.alt = `${w.name} · ${p.label}`;
        photo.width = p.width;
        photo.height = p.height;
        photo.src = p.src;
        stage.style.setProperty("--aspect",p.width/p.height);
        stage.classList.toggle("wide",p.width>p.height);
        for (const tab of tabs) tab.setAttribute("aria-pressed",tab.dataset.kind === p.kind);
        if (!reduced.matches) photo.animate([{opacity:.55},{opacity:1}],{duration:280});
      }
    });
    for (const tab of tabs) tab.onclick = () => {
      const kind = tab.dataset.kind;
      viewer.select(remembered[kind] ?? photos.findIndex(p => p.kind === kind));
    };
    viewer.select(initial);
    routeCleanup = viewer.dispose;
  }
  function render() {
    routeCleanup?.();
    routeCleanup = undefined;
    masonry?.disconnect();
    const [page,id,n] = location.hash.slice(1).split("/");
    const item = page === "work" && byId.get(id);
    const mode = item ? "work" : page === "timeline" ? "timeline" : page === "works" ? "works" : "home";
    if (active && active !== "work") positions.set(active, scrollY);
    const previous = active;
    active = mode;
    document.body.dataset.page = mode;
    for (const a of mast.querySelectorAll(".links a")) {
      if (a.hash === "#" + (item ? "works" : mode)) a.setAttribute("aria-current","page");
      else a.removeAttribute("aria-current");
    }
    document.title = (item ? item.name : titles[mode]) + " · " + (mode === "home" ? "INFINITY" : "无限回廊");
    if (item) {
      const origin = previous === "timeline" ? "timeline" : previous === "work" ? lastOrigin : "works";
      lastOrigin = origin;
      history.replaceState({origin},"");
      detail(item, item.photos[+n-1] ? +n-1 : 0);
    } else ({home,works:collection,timeline})[mode]();
    const wall = main.querySelector(".wall");
    if (wall) {
      pack(wall);
      masonry = new ResizeObserver(() => pack(wall));
      masonry.observe(wall);
      for (const tile of wall.children) masonry.observe(tile);
    }
    if (previous) main.focus({preventScroll:true});
    window.scrollTo(0,previous === "work" ? positions.get(mode) || 0 : 0);
    if (!reduced.matches) main.animate([{opacity:.75},{opacity:1}],{duration:300});
  }
  let lastOrigin = "works";
  async function boot() {
    const data = window.INFINITY_DATA ?? await fetch("./data/works.json?v=2.0.1", {cache:"no-cache"}).then(res => res.json());
    works = data.works.slice().sort((a,b) => b.completed.localeCompare(a.completed) || b.number-a.number);
    for (const w of works) byId.set(w.id,w);

    featured = data.featured.map(id => byId.get(id));
    history.scrollRestoration = "manual";
    window.addEventListener("hashchange",render);
    document.querySelector(".skip").onclick = e => {e.preventDefault();main.focus();};
    document.addEventListener("click", e => {
      const anchor = e.target.closest("a");
      if (anchor && anchor.hash === location.hash) scrollTo(0,0);
    });
    render();
  }
  boot().catch(err => {
    console.error(err);
    main.innerHTML = '<div class="loading">作品未能载入。<button>重新载入</button></div>';
    main.querySelector("button").onclick = () => location.reload();
  });
})();
