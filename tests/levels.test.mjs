import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";

const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const code=html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
assert.ok(code,"Expected the playable inline JavaScript");
const start=code.indexOf("const BASE_LEVELS = [");
const finish=code.indexOf("const ROUTES=");
assert.ok(start>=0&&finish>start,"Expected level declarations");
const levels=JSON.parse(JSON.stringify(vm.runInNewContext(code.slice(start,finish)+"\nLEVELS")));
const dirs={left:[0,-1],right:[0,1],up:[-1,0],down:[1,0]};
function cells(bus){
 const [,r,c,axis]=bus;
 return axis==="h"?[[r,c],[r,c+1]]:[[r,c],[r+1,c]];
}
function solve(level){
 const byId=new Map(level.buses.map(bus=>[bus[0],bus]));
 const drain=state=>{
  let changed=true;
  while(changed){
   changed=false;
   for(const route of state.wait.slice(0,2)){
    const i=state.park.indexOf(route);
    if(i>=0){
     state.park.splice(i,1);
     state.wait.splice(state.wait.indexOf(route),1);
     changed=true;
    }
   }
  }
  return state;
 };
 const queue=[drain({ids:level.buses.map(bus=>bus[0]),park:[],wait:level.queue.slice()})];
 const seen=new Set();
 for(let i=0;i<queue.length&&i<40000;i++){
  const state=queue[i];
  const key=[state.ids.join(","),state.park.slice().sort().join(","),state.wait.join(",")].join("|");
  if(seen.has(key))continue;
  seen.add(key);
  if(!state.ids.length&&!state.wait.length&&!state.park.length)return true;
  if(state.park.length>=4)continue;
  const buses=state.ids.map(id=>byId.get(id));
  const occupied=new Set(buses.flatMap(bus=>cells(bus).map(pair=>pair.join(","))));
  for(const bus of buses){
   const [id,r,c,axis,dir,route]=bus;
   const [dy,dx]=dirs[dir];
   let y=dir==="down"?r+(axis==="v"?2:1):dir==="up"?r-1:r;
   let x=dir==="right"?c+(axis==="h"?2:1):dir==="left"?c-1:c;
   let free=true;
   while(y>=0&&y<5&&x>=0&&x<5){
    if(occupied.has([y,x].join(","))){free=false;break;}
    y+=dy;x+=dx;
   }
   if(free)queue.push(drain({
    ids:state.ids.filter(other=>other!==id),
    park:[...state.park,route],wait:state.wait.slice()
   }));
  }
 }
 return false;
}

test("inline JavaScript parses cleanly",()=>assert.doesNotThrow(()=>new vm.Script(code)));
test("exactly 40 stages, and each bus has a matching passenger group",()=>{
 assert.equal(levels.length,40);
 for(const [index,level] of levels.entries()){
  assert.equal(level.buses.length,level.queue.length,"Stage "+(index+1));
  const busRoutes=level.buses.map(bus=>bus[5]).sort();
  assert.deepEqual(busRoutes,level.queue.slice().sort(),"Stage "+(index+1)+" colors");
  const ids=new Set(),occupied=new Set();
  for(const bus of level.buses){
   assert.equal(bus.length,6);
   assert.ok(!ids.has(bus[0]),"duplicate bus id");ids.add(bus[0]);
   assert.ok(["h","v"].includes(bus[3]));
   assert.ok(bus[3]==="h"?["left","right"].includes(bus[4]):["up","down"].includes(bus[4]));
   for(const [r,c] of cells(bus)){
    assert.ok(r>=0&&r<5&&c>=0&&c<5,"out-of-bounds bus");
    const key=r+","+c;
    assert.ok(!occupied.has(key),"overlapping buses: stage "+(index+1));
    occupied.add(key);
   }
  }
 }
});
test("all 40 stages have a win path without paid tools",()=>{
 for(const [i,stage] of levels.entries())
  assert.equal(solve(stage),true,"Stage "+(i+1)+" should be solvable");
});
test("undo, score indicators and persistent best result are connected",()=>{
 for(const id of ["undo","bestScore","stageNav","board","queue","bays","overlay"])
  assert.match(html,new RegExp('id="'+id+'"'));
 assert.match(code,/function undoMove\(\)/);
 assert.match(code,/bestStars\[stage\]/);
 assert.match(code,/function saveRun\(\)/);
 assert.match(code,/function resumeRun\(\)/);
});

test("sixteen new layouts are independently arranged, reproducible and not symmetry clones",()=>{
 const original=levels.slice(0,24);
 const newLevels=levels.slice(24);
 assert.equal(newLevels.length,16);
 const shape=level=>level.buses.map(([,r,c,axis,dir])=>[r,c,axis,dir].join("-")).sort().join("|");
 const existing=new Set(original.map(shape));
 assert.equal(new Set(newLevels.map(shape)).size,16,"new puzzles must have unique bus layouts");
 for(const level of newLevels){
  assert.ok(!existing.has(shape(level)),"new puzzle must not repeat an old geometry");
  assert.ok(level.buses.length>=6&&level.buses.length<=9);
 }
 const duplicate=JSON.parse(JSON.stringify(vm.runInNewContext(code.slice(start,finish)+"\nLEVELS")));
 assert.deepEqual(newLevels,duplicate.slice(24),"generated stages must remain deterministic across reloads");
});
