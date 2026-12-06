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
 const size=level.size||5;
 if(level.solution){
  const active=level.buses.slice();
  if(level.solution.length!==active.length)return false;
  for(let index=0;index<level.solution.length;index++){
   const bus=active.find(b=>b[0]===level.solution[index]);
   const group=level.queue[index];
   if(!bus||bus[5]!== (Array.isArray(group)?group[0]:group)|| (Array.isArray(group)&&bus[6]!==group[1]))return false;
   const occupied=new Set(active.filter(b=>b!==bus).flatMap(other=>cells(other).map(pair=>pair.join(","))));
   const [,r,c,axis,dir]=bus;
   const [dy,dx]=dirs[dir];
   let y=dir==="down"?r+(axis==="v"?2:1):dir==="up"?r-1:r;
   let x=dir==="right"?c+(axis==="h"?2:1):dir==="left"?c-1:c;
   while(y>=0&&y<size&&x>=0&&x<size){
    if(occupied.has(y+","+x))return false;
    y+=dy;x+=dx;
   }
   active.splice(active.indexOf(bus),1);
  }
  return !active.length;
 }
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
   while(y>=0&&y<size&&x>=0&&x<size){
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
test("exactly 80 stages, and each bus has a matching passenger group",()=>{
 assert.equal(levels.length,80);
 for(const [index,level] of levels.entries()){
  assert.equal(level.buses.length,level.queue.length,"Stage "+(index+1));
  const busRoutes=level.buses.map(bus=>bus[5]).sort();
  assert.deepEqual(busRoutes,level.queue.map(q=>Array.isArray(q)?q[0]:q).sort(),"Stage "+(index+1)+" colors");
  const ids=new Set(),occupied=new Set();
  for(const bus of level.buses){
   assert.equal(bus.length,index<72?6:7);
   if(index>=72)assert.ok([6,16,24].includes(bus[6]));
   assert.ok(!ids.has(bus[0]),"duplicate bus id");ids.add(bus[0]);
   assert.ok(["h","v"].includes(bus[3]));
   assert.ok(bus[3]==="h"?["left","right"].includes(bus[4]):["up","down"].includes(bus[4]));
   for(const [r,c] of cells(bus)){
    assert.ok(r>=0&&r<(level.size||5)&&c>=0&&c<(level.size||5),"out-of-bounds bus");
    const key=r+","+c;
    assert.ok(!occupied.has(key),"overlapping buses: stage "+(index+1));
    occupied.add(key);
   }
  }
 }
});
test("all 80 stages have a win path without paid tools",()=>{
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
 const newLevels=levels.slice(24,40);
 assert.equal(newLevels.length,16);
 const shape=level=>level.buses.map(([,r,c,axis,dir])=>[r,c,axis,dir].join("-")).sort().join("|");
 const existing=new Set(original.map(shape));
 assert.equal(new Set(newLevels.map(shape)).size,16,"new puzzles must have unique bus layouts");
 for(const level of newLevels){
  assert.ok(!existing.has(shape(level)),"new puzzle must not repeat an old geometry");
  assert.ok(level.buses.length>=6&&level.buses.length<=9);
 }
 const duplicate=JSON.parse(JSON.stringify(vm.runInNewContext(code.slice(start,finish)+"\nLEVELS")));
 assert.deepEqual(newLevels,duplicate.slice(24,40),"generated stages must remain deterministic across reloads");
});

test("twelve crowded 7x7 scenes are unique and have independently verified legal dispatch orders",()=>{
 const dense=levels.slice(40,52);
 assert.equal(dense.length,12);
 assert.equal(new Set(dense.map(stage=>JSON.stringify(stage.buses))).size,12);
 for(const stage of dense){
  assert.equal(stage.size,7);
  assert.ok(stage.buses.length>=12&&stage.buses.length<=18);
  assert.equal(stage.solution.length,stage.buses.length);
  assert.equal(solve(stage),true);
 }
});

test("20 original 9x9 rush puzzles have 22–30 buses and verified legal exit plans",()=>{
 const rush=levels.slice(52,72);
 assert.equal(rush.length,20);
 const geometries=new Set();
 for(const [index,level] of rush.entries()){
  assert.equal(level.size,9);
  assert.equal(level.difficulty,"hard");
  assert.ok(level.buses.length>=22&&level.buses.length<=30);
  assert.equal(level.solution.length,level.buses.length);
  assert.equal(solve(level),true,"rush stage "+(index+53));
  geometries.add(level.buses.map(b=>b.slice(1,5).join(",")).join(";"));
 }
 assert.equal(geometries.size,20);
 const duplicate=JSON.parse(JSON.stringify(vm.runInNewContext(code.slice(start,finish)+"\nLEVELS")));
 assert.deepEqual(duplicate.slice(52,72),rush,"Rush stages must be repeatable after refresh");
});

test("mystery buses appear only in five later rush levels and use real bus ids",()=>{
 const mystery=levels.map((l,i)=>({l,i})).filter(item=>item.l.mystery?.length);
 assert.deepEqual(mystery.map(x=>x.i+1),[56,60,64,68,72]);
 for(const {l} of mystery){
  const ids=new Set(l.buses.map(b=>b[0]));
  assert.ok(l.mystery.length>=3);
  for(const id of l.mystery)assert.ok(ids.has(id));
  assert.equal(solve(l),true);
 }
});

test("eight new mixed-fleet levels preserve older puzzles and match every seat count",()=>{
 const fleet=levels.slice(72);
 assert.equal(fleet.length,8);
 for(const [i,level] of fleet.entries()){
  assert.equal(level.size,9);
  assert.equal(level.fleet,"mixed");
  assert.equal(level.buses.length,level.queue.length);
  const capacitySet=new Set(level.buses.map(b=>b[6]));
  assert.deepEqual([...capacitySet].sort((a,b)=>a-b),[6,16,24]);
  assert.equal(level.queue.reduce((n,group)=>n+group[1],0),
   level.buses.reduce((n,bus)=>n+bus[6],0));
  assert.equal(solve(level),true,"Mixed-fleet level "+(i+73)+" not solvable");
  if(i%2===0){
   assert.equal(level.tunnel.ids.length,2);
   assert.deepEqual(level.tunnel.ids,level.solution.slice(-2));
  }else assert.equal(level.tunnel,null);
  if(i>=4)assert.ok(level.timeLimit>=210);
  else assert.equal(level.timeLimit,null);
 }
 const repeat=JSON.parse(JSON.stringify(vm.runInNewContext(code.slice(start,finish)+"\nLEVELS")));
 assert.deepEqual(repeat.slice(72),fleet,"Mixed fleet generation must be deterministic");
});
