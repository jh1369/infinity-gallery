import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

// Inject two independent pointers into the same handler used by the dialog.
// This test runs without a browser. Layout and native gestures still need UI checks.
class Element extends EventTarget {
  constructor() {
    super();
    this.children = [];
    this.style = {};
    this.classList = { toggle() {} };
  }
  querySelector(sel) {
    return this[sel] ??= new Element();
  }
  querySelectorAll(sel) {
    return sel.includes(".zoom") ? [new Element(), new Element(), new Element()] : [];
  }
  setPointerCapture() {}
  removeAttribute() {}
  replaceChildren() {}
  showModal() { this.open = true; }
  close() { this.open = false; this.dispatchEvent(new Event("close")); }
  getBoundingClientRect() { return {left:0,top:0,width:390,height:600}; }
  pointer(type,id,clientX,clientY=300) {
    this.dispatchEvent(Object.assign(new Event("pointer"+type), {
      pointerId:id, clientX, clientY, button:0, isPrimary:id===1
    }));
  }
}
function setup(){
  const document = new Element(), window = new Element(), stage = new Element();
  runInNewContext(readFileSync(new URL("../js/viewer.js",import.meta.url),"utf8"),
    {window,document,performance,AbortController});
  const changes = [];
  const viewer = window.createViewer({
    photos:[{kind:"studio"},{kind:"scene"}],name:"Test", modes:{}, icon:()=>"",escape:String,
    stage, thumbs:new Element(), change:i => changes.push(i)
  });
  const box = document.querySelector("#viewer"), screen = box.querySelector(".screen");
  Object.assign(screen,{clientWidth:390,clientHeight:600});
  const img = screen.querySelector("img");
  Object.assign(img,{clientWidth:390,clientHeight:500});
  viewer.select(0);
  stage.onclick({detail:1});
  return {viewer,box,screen,img,changes};
}
test("Pinch, pan bounds, release, reset and swipe",()=>{
  const {viewer,box,screen,img,changes}=setup();
  screen.pointer("down",1,145);
  screen.pointer("down",2,245);
  screen.pointer("move",1,95);
  screen.pointer("move",2,295);
  assert.equal(img.style.transform,"translate3d(0px,0px,0) scale(2)");
  screen.pointer("up",2,295);
  screen.pointer("move",1,385);
  assert.equal(img.style.transform,"translate3d(195px,0px,0) scale(2)");
  screen.pointer("up",1,385);
  assert.deepEqual(changes,[0]);
  viewer.select(1);
  assert.equal(img.style.transform,"translate3d(0px,0px,0) scale(1)");
  screen.pointer("down",1,100);
  screen.pointer("up",1,230);
  assert.deepEqual(changes,[0,1,0]);
  screen.pointer("down",1,120);
  screen.pointer("up",1,121,450);
  assert.equal(box.open,false);
  viewer.dispose();
});
test("Cancelled gestures never switch the visible photo",()=>{
  const {viewer,screen,changes}=setup();
  screen.pointer("down",1,240);
  screen.pointer("cancel",1,100);
  screen.pointer("up",1,100);
  assert.deepEqual(changes,[0]);
  viewer.dispose();
});
