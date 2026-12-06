import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";

const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const js=html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
assert.ok(js);
const first=js.indexOf("class TrafficWebGLWorld {"),last=js.indexOf("\nlet trafficWorld3D=null;",first);
assert.ok(first>=0&&last>first);
function cpuWorld(){
 const paints=[],listeners={},ctx={
  setTransform(...a){this.transform=a},fillRect(){paints.push("background")},
  beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){paints.push("triangle")},fillStyle:""
 };
 const canvas={
  clientWidth:420,clientHeight:420,width:0,height:0,style:{},
  getContext:type=>type==="2d"?ctx:null,
  addEventListener:(key,callback)=>listeners[key]=callback,
  getBoundingClientRect:()=>({left:0,top:0,right:420,bottom:420,width:420,height:420}),
  setAttribute(){},
 };
 const context={Math,Set,Float32Array,
  window:{devicePixelRatio:1},performance:{now:()=>1000},
  requestAnimationFrame:()=>{}};
 const Cls=vm.runInNewContext(js.slice(first,last)+"\nTrafficWebGLWorld",context);
 const tapped=[],scene=new Cls(canvas,bus=>tapped.push(bus[0]));
 return {scene,canvas,paints,ctx,listeners,tapped};
}
const bus=["a",1,1,"h","right","coral"];

test("software Canvas renderer creates real 3D triangles when WebGL is blocked",()=>{
 const {scene,canvas,paints}=cpuWorld();
 assert.equal(scene.software,true);
 scene.setState([bus],5,{coral:"#fb5d65"},[]);
 scene.draw(1000);
 assert.ok(paints.includes("background"));
 assert.ok(paints.filter(x=>x==="triangle").length>100,"ground and 3D bus must be painted as polygons");
 assert.equal(canvas.width,420);
 assert.ok(scene.points.some(y=>y>.8),"3D model must have real roof height");
});

test("touch target and camera work in CPU 3D exactly like WebGL mode",()=>{
 const {scene,listeners,tapped}=cpuWorld();
 scene.setState([bus],5,{coral:"#fb5d65"},[]);
 scene.draw(1000);
 const [x,,z]=scene.coordinates(bus);
 const [clientX,clientY]=scene.projection(x,.81,z);
 assert.equal(scene.pick({clientX,clientY})?.[0],"a");
 listeners.pointerup({clientX,clientY});
 assert.deepEqual(tapped,["a"]);
 const old=Array.from(scene.mvp);
 scene.turnCamera();scene.draw(1016);
 assert.notDeepEqual(Array.from(scene.mvp),old);
});

test("CPU fallback paints 18 buses at the crowded 7x7 stage",()=>{
 const base=js.indexOf("const BASE_LEVELS = ["),end=js.indexOf("const ROUTES=",base);
 const levels=vm.runInNewContext(js.slice(base,end)+"\nLEVELS");
 const level=levels[46];
 const {scene,paints}=cpuWorld();
 scene.setState(level.buses,7,{},[]);
 scene.draw(1000);
 assert.equal(scene.buses.length,18);
 assert.ok(paints.length>1200,"All 18 3D vehicles and scenery must be rendered");
});

test("CPU renderer skips back-facing surfaces and throttles animated frames",()=>{
 const {scene,paints}=cpuWorld();
 scene.setState([bus],5,{coral:"#fb5d65"},[]);
 scene.draw(1000);
 assert.ok(paints.filter(v=>v==="triangle").length<scene.points.length/9,"hidden faces must be culled");
 scene.depart(bus);
 const first=paints.length;
 scene.draw(1040);
 const second=paints.length;
 assert.ok(second>first,"first frame after 40 ms should render");
 scene.draw(1050);
 assert.equal(paints.length,second,"software animation should not rerender more than ~30 FPS");
 scene.draw(1090);
 assert.ok(paints.length>second);
});

test("CPU renderer draws octagonal bus surfaces and block-hit flash",()=>{
 const {scene}=cpuWorld();
 scene.setState([bus],5,{coral:"#fb5d65"},[]);
 scene.draw(1000);
 assert.equal(typeof scene.beveled,"function");
 assert.ok(scene.points.length/9>150,"3D geometry must use detailed bus faces");
 scene.pulseBlock("a");
 assert.equal(scene.blockFlash.id,"a");
 scene.draw(1050);
 assert.ok(scene.points.every(Number.isFinite));
});

test("CPU 3D portal geometry and tunnel emergence use live world state",()=>{
 const {scene}=cpuWorld();
 scene.setState([bus],9,{coral:"#fb5d65"},[],[],true);
 scene.draw(1000);
 const withPortal=scene.points.length;
 scene.setState([bus],9,{coral:"#fb5d65"},[],[],false);
 scene.draw(1100);
 assert.ok(withPortal>scene.points.length,"Tunnel portal must contribute physical polygons");
 scene.spawnTunnel(["a"]);
 assert.ok(scene.tunnelSpawn.ids.has("a"));
 scene.draw(1150);
 assert.ok(scene.points.every(Number.isFinite));
});
