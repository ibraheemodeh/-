import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";

const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const js=html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
assert.ok(js,"Playable game JavaScript must be inline");

const first=js.indexOf("function renderBusRoof(");
const last=js.indexOf("\n/* Larger, accessible targets",first);
assert.ok(first>0&&last>first);
const render=vm.runInNewContext(js.slice(first,last)+"\nrenderBusRoof",{
 ROUTES:{coral:{color:"#fb5d65"},sky:{color:"#26a6eb"},lime:{color:"#44c65c"}},
 busSeats:bus=>[6,16,24].includes(bus[6])?bus[6]:16
});

test("the approved 2.5D vehicle art is 16–21% smaller without shrinking touch hit targets",()=>{
 assert.match(html,/width:84%!important;height:79%!important/);
 assert.match(html,/width:79%!important;height:84%!important/);
 assert.match(html,/Shrink only SVG art, not the buttons\/road collision geometry/);
 assert.match(js,/button\.style\.cssText=\`--bus:/);
 assert.match(js,/const compact=\.79;/,"Optional WebGL meshes must be compact too");
 assert.match(js,/x\*len\*compact/);
 assert.match(js,/\.950\*compact\+up,arrowPaint,compact/);
});

test("new body really includes wheels, side windows, chrome and front/rear lamps",()=>{
 for(const seats of [6,16,24]){
  const bus=["a",0,0,"h","right","coral",seats];
  const svg=render(bus,false);
  assert.match(svg,/class="toy-visible-wheels"/);
  assert.match(svg,/class="toy-side-windows"/);
  assert.match(svg,/class="roof-direction"/);
  assert.match(svg,/stroke="#fff9ea"/);
  assert.match(svg,/fill="#fffcba"/);
  assert.match(svg,/fill="#ff5969"/);
  assert.match(svg,new RegExp(">"+seats+"<\\/text>"));
  assert.equal((svg.match(/stroke="#c4edff"/g)||[]).length,2*(seats===6?2:seats===24?4:3));
 }
});

test("every direction rotates the same compact hull without changing puzzle logic",()=>{
 const shapes={right:["h","translate(0 80) rotate(-90)"],left:["h","translate(160 0) rotate(90)"],
  down:["v",'transform=""'],up:["v","translate(80 160) rotate(180)"]};
 for(const [dir,[axis,rotation]] of Object.entries(shapes)){
  const s=render(["a",0,0,axis,dir,"sky",16],false);
  assert.ok(s.includes(rotation),"Wrong front/rear orientation: "+dir);
  assert.ok(s.includes('data-direction="'+dir+'"'));
  assert.match(s,/class="capacity-hull"/);
 }
 const unknown=render(["b",0,0,"h","left","coral",6],true);
 assert.match(unknown,/>\?<\/text>/,"Mystery bus stays unrevealed");
 assert.match(unknown,/fill="#ffe36b"/,"Mystery arrow has warning contrast");
});
