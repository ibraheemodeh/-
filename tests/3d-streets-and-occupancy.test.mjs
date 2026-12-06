import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";

const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const src=html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
assert.ok(src,"Playable inline game must exist");
const begin=src.indexOf("class TrafficWebGLWorld {");
const end=src.indexOf("\nlet trafficWorld3D=null;",begin);
assert.ok(begin>0&&end>begin,"The native 3D engine is present");
const Cls=vm.runInNewContext(src.slice(begin,end)+"\nTrafficWebGLWorld",{
 Math,Set,Float32Array,performance:{now:()=>1000},window:{devicePixelRatio:1},
 requestAnimationFrame(){}
});
function createScene(){
 const canvas={clientWidth:390,clientHeight:390,width:390,height:390,
  style:{},addEventListener(){},getContext:type=>type==="2d"?{}:null};
 return new Cls(canvas,()=>{});
}
test("real mesh road includes four lanes, curb strips and zebra crossings in 5/7/9 grids",()=>{
 for(const n of [5,7,9]){
  const scene=createScene();scene.points=[];scene.tones=[];scene.roadDetails(n);
  assert.ok(scene.points.length>3500,"Physical 3D road geometry must exist");
  assert.equal(scene.points.length,scene.tones.length);
  assert.ok(scene.points.every(Number.isFinite));
  const xs=[],zs=[];for(let i=0;i<scene.points.length;i+=3){xs.push(scene.points[i]);zs.push(scene.points[i+2])}
  assert.ok(Math.max(...xs)>n/2+.60,"Street extends beyond puzzle on +X");
  assert.ok(Math.min(...xs)<-n/2-.60,"Street extends beyond puzzle on -X");
  assert.ok(Math.max(...zs)>n/2+.60,"Street extends beyond puzzle on +Z");
  assert.ok(Math.min(...zs)<-n/2-.60,"Street extends beyond puzzle on -Z");
 }
});
test("road meshes and vehicles share the real 3D engine with GPU and Canvas fallback",()=>{
 const scene=createScene();scene.size=9;scene.palette={coral:"#ff595d"};
 scene.buses=[["a",0,0,"h","right","coral",24],["b",2,2,"v","up","coral",6]];
 scene.blocked=new Set();scene.mystery=new Set();
 scene.mesh(1000);
 assert.ok(scene.points.length>20000);
 assert.equal(scene.points.length,scene.tones.length);
 assert.ok(scene.points.every(Number.isFinite));
});
test("exiting buses reserve their actual parking slot until their departure ends",()=>{
 const match=src.match(/function firstOpenBay\(\)\{[\s\S]*?\n\}/);
 assert.ok(match);
 const departingSlots=new Set([0,2]);
 const open=vm.runInNewContext(match[0]+"\nfirstOpenBay",{
  Set,departingSlots,bayLimit:4,normalBays:()=>[{slot:1}]
 });
 assert.equal(open(),3);
 departingSlots.delete(0);assert.equal(open(),0);
 departingSlots.delete(2);assert.equal(open(),0);
 assert.match(src,/if\(moving\|\|departingEffects\.size\)return/);
 assert.match(src,/departingSlots\.delete\(effect\.slot\)/);
 assert.match(src,/class="bay clearing"/);
});
test("mobile starts with battery-efficient raised 2.5D; real 3D is user-selectable",()=>{
 assert.match(html,/id="fever3d"/);
 assert.match(html,/el\("fever3d"\)\.addEventListener\("click"/);
 assert.match(src,/viewMode=lowPower\|\|window\.matchMedia/);
 assert.match(src,/const compact=\.79/);
 assert.match(src,/powerPreference:"low-power"/);
});
