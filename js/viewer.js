// One selection drives the inline photograph, thumbnails and lightbox.
window.createViewer = function ({photos,name,modes,icon,escape,thumbs,stage,change}) {
  const box = document.querySelector("#viewer");
  const events = new AbortController();
  const listen = (target,type,fn,opts={}) => target.addEventListener(type,fn,{...opts,signal:events.signal});
  const bar = photos.map((photo,i) =>
    `<button data-index="${i}" aria-label="${modes[photo.kind]} · ${escape(photo.label)}" type="button"><img draggable="false" alt="" src="${photo.thumb}"></button>`).join("");
  thumbs.innerHTML = bar;
  box.innerHTML = `
    <div class="topbar"><span class="view-label" aria-live="polite"></span>
      <button aria-label="关闭全屏" class="dismiss" autofocus>${icon("close")}</button></div>
    <div class="screen"><img draggable="false" alt=""></div>
    <button class="previous" aria-label="上一张">${icon("prev")}</button>
    <button class="following" aria-label="下一张">${icon("next")}</button>
    <div class="zoom"><button aria-label="缩小">${icon("minus")}</button><button aria-label="恢复原始大小">100%</button><button aria-label="放大">${icon("plus")}</button></div>
    <div class="thumbs" role="group" aria-label="切换全屏照片">${bar}</div>`;
  const screen = box.querySelector(".screen");
  const img = screen.querySelector("img");
  const [out,reset,into] = box.querySelectorAll(".zoom button");
  const prev = box.querySelector(".previous"), next = box.querySelector(".following");
  const buttons = [...thumbs.children,...box.querySelectorAll("[data-index]")];
  const points = new Map();
  let current = -1, scale=1, x=0, y=0, start, swipe, lastTap;
  const clamp = (n,limit) => Math.min(limit, Math.max(-limit,n));
  function paint() {
    x = clamp(x,Math.max(0,img.clientWidth * scale - screen.clientWidth)/2);
    y = clamp(y,Math.max(0,img.clientHeight * scale - screen.clientHeight)/2);
    img.style.transform = `translate3d(${x}px,${y}px,0) scale(${scale})`;
    reset.textContent = Math.round(scale * 100) + "%";
    screen.classList.toggle("panning",scale>1);
    out.disabled = scale<=1;
    into.disabled = scale>=5;
  }
  function zoom(value, cx=0, cy=0) {
    const target = Math.min(5,Math.max(1,value));
    x = cx - (cx-x)*target/scale;
    y = cy - (cy-y)*target/scale;
    scale = target;
    paint();
  }
  function show() {
    const p = photos[current];
    img.src = p.src;
    img.alt = `${name} · ${p.label}`;
    img.width = p.width;
    img.height = p.height;
    box.querySelector(".view-label").textContent = `${name}  ·  ${modes[p.kind]}   ${current+1} / ${photos.length}`;
    lastTap = null;
    zoom(1);
  }
  function select(index) {
    if (index === current) return;
    current = (index+photos.length)%photos.length;
    for (const button of buttons) button.setAttribute("aria-pressed", Number(button.dataset.index) === current);
    change(current);
    if (box.open) show();
  }
  if (photos.length === 1) {
    prev.hidden = next.hidden = thumbs.hidden = box.querySelector(".thumbs").hidden = true;
  }
  for (const b of buttons) b.onclick = () => select(+b.dataset.index);
  prev.onclick = () => select(current-1);
  next.onclick = () => select(current+1);
  box.querySelector(".dismiss").onclick = () => box.close();
  out.onclick = () => zoom(scale/1.5);
  into.onclick = () => zoom(scale*1.5);
  reset.onclick = () => zoom(1);
  listen(window,"resize",()=>{ if (box.open) paint(); });
  listen(img,"load",paint);
  listen(box,"close",()=>{ points.clear();img.removeAttribute("src"); });
  listen(document,"keydown",e=>{
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key==="ArrowLeft") select(current-1);
    if (e.key==="ArrowRight") select(current+1);
    if (!box.open) return;
    if (e.key==="+" || e.key==="=") zoom(scale*1.5);
    if (e.key==="-") zoom(scale/1.5);
    if (e.key==="0") zoom(1);
  });
  const point = e => {
    const r = screen.getBoundingClientRect();
    return {x:e.clientX-r.left-r.width/2,y:e.clientY-r.top-r.height/2};
  };
  listen(screen,"wheel",e=>{
    e.preventDefault();
    const p = point(e);
    zoom(scale*Math.exp(-e.deltaY*.002),p.x,p.y);
  },{passive:false});
  // Record the midpoint and image coordinates when fingers are added or removed.
  function center() {
    const [a,b] = points.values();
    return b ? {x:(a.x+b.x)/2,y:(a.y+b.y)/2,dist:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))} :
      {...a,dist:1};
  }
  function begin(multi) {
    start = {mid:center(),scale,x,y,multi,at:performance.now()};
  }
  listen(screen,"pointerdown",e=>{
    if (e.button!==0) return;
    if (e.isTrusted) screen.setPointerCapture(e.pointerId);
    points.set(e.pointerId,point(e));
    begin(points.size>1);
  });
  listen(screen,"pointermove",e=>{
    if (!points.has(e.pointerId)) return;
    points.set(e.pointerId,point(e));
    const mid = center();
    scale = Math.max(1,Math.min(5,start.scale*mid.dist/start.mid.dist));
    x = mid.x - (start.mid.x - start.x)*scale/start.scale;
    y = mid.y - (start.mid.y - start.y)*scale/start.scale;
    paint();
  });
  const finish = e => {
    if (!points.delete(e.pointerId)) return;
    if (points.size) return begin(true);
    if (start.multi || e.type !== "pointerup") return;
    const p = point(e), dx=p.x-start.mid.x, dy=p.y-start.mid.y;
    if (scale === 1 && Math.abs(dx)>44 && Math.abs(dx)>Math.abs(dy)*1.3) {
      select(current+(dx<0?1:-1));
    } else if (scale===1 && dy>90 && Math.abs(dx)<dy/2) {
      box.close();
    } else if (Math.hypot(dx,dy)<10 && performance.now()-start.at<350) {
      if (lastTap && performance.now()-lastTap.at<340 && Math.hypot(p.x-lastTap.x,p.y-lastTap.y)<36) {
        zoom(scale>1?1:2.5,p.x,p.y);
        lastTap=null;
      } else lastTap = {...p,at:performance.now()};
    }
  };
  for (const type of ["pointerup","pointercancel","lostpointercapture"]) listen(screen,type,finish);
  let ignoreUntil=0;
  listen(stage,"pointerdown",e=>{
    if (!e.isPrimary || e.button!==0) return;
    swipe = {x:e.clientX,y:e.clientY};
    if (e.isTrusted) stage.setPointerCapture(e.pointerId);
  });
  listen(stage,"pointercancel",()=>{swipe=null;});
  listen(stage,"pointerup",e=>{
    if (!swipe || !e.isPrimary) return;
    const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;
    swipe=null;
    if (Math.abs(dx)>40 && Math.abs(dx)>Math.abs(dy)*1.4) {
      ignoreUntil=performance.now()+350;
      select(current+(dx<0?1:-1));
    }
  });
  stage.onclick = e => {
    if (e.detail && performance.now()<ignoreUntil) return;
    box.showModal();
    show();
  };
  return {select,dispose() {
    events.abort();
    if (box.open) box.close();
    box.replaceChildren();
  }};
};
