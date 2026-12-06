import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const js=html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
assert.ok(js);
const start=js.indexOf("function streetWaypoints(");
const end=js.indexOf("function boardVehicleRect(",start);
assert.ok(start>0&&end>start);
const {streetWaypoints,streetKeyframes}=vm.runInNewContext(js.slice(start,end)+
 "\n({streetWaypoints,streetKeyframes})",{Math});
const board={left:100,right:400,top:300,bottom:600,width:300,height:300};
const destinations={left:210,top:170,width:50,height:64};
const source={left:240,top:420,width:62,height:35};
const dirs=["left","right","up","down"];
test("every open direction exits at its matching edge before driving to a free bay",()=>{
 for(const dir of dirs){
  const path=streetWaypoints(board,source,destinations,dir);
  assert.ok(path.length>=5,"Expected separate exit, street and parking phases for "+dir);
  const exit=path[1],finish=path.at(-1);
  if(dir==="left")assert.ok(exit.x<board.left);
  if(dir==="right")assert.ok(exit.x>board.right);
  if(dir==="up")assert.ok(exit.y<board.top);
  if(dir==="down")assert.ok(exit.y>board.bottom);
  assert.equal(finish.x,destinations.left+destinations.width/2);
  assert.equal(finish.y,destinations.top+destinations.height/2);
  const frames=streetKeyframes(path,source,dir,destinations.width);
  assert.equal(frames[0].offset,0);
  assert.equal(frames.at(-1).offset,1);
  assert.ok(frames.every(f=>Number.isFinite(f.offset)&&f.offset>=0&&f.offset<=1));
  assert.ok(frames.every(f=>f.opacity===1));
  for(let i=1;i<frames.length;i++)assert.ok(frames[i].offset>=frames[i-1].offset);
 }
});
test("street waypoints stay outside the occupied puzzle grid after the exit",()=>{
 for(const dir of dirs){
  const path=streetWaypoints(board,source,destinations,dir);
  for(const p of path.slice(1,-1))
   assert.ok(p.x<=board.left||p.x>=board.right||p.y<=board.top||p.y>=board.bottom,
    "Street waypoint crossed board for "+dir);
 }
});
test("collision distance follows actual first obstacle instead of a fixed shake",()=>{
 assert.match(js,/function collisionApproach\(bus,obstacle\)/);
 assert.match(js,/const approach=collisionApproach\(bus,obstacle\)/);
 assert.match(js,/trafficWorld3D\.pulseBlock\(bus\[0\],obstacle\?\.\[0\],approach,hitMs\)/);
});
test("VIP bypasses collision geometry without altering the street route rules",()=>{
 const path=streetWaypoints(board,source,destinations,"right",true);
 assert.equal(path.length,3);
 assert.equal(path[1].y,path[0].y-42);
});
test("blocked collision doesn't mutate game state while an accepted departure reserves one bay",()=>{
 assert.match(js,/if\(!vip&&!clearExit\(bus\)\)/);
 assert.match(js,/button\.classList\.add\("blocked"\)/);
 assert.match(js,/return;\s*}\s*const slot=vip\?-1:firstOpenBay\(\)/);
 assert.match(js,/if\(!vip&&slot<0\)/);
 assert.match(js,/parked\.push\(\{route:bus\[5\],need:busSeats\(bus\),capacity:busSeats\(bus\),vip,slot\}\)/);
 assert.match(js,/Math\.sin\(Math\.PI\*hit\)\*this\.blockBump\.steps/);
});
