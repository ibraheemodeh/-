import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const src=html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
assert.ok(src,"Expected an inline offline 3D engine");
const start=src.indexOf("class TrafficWebGLWorld {");
const stop=src.indexOf("\nlet trafficWorld3D=null;",start);
assert.ok(start>=0&&stop>start,"3D class must be shipped with the playable HTML");
function world(){
 const calls={draws:0,vertices:0},listeners={};
 const gl={VERTEX_SHADER:1,FRAGMENT_SHADER:2,COMPILE_STATUS:3,LINK_STATUS:4,DEPTH_TEST:5,LEQUAL:6,ARRAY_BUFFER:7,DYNAMIC_DRAW:8,FLOAT:9,TRIANGLES:10,COLOR_BUFFER_BIT:16,DEPTH_BUFFER_BIT:32,
  createShader:()=>({}),shaderSource(){},compileShader(){},getShaderParameter:()=>true,getShaderInfoLog:()=>"",
  createProgram:()=>({}),attachShader(){},linkProgram(){},getProgramParameter:()=>true,getProgramInfoLog:()=>"",
  getUniformLocation:()=>({}),getAttribLocation:(p,name)=>name==="position"?0:1,createBuffer:()=>({}),
  enable(){},depthFunc(){},viewport(){},clearColor(){},clear(){},useProgram(){},uniformMatrix4fv(){},
  bindBuffer(){},bufferData(target,data){if(data.length>100)calls.vertices=data.length/3},
  enableVertexAttribArray(){},vertexAttribPointer(){},drawArrays(mode,start,count){calls.draws++;calls.vertices=count}
 };
 const canvas={width:0,height:0,clientWidth:420,clientHeight:420,style:{},
  getContext:()=>gl,addEventListener:(k,v)=>listeners[k]=v,
  getBoundingClientRect:()=>({left:0,top:0,right:420,bottom:420,width:420,height:420})};
 const ctx={Float32Array,Math,Set,performance:{now:()=>1000},window:{devicePixelRatio:1},requestAnimationFrame(){}};
 const Cls=vm.runInNewContext(src.slice(start,stop)+"\nTrafficWebGLWorld",ctx);
 const selected=[],scene=new Cls(canvas,bus=>selected.push(bus[0]));
 return {scene,canvas,calls,listeners,selected};
}
const sample=["a",1,1,"h","right","coral"];
test("real GPU geometry builds a depth-tested road and buses",()=>{
 const {scene,calls}=world();
 scene.setState([sample],5,{coral:"#fb5d65"},[]);
 scene.draw(1000);
 assert.ok(calls.draws>0,"GPU must receive a draw call");
 assert.ok(calls.vertices>250,"road and bus must be 3D triangle meshes");
 assert.ok(scene.points.some(v=>v>.8),"geometry must extend into the vertical Y axis");
 assert.equal(scene.points.length,scene.tones.length);
 assert.equal(scene.canvas.width,420);
});
test("3D touch picking dispatches the corresponding game bus",()=>{
 const {scene,listeners,selected}=world();
 scene.setState([sample],5,{coral:"#fb5d65"},[]);
 scene.camera();
 const [x,,z]=scene.coordinates(sample);
 const [clientX,clientY]=scene.projection(x,.81,z);
 assert.ok(clientX>0&&clientX<420&&clientY>0&&clientY<420);
 const picked=scene.pick({clientX,clientY});
 assert.equal(picked?.[0],"a");
 listeners.pointerup({clientX,clientY});
 assert.deepEqual(selected,["a"]);
});
test("camera turns and a departing bus travels in its painted direction",()=>{
 const {scene}=world();
 scene.setState([sample],5,{coral:"#fb5d65"},[]);
 scene.camera();const before=Array.from(scene.mvp);
 scene.turnCamera();scene.camera();
 assert.notDeepEqual(Array.from(scene.mvp),before);
 const [initialX]=scene.coordinates(sample);
 const [movedX]=scene.coordinates(sample,.5);
 assert.ok(movedX>initialX);
 scene.depart(sample,false);
 assert.equal(scene.moving.id,"a");
});

test("all bus roof centers are individually clickable in 5x5 and crowded 7x7 stages",()=>{
 const levelStart=src.indexOf("const BASE_LEVELS = [");
 const levelEnd=src.indexOf("const ROUTES=",levelStart);
 const stages=vm.runInNewContext(src.slice(levelStart,levelEnd)+"\nLEVELS");
 for(const index of [0,15,25,40,46,51]){
  const {scene}=world(),stage=stages[index];
  scene.setState(stage.buses,stage.size||5,{},[]);
  scene.camera();
  for(const bus of stage.buses){
   const [x,,z]=scene.coordinates(bus);
   const [clientX,clientY]=scene.projection(x,.81,z);
   assert.equal(scene.pick({clientX,clientY})?.[0],bus[0],"wrong tap target for bus "+bus[0]+" in stage "+(index+1));
  }
 }
});

test("camera zoom changes real projection without changing bus geometry or rules",()=>{
 const {scene}=world();
 scene.setState([sample],9,{coral:"#fb5d65"},[]);
 scene.camera();
 const initial=Array.from(scene.mvp);
 assert.equal(scene.cycleZoom(),1.12);
 scene.camera();
 assert.notDeepEqual(Array.from(scene.mvp),initial);
 assert.equal(scene.cycleZoom(),1.24);
 assert.equal(scene.cycleZoom(),1);
 scene.camera();
 assert.deepEqual(Array.from(scene.mvp),initial);
});

test("real GPU bus hull has extra roof geometry without breaking picking",()=>{
 const {scene}=world();
 scene.setState([sample],5,{coral:"#fb5d65"},[]);
 scene.draw(1000);
 assert.equal(typeof scene.beveled,"function");
 const vertices=scene.points.length/3;
 assert.ok(vertices>200,"bus geometry should contain 3D rounded surfaces");
 const [x,,z]=scene.coordinates(sample),[clientX,clientY]=scene.projection(x,.81,z);
 assert.equal(scene.pick({clientX,clientY})?.[0],"a");
});
