import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";

const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const source=html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
assert.ok(source,"The 3D and SVG models must ship in the offline playable HTML");

const engineStart=source.indexOf("class TrafficWebGLWorld {");
const engineStop=source.indexOf("\nlet trafficWorld3D=null;",engineStart);
assert.ok(engineStart>0&&engineStop>engineStart);
const code=source.slice(engineStart,engineStop)+"\nTrafficWebGLWorld";

function buildWorld(cpu=false){
 const ctx2d={setTransform(){},fillRect(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){}};
 const gpu={VERTEX_SHADER:1,FRAGMENT_SHADER:2,COMPILE_STATUS:3,LINK_STATUS:4,DEPTH_TEST:5,LEQUAL:6,
  ARRAY_BUFFER:7,DYNAMIC_DRAW:8,FLOAT:9,TRIANGLES:10,COLOR_BUFFER_BIT:16,DEPTH_BUFFER_BIT:32,
  createShader:()=>({}),shaderSource(){},compileShader(){},getShaderParameter:()=>true,getShaderInfoLog:()=>"",
  createProgram:()=>({}),attachShader(){},linkProgram(){},getProgramParameter:()=>true,getProgramInfoLog:()=>"",
  getUniformLocation:()=>({}),getAttribLocation:(p,name)=>name==="position"?0:1,createBuffer:()=>({}),
  enable(){},depthFunc(){},viewport(){},clearColor(){},clear(){},useProgram(){},uniformMatrix4fv(){},
  bindBuffer(){},bufferData(){},enableVertexAttribArray(){},vertexAttribPointer(){},drawArrays(){}};
 const canvas={clientWidth:390,clientHeight:390,width:0,height:0,style:{},addEventListener(){},
  getContext:type=>type==="webgl"?(cpu?null:gpu):ctx2d,
  getBoundingClientRect:()=>({top:0,left:0,right:390,bottom:390,width:390,height:390})};
 const Cls=vm.runInNewContext(code,{Math,Set,Float32Array,performance:{now:()=>1000},
  window:{devicePixelRatio:1},requestAnimationFrame(){}});
 return new Cls(canvas,()=>{});
}
const directions={right:0,left:Math.PI,down:Math.PI/2,up:-Math.PI/2};
for(const cpu of [false,true]){
 test((cpu?"Canvas3D":"WebGL")+" direction signs contain a full outlined shaft and arrowhead in all four directions",()=>{
  const scene=buildWorld(cpu);
  assert.equal(scene.software,cpu);
  const dims=[];
  for(const [direction,angle] of Object.entries(directions)){
   scene.points=[];scene.tones=[];
   scene.arrow(angle,0,0,.95,"#ffffff");
   assert.equal(scene.points.length,7*3*3*2,"Two solid 7-sided sign layers must be drawn");
   assert.equal(scene.points.length,scene.tones.length);
   assert.ok(scene.points.every(Number.isFinite));
   const x=[],z=[];
   for(let i=0;i<scene.points.length;i+=3){x.push(scene.points[i]);z.push(scene.points[i+2])}
   assert.ok(x.every(v=>Math.abs(v)<.62)&&z.every(v=>Math.abs(v)<.62),"Roof symbol stays on bus");
   if(direction==="right")assert.ok(Math.max(...x)>.5);
   if(direction==="left")assert.ok(Math.min(...x)<-.5);
   if(direction==="down")assert.ok(Math.max(...z)>.5);
   if(direction==="up")assert.ok(Math.min(...z)<-.5);
   dims.push(scene.points.length);
  }
  assert.deepEqual(dims,[126,126,126,126]);
 });
}
test("2D SVG vehicle roofs have clear facing arrow, rear lamps and headlights in all directions",()=>{
 const before=source.indexOf("function renderBusRoof(");
 const after=source.indexOf("\nfunction closeBusPicker()",before);
 assert.ok(before>0&&after>before);
 const render=vm.runInNewContext(source.slice(before,after)+"\nrenderBusRoof",{
  ROUTES:{coral:{color:"#fb5d65"}},busSeats:bus=>[6,16,24].includes(bus[6])?bus[6]:16
 });
 const expected={
  right:'transform=""',left:'transform="translate(120 64) rotate(180)"',
  down:'transform="translate(64 0) rotate(90)"',
  up:'transform="translate(0 120) rotate(-90)"'
 };
 for(const [dir,transform] of Object.entries(expected)){
  const b=["a",0,0,["right","left"].includes(dir)?"h":"v",dir,"coral",24];
  const svg=render(b,false);
  assert.match(svg,/class="roof-direction"/);
  assert.ok(svg.includes('data-direction="'+dir+'"'));
  assert.ok(svg.includes(transform),"direction transform must point toward the actual exit");
  assert.match(svg,/fill="#ff5969"/,"Rear light must be red");
  assert.match(svg,/fill="#fffcba"/,"Front headlight must be pale yellow");
  assert.match(svg,/class="capacity-hull"/);
  assert.ok(svg.includes(">24</text>"),"Coach capacity remains visible");
 }
 const hidden=render(["b",0,0,"h","left","coral",6],true);
 assert.ok(hidden.includes('data-direction="left"'));
 assert.match(hidden,/>\?<\/text>/,"Mystery marker stays visible without revealing the bus route");
});
test("3D model retains front/rear details while using the same arrow for standard and mixed fleets",()=>{
 for(const cpu of [false,true]){
  const scene=buildWorld(cpu);
  for(const seats of [6,16,24]){
   const buses=["right","left","down","up"].map((dir,i)=>[String(i),i%2,i%2,
    ["right","left"].includes(dir)?"h":"v",dir,"coral",seats]);
   scene.setState(buses,9,{coral:"#fb5d65"},[]);
   scene.draw(1000);
   assert.ok(scene.points.length>8000,"All four detailed vehicles should have geometry");
   assert.ok(scene.points.every(Number.isFinite));
   assert.equal(scene.points.length,scene.tones.length);
  }
 }
});
