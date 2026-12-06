import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";

const source=readFileSync(new URL("../index.html",import.meta.url),"utf8")
 .match(/<script>([\s\S]*?)<\/script>/)?.[1];
assert.ok(source);

function launch(initialCache=new Map()){
 const nodes=new Map(),tasks=[];
 const makeClassList=(hidden=false)=>{
  const set=new Set(hidden?["hidden"]:[]);
  return {add:v=>set.add(v),remove:v=>set.delete(v),
   contains:v=>set.has(v),toggle:(v,force)=>{
    if(force===true)set.add(v);else if(force===false)set.delete(v);
    else if(set.has(v))set.delete(v);else set.add(v);
   }};
 };
 function node(id=""){
  const el={id,children:[],dataset:{},attributes:{},disabled:false,textContent:"",
   style:{cssText:"",setProperty(){}},classList:makeClassList(id==="overlay"),
   append(child){this.children.push(child)},
   setAttribute(key,value){this.attributes[key]=String(value)},remove(){},closest(){return null},
   cloneNode(){return node()},
   getBoundingClientRect(){return {top:0,left:0,right:100,bottom:100,width:100,height:100}}};
  let markup="";
  Object.defineProperty(el,"innerHTML",{
   get(){return markup},
   set(v){
    markup=v;this.children=[];
    if(id==="bays")this.children=Array.from({length:(v.match(/class="bay /g)||[]).length},()=>node());
    if(id==="queue")this.children=Array.from({length:(v.match(/class="group /g)||[]).length},()=>node());
   }
  });
  return el;
 }
 const document={
  getElementById(id){if(!nodes.has(id))nodes.set(id,node(id));return nodes.get(id)},
  createElement(){return node()},
  addEventListener(){},
  querySelectorAll(selector){
   if(selector===".flying-rider")return [];
   if(selector==="#queue .group")return this.getElementById("queue").children;
   if(selector==="#bays .bay")return this.getElementById("bays").children;
   if(selector==="#board .bus")return this.getElementById("board").children;
   return [];
  },
  body:{attributes:{},append(){},setAttribute(key,value){this.attributes[key]=String(value)}}
 };
 const cache=new Map(initialCache);
 const localStorage={
  getItem:k=>cache.get(k)??null,
  setItem:(k,v)=>cache.set(k,v),
  removeItem:k=>cache.delete(k)
 };
 const context={
  document,localStorage,
  window:{matchMedia:query=>({matches:query.includes("prefers-reduced-motion")})},
  setTimeout:(callback)=>{const item={callback,canceled:false};tasks.push(item);return item},
  clearTimeout:(item)=>{if(item)item.canceled=true},
  console
 };
 const exposed=`globalThis.game={state:()=>({stage,phase,moves,remaining:remaining.length,parked:parked.length,waiting:waiting.length,history:history.length,coins,best:bestStars[stage]||0,slots:bayLimit,pending:tunnelPending.length,time:timeLeftMs,parkedSeats:parked.map(b=>b.capacity||16),queueSeats:waiting.map(g=>g.count)}),move:()=>{const bus=remaining.find(clearExit);if(!bus)return false;const el=[...document.getElementById("board").children].find(x=>x.dataset.busId===bus[0]);dispatch(bus,el);return true},moveSuggested:()=>{const id=winningPath()?.[0];if(!id)return false;const bus=remaining.find(b=>b[0]===id);const el=[...document.getElementById("board").children].find(x=>x.dataset.busId===id);dispatch(bus,el);return true},undo:undoMove,extraBay:addSlot,advanceTimer:ms=>{const now=Date.now();lastClockTick=now-ms;tickEmergencyClock(now)},unlockBay:unlockParkingBay,buyTool:purchaseTool,credit:n=>{coins=n;saveMeta();render()},start,drawBus:renderBusRoof,
 shuffle:shuffleBuses,
 sort:sortQueue,
 usefulSort:usefulSortIndex,
 remember:recordHistory,
 boardNext:scheduleBoarding,
 frontReady:()=>frontBoardingBus()?.route||null,
 safeSwap:()=>findSafeShufflePair()?.map(b=>b[0])||null,
 attempt:id=>{const bus=remaining.find(b=>b[0]===id);if(!bus)return false;const el=[...document.getElementById("board").children].find(x=>x.dataset.busId===id);dispatch(bus,el);return true},
 check:checkState,
 inspect:()=>({remaining:remaining.map(b=>b.slice()),waiting:waiting.map(g=>({...g})),tools:{...tools},history:history.length}),
 seed:cfg=>{clearTimeout(boardingTimer);clearTimeout(jamTimer);clearTimeout(travelTimer);stage=cfg.stage??0;remaining=cfg.remaining.map(b=>b.slice());waiting=cfg.waiting.map(g=>({...g}));parked=(cfg.parked||[]).map(b=>({...b}));tools={sort:0,shuffle:0,vip:0,...cfg.tools};bayLimit=cfg.bayLimit??4;slotUsed=bayLimit>4;coins=cfg.coins??0;history=[];moving=false;vipPicking=false;phase="play";render();}
};`;
 vm.runInNewContext(source+"\n"+exposed,context);
 const flush=(limit=100)=>{
  let count=0;
  while(count<limit){
   const next=tasks.find(task=>!task.canceled);
   if(!next)break;
   next.canceled=true;next.callback();count++;
  }
  return count;
 };
 return {game:context.game,flush,cache,document};
}

test("a dispatched bus can be undone without consuming a move",()=>{
 const {game,flush}=launch();
 const initial=game.state();
 assert.equal(initial.remaining,3);
 assert.ok(game.move());
 flush(1);
 assert.equal(game.state().moves,1);
 assert.equal(game.state().history,1);
 game.undo();
 assert.equal(game.state().moves,0);
 assert.equal(game.state().remaining,initial.remaining);
 assert.equal(game.state().parked,0);
});
test("extra bay is reversible and restores the four-bay limit",()=>{
 const {game}=launch();
 assert.equal(game.state().slots,4);
 game.extraBay();
 assert.equal(game.state().slots,5);
 game.undo();
 assert.equal(game.state().slots,4);
});
test("first stage can be completed, rewarded and starred",()=>{
 const {game,flush,cache}=launch();
 let steps=0;
 while(game.state().phase==="play"&&steps++<10){
  flush(100);
  if(game.state().phase!=="play")break;
  assert.ok(game.moveSuggested(),"Expected solver backed playable move");
  flush(100);
 }
 assert.equal(game.state().phase,"won");
 assert.equal(game.state().coins,20);
 assert.equal(game.state().best,3);
 assert.equal(JSON.parse(cache.get("trafficTwistV2")).bestStars["0"],3);
});

test("all 80 stages play through the actual game state machine without tools",()=>{
 const {game,flush}=launch();
 for(let stage=0;stage<80;stage++){
  game.start(stage);
  let count=0;
  while(game.state().phase==="play"&&count++<40){
   flush(120);
   if(game.state().phase!=="play")break;
   assert.ok(game.moveSuggested(),"No next move in stage "+(stage+1));
   flush(120);
  }
  assert.equal(game.state().phase,"won","Stage "+(stage+1)+" did not complete");
 }
});

test("light and night themes toggle without resetting gameplay",()=>{
 const {game,cache,document}=launch();
 const initial=game.state();
 const toggle=document.getElementById("themeToggle");
 assert.match(toggle.textContent,/ليلي/);
 toggle.onclick();
 assert.equal(cache.get("trafficTwistThemeV1"),"night");
 assert.equal(document.body.attributes["data-theme"],"night");
 assert.equal(toggle.attributes["aria-pressed"],"true");
 toggle.onclick();
 assert.equal(cache.get("trafficTwistThemeV1"),"day");
 assert.equal(document.body.attributes["data-theme"],"day");
 assert.equal(toggle.attributes["aria-pressed"],"false");
 assert.equal(game.state().stage,initial.stage);
 assert.equal(game.state().remaining,initial.remaining);
});
test("progress is announced as an accessible numeric percentage",()=>{
 const {document}=launch();
 const progress=document.getElementById("progressTrack");
 const label=document.getElementById("progressText");
 assert.equal(progress.attributes["aria-valuenow"],"0");
 assert.match(label.textContent,/0%/);
});

test("passenger terminal visualizes actual waiting riders and updates on a completed stage",()=>{
 const {game,flush,document}=launch();
 const count=()=> (document.getElementById("passengerArc").innerHTML.match(/class="arc-passenger(?: arc-person)?"/g)||[]).length;
 const gate=document.getElementById("boardingGate");
 assert.equal(count(),48,"Stage one has three groups of 16 riders");
 assert.match(gate.textContent,/مرجان/);
 game.start(1);
 assert.equal(count(),96,"Stage two has six groups of 16 riders");
 assert.match(gate.textContent,/عسل/);
 game.start(0);
 let steps=0;
 while(game.state().phase==="play"&&steps++<15){
  flush(120);
  if(game.state().phase!=="play")break;
  assert.ok(game.moveSuggested());
  flush(120);
 }
 assert.equal(game.state().phase,"won");
 assert.equal(count(),0,"No riders should remain on the terminal visual");
 assert.match(gate.textContent,/اكتمل الصعود/);
});

test("sound is user opt-in, persistent and does not affect game state",()=>{
 const {game,cache,document}=launch();
 const button=document.getElementById("soundToggle");
 const initial=game.state();
 assert.equal(button.attributes["aria-pressed"],"false","sound should start muted");
 button.onclick();
 assert.equal(cache.get("trafficTwistSoundV1"),"on");
 assert.equal(button.attributes["aria-pressed"],"true");
 button.onclick();
 assert.equal(cache.get("trafficTwistSoundV1"),"off");
 assert.equal(button.attributes["aria-pressed"],"false");
 assert.deepEqual(game.state(),initial);
});

test("earned coins purchase a booster and save it without losing the live run",()=>{
 const {game,flush,cache,document}=launch();
 let steps=0;
 while(game.state().phase==="play"&&steps++<15){
  flush(100);
  if(game.state().phase!=="play")break;
  assert.ok(game.moveSuggested());
  flush(100);
 }
 assert.equal(game.state().coins,20);
 game.start(1);
 document.getElementById("shop").onclick();
 assert.equal(document.getElementById("shopPanel").classList.contains("hidden"),false);
 document.getElementById("buySort").onclick();
 assert.equal(game.state().coins,0);
 const saved=JSON.parse(cache.get("trafficTwistV2"));
 const run=JSON.parse(cache.get("trafficTwistRunV1"));
 assert.equal(saved.tools.sort,3);
 assert.equal(run.tools.sort,3);
 assert.equal(document.getElementById("buySort").disabled,true,"Cannot purchase without coins");
});

test("arcade road shows person-shaped walkers based on real queue and stage picker toggles",()=>{
 const {game,document}=launch();
 const road=document.getElementById("passengerArc").innerHTML;
 assert.match(road,/class="road-main"/);
 assert.match(road,/class="arc-lane road-markings"/);
 assert.equal((road.match(/class="person-face"/g)||[]).length,48);
 assert.equal((road.match(/class="arc-passenger arc-person"/g)||[]).length,48);
 const toggle=document.getElementById("stagePicker");
 assert.equal(toggle.attributes["aria-expanded"],undefined);
 toggle.onclick();
 assert.equal(toggle.attributes["aria-expanded"],"true");
 assert.equal(document.getElementById("stageNav").classList.contains("is-open"),true);
 toggle.onclick();
 assert.equal(toggle.attributes["aria-expanded"],"false");
 game.start(1);
 assert.equal((document.getElementById("passengerArc").innerHTML.match(/class="person-face"/g)||[]).length,96);
});

test("crowded stages use 7-cell geometry and precomputed safe hint paths",()=>{
 const {game,document}=launch();
 game.start(46);
 assert.equal(game.state().remaining,18);
 assert.equal(document.getElementById("board").children.length,18);
 assert.match(document.getElementById("board").style.backgroundSize,/14\.285/);
 assert.ok(game.moveSuggested(),"Dense stage should have a safe starting dispatch");
});

test("arcade action menu exposes help, shop and reset without crowding the game",()=>{
 const {document}=launch();
 const toggle=document.getElementById("extrasToggle"),drawer=document.getElementById("extrasMenu");
 assert.equal(drawer.classList.contains("hidden"),true);
 toggle.onclick();
 assert.equal(drawer.classList.contains("hidden"),false);
 assert.equal(toggle.attributes["aria-expanded"],"true");
 toggle.onclick();
 assert.equal(drawer.classList.contains("hidden"),true);
 assert.equal(toggle.attributes["aria-expanded"],"false");
});

test("original SVG vehicle roofs orient correctly and retain all four bus directions",()=>{
 const {game,document}=launch();
 const arrangements=[
  ["right","h","transform=\"\""],
  ["left","h","translate(120 64) rotate(180)"],
  ["down","v","translate(64 0) rotate(90)"],
  ["up","v","translate(0 120) rotate(-90)"]
 ];
 for(const [dir,axis,transform] of arrangements){
  const svg=game.drawBus(["z",0,0,axis,dir,"coral"]);
  assert.match(svg,/class="vehicle-art"/);
  assert.ok(svg.includes(transform),"bus face must point "+dir);
  assert.match(svg,/stroke="#fff9ea"/);
  assert.match(svg,/fill="#fb5d65"/);
  assert.match(svg,/stroke-linejoin="round"/);
 }
 game.start(46);
 const children=document.getElementById("board").children;
 assert.equal(children.length,18,"dense game shows all buses");
 assert.ok(children.every(bus=>bus.className.includes("illustrated")));
 assert.ok(children.every(bus=>bus.innerHTML.includes('class="vehicle-art"')));
});

test("battery-safe default starts flat and switches to real 3D without changing progress",()=>{
 const {game,document,cache}=launch();
 const initial=game.state();
 const button=document.getElementById("viewModeToggle");
 const wrap=document.getElementById("boardWrap");
 assert.equal(button.attributes["aria-pressed"],"false");
 assert.equal(wrap.classList.contains("mode-3d"),false);
 assert.equal(document.body.attributes["data-view"],"flat");
 button.onclick();
 assert.equal(cache.get("trafficTwistViewModeV1"),"3d");
 assert.equal(button.attributes["aria-pressed"],"true");
 assert.equal(wrap.classList.contains("mode-3d"),true);
 assert.equal(document.body.attributes["data-view"],"3d");
 button.onclick();
 assert.equal(cache.get("trafficTwistViewModeV1"),"flat");
 assert.equal(wrap.classList.contains("mode-3d"),false);
 assert.deepEqual(game.state(),initial);
});
test("bus models include four physical side faces in both 5x5 and dense 7x7 puzzles",()=>{
 const {game,document}=launch();
 for(const index of [0,46]){
  game.start(index);
  const children=document.getElementById("board").children;
  assert.equal(children.length,index===0?3:18);
  for(const bus of children){
   assert.ok(bus.innerHTML.includes("vehicle-art"));
   for(const side of ["depth-north","depth-south","depth-west","depth-east"])
    assert.ok(bus.innerHTML.includes(side),side+" on stage "+index);
  }
 }
});

test("3D canvas falls back safely and quick buttons preserve 52-stage gameplay",()=>{
 const {game,document,cache}=launch();
 const initial=game.state();
 const camera=document.getElementById("cameraQuick");
 const quick=document.getElementById("viewQuick");
 const label=document.getElementById("sceneTitle");
 assert.equal(camera.disabled,true,"No GPU means do not show a broken camera action");
 assert.match(label.textContent,/2D/);
 assert.equal(quick.attributes["aria-pressed"],"false");
 quick.onclick();
 assert.equal(document.body.attributes["data-view"],"3d");
 assert.equal(cache.get("trafficTwistViewModeV1"),"3d");
 assert.match(label.textContent,/3D خفيف/);
 assert.equal(quick.attributes["aria-pressed"],"true");
 quick.onclick();
 assert.equal(document.body.attributes["data-view"],"flat");
 assert.equal(quick.attributes["aria-pressed"],"false");
 assert.deepEqual(game.state(),initial);
 game.start(46);
 assert.equal(game.state().remaining,18);
 assert.equal(document.getElementById("board").children.length,18);
});

test("accessible colored bus picker works with all 18 buses without altering state",()=>{
 const {game,document}=launch();
 const toggle=document.getElementById("busPickToggle");
 const picker=document.getElementById("busPicker");
 assert.equal(picker.classList.contains("hidden"),true);
 const before=game.state();
 toggle.onclick();
 assert.equal(toggle.attributes["aria-expanded"],"true");
 assert.equal(picker.classList.contains("hidden"),false);
 assert.ok(picker.innerHTML.includes('data-bus-id="a"'));
 assert.deepEqual(game.state(),before);
 toggle.onclick();
 assert.equal(toggle.attributes["aria-expanded"],"false");
 game.start(46);
 assert.equal((picker.innerHTML.match(/data-bus-id="/g)||[]).length,18);
 assert.match(picker.innerHTML,/pick-swatch/);
 assert.match(picker.innerHTML,/مفتوح|محجوب/);
 assert.equal(picker.classList.contains("hidden"),true,"starting stage closes old picker");
});

test("largest 9x9 challenge starts and renders thirty buses without overlap",()=>{
 const {game,document}=launch();
 game.start(60);
 assert.equal(game.state().remaining,30);
 assert.equal(document.getElementById("board").children.length,30);
 assert.match(document.getElementById("levelLabel").textContent,/المستوى 61/);
 assert.match(document.getElementById("boardCount").textContent,/تحدي مزدحم/);
 assert.match(document.getElementById("board").style.backgroundSize,/11\.111/);
 assert.ok(game.moveSuggested(),"Hard challenge needs a legal path forward");
});

test("seven visual bays keep three locked slots until unlocked",()=>{
 const {game,document}=launch();
 const markup=()=>document.getElementById("bays").innerHTML;
 assert.equal((markup().match(/class="bay locked"/g)||[]).length,3);
 assert.equal((markup().match(/class="bay empty(?: awaiting)?\s*"/g)||[]).length,4);
 assert.match(markup(),/class="bay empty awaiting"/,"The next available bay should be visually highlighted");
 game.extraBay();
 assert.equal(game.state().slots,5);
 assert.equal((markup().match(/class="bay locked"/g)||[]).length,2);
 game.start(0);
 assert.equal(game.state().slots,4);
});
test("optional coin bays charge earned currency and survive undo",()=>{
 const {game,document}=launch();
 game.credit(120);
 game.extraBay();
 game.unlockBay();
 document.getElementById("modalAction").onclick();
 assert.equal(game.state().slots,6);
 assert.equal(game.state().coins,85);
 game.unlockBay();
 document.getElementById("modalAction").onclick();
 assert.equal(game.state().slots,7);
 assert.equal(game.state().coins,35);
 game.undo();
 assert.equal(game.state().slots,7,"Paid slots must survive undo");
 assert.equal(game.state().coins,35);
});
test("booster purchases are preserved when undo reverts earlier moves",()=>{
 const {game,document}=launch();
 game.credit(100);
 game.extraBay();
 assert.equal(game.buyTool("sort"),true);
 assert.equal(game.state().coins,80);
 game.undo();
 assert.equal(game.state().coins,80);
 assert.equal(game.buyTool("shuffle"),true);
 assert.equal(game.state().coins,55);
});

test("busy 9x9 stages draw up to 160 animated riders in four U lanes",()=>{
 const {game,document}=launch();
 game.start(60);
 const svg=document.getElementById("passengerArc").innerHTML;
 assert.equal((svg.match(/class="arc-passenger arc-person"/g)||[]).length,160);
 assert.equal((svg.match(/class="walker-bob"/g)||[]).length,160);
 assert.ok(svg.includes("person-shirt"));
});

test("mystery buses hide their real colors only while still blocked",()=>{
 const {game,document}=launch();
 game.start(55);
 const picker=document.getElementById("busPicker").innerHTML;
 assert.match(picker,/\?\?\?/);
 assert.match(document.getElementById("board").innerHTML||document.getElementById("busPicker").innerHTML,/\?\?\?/);
 assert.ok(game.moveSuggested(),"Mystery stage must still have a safe legal solution");
});

test("passenger queue preview shows the next three real route counts",()=>{
 const {game,document}=launch();
 const peek=()=>document.getElementById("queuePeek").innerHTML;
 assert.equal((peek().match(/class="queue-peek-group/g)||[]).length,3);
 assert.match(peek(),/queue-peek-dot/);
 assert.match(peek(),/is-next/);
 game.start(60);
 assert.equal((peek().match(/class="queue-peek-group/g)||[]).length,3);
 assert.match(peek(),/16/);
});

test("mixed capacity buses board groups of exactly 6, 16 and 24 people",()=>{
 const {game,flush}=launch();
 game.start(72);
 const initial=game.state();
 assert.equal(initial.stage,72);
 assert.equal(initial.pending,2);
 assert.deepEqual([...new Set(initial.queueSeats)].sort((a,b)=>a-b),[6,16,24]);
 assert.equal(initial.queueSeats.length,initial.remaining+initial.pending);
 assert.ok(game.moveSuggested());
 flush(1);
 assert.equal(game.state().pending,0,"The tunnel must actually spawn its reserved buses after the first arrival");
 assert.equal(game.state().moves,1);
 assert.ok(game.state().parkedSeats.every(n=>[6,16,24].includes(n)));
});
test("tunnel reserve is restored when undoing the first actual bus dispatch",()=>{
 const {game,flush}=launch();
 game.start(72);
 const before=game.state();
 assert.equal(before.pending,2);
 assert.ok(game.moveSuggested());
 flush(1);
 assert.equal(game.state().pending,0);
 game.undo();
 assert.equal(game.state().pending,2);
 assert.equal(game.state().remaining,before.remaining);
 assert.equal(game.state().moves,0);
});
test("emergency clock counts down, fails at zero and resets on restart",()=>{
 const {game,document}=launch();
 game.start(76);
 assert.equal(game.state().time,210000);
 assert.match(document.getElementById("timerBadge").textContent,/3:30/);
 game.advanceTimer(180000);
 assert.equal(game.state().time,30000);
 assert.equal(document.getElementById("timerBadge").classList.contains("urgent"),true);
 game.advanceTimer(31000);
 assert.equal(game.state().phase,"lost");
 assert.match(document.getElementById("modalTitle").textContent,/انتهى الوقت/);
 game.start(76);
 assert.equal(game.state().time,210000);
 assert.equal(game.state().phase,"play");
});
test("legacy levels retain original 16-seat boarding and no emergency clocks",()=>{
 const {game,flush,document}=launch();
 game.start(0);
 assert.deepEqual([...game.state().queueSeats],[16,16,16]);
 assert.equal(game.state().pending,0);
 assert.equal(game.state().time,0);
 assert.equal(document.getElementById("timerBadge").classList.contains("hidden"),true);
 assert.ok(game.moveSuggested());
 flush(1);
 assert.deepEqual([...game.state().parkedSeats],[16]);
});

test("a real shuffle survives reload without losing the edited bus routes",()=>{
 const {game,document,cache}=launch();
 let chosen=-1,original=null,changed=null;
 for(let index=2;index<72;index++){
  game.start(index);
  const before=JSON.parse(cache.get("trafficTwistRunV1"));
  document.getElementById("shuffleTool").onclick();
  const after=JSON.parse(cache.get("trafficTwistRunV1"));
  if(JSON.stringify(before.remaining)!==JSON.stringify(after.remaining)){
   chosen=index;original=before;changed=after;break;
  }
 }
 assert.ok(chosen>=2,"At least one of the existing 70 stages must allow a shuffle");
 assert.equal(changed.tools.shuffle,original.tools.shuffle-1);
 const meta=JSON.parse(cache.get("trafficTwistV2"));
 meta.unlocked=chosen;
 cache.set("trafficTwistV2",JSON.stringify(meta));
 const restored=launch(new Map(cache));
 assert.equal(restored.game.state().stage,chosen);
 assert.equal(restored.game.state().moves,changed.moves);
 assert.deepEqual(JSON.parse(restored.cache.get("trafficTwistRunV1")).remaining,changed.remaining);
 assert.equal(JSON.parse(restored.cache.get("trafficTwistRunV1")).tools.shuffle,changed.tools.shuffle);
 assert.match(restored.document.getElementById("message").textContent,/استُعيدت محاولتك/);
});

test("mixed-fleet shuffles preserve actual passenger demand and seating",()=>{
 const {game,document,cache}=launch();
 for(let index=72;index<80;index++){
  game.start(index);
  const before=JSON.parse(cache.get("trafficTwistRunV1"));
  document.getElementById("shuffleTool").onclick();
  const after=JSON.parse(cache.get("trafficTwistRunV1"));
  const oldById=new Map(before.remaining.map(b=>[b[0],b]));
  for(const bus of after.remaining)assert.equal(bus[6],oldById.get(bus[0])[6]);
  const need=new Map();
  for(const bus of [...after.remaining,...after.tunnelPending])need.set(bus[5],(need.get(bus[5])||0)+bus[6]);
  for(const bus of after.parked)need.set(bus.route,(need.get(bus.route)||0)+bus.need);
  for(const group of after.waiting)need.set(group.route,(need.get(group.route)||0)-group.count);
  assert.ok([...need.values()].every(n=>n===0),"Color demand must still match seats on stage "+(index+1));
 }
});

test("arcade/classic visual toggle persists independently and does not reset the active game",()=>{
 const {game,document,cache}=launch();
 const before=game.state(),toggle=document.getElementById("layoutToggle");
 assert.equal(document.body.attributes["data-layout"],"arcade");
 assert.equal(toggle.attributes["aria-pressed"],"true");
 toggle.onclick();
 assert.equal(document.body.attributes["data-layout"],"classic");
 assert.equal(cache.get("trafficTwistArcadeLayoutV1"),"classic");
 assert.equal(toggle.attributes["aria-pressed"],"false");
 assert.deepEqual(game.state(),before);
 toggle.onclick();
 assert.equal(document.body.attributes["data-layout"],"arcade");
 assert.equal(cache.get("trafficTwistArcadeLayoutV1"),"arcade");
 assert.deepEqual(game.state(),before);
});
test("arcade/classic visual layout preference survives a real reload",()=>{
 const old=launch();
 old.document.getElementById("layoutToggle").onclick();
 const restored=launch(new Map(old.cache));
 assert.equal(restored.document.body.attributes["data-layout"],"classic");
 assert.equal(restored.document.getElementById("layoutToggle").attributes["aria-pressed"],"false");
 assert.equal(restored.game.state().stage,old.game.state().stage);
});

/* Gameplay invariants: live logic, not snapshots or UI-only regex checks. */
test("no ordinary bus moves or bumps when all four parking spaces are full",()=>{
 const {game,document}=launch();
 const blocked=[["a",2,0,"h","right","coral"],["b",2,2,"h","left","sky"]];
 game.seed({stage:0,remaining:blocked,waiting:[{route:"coral",count:16}],
  parked:Array.from({length:4},(_,slot)=>({route:"sky",need:16,capacity:16,vip:false,slot}))});
 const before=game.inspect();
 assert.equal(game.attempt("a"),true);
 assert.equal(game.state().moves,0);
 assert.equal(game.state().history,0);
 assert.equal(game.state().remaining,2);
 assert.deepEqual(JSON.stringify(game.inspect().remaining),JSON.stringify(before.remaining));
 assert.match(document.getElementById("message").textContent,/المواقف ممتلئة/);
 assert.equal(document.getElementById("board").children[0].classList.contains("blocked"),false);
});
test("shuffle never spends a booster when the only open bus has the same color",()=>{
 const {game,document}=launch();
 game.seed({stage:2,remaining:[
  ["a",2,0,"h","right","coral"],["b",2,2,"h","left","coral"],
  ["c",0,0,"h","right","coral"]
 ],waiting:[{route:"coral",count:16}],tools:{shuffle:2}});
 const first=JSON.stringify(game.inspect().remaining);
 assert.equal(game.safeSwap(),null);
 game.shuffle();
 assert.equal(game.inspect().tools.shuffle,2);
 assert.equal(game.state().history,0);
 assert.equal(JSON.stringify(game.inspect().remaining),first);
 assert.match(document.getElementById("message").textContent,/لا يوجد تبديل مفيد/);
});
test("shuffle refuses unequal seats and accepts real same-seat different-color swaps",()=>{
 const {game}=launch();
 const base=[["a",2,0,"h","right","coral",6],["b",2,2,"h","left","coral",16]];
 game.seed({stage:73,remaining:[...base,["c",0,0,"h","right","sky",24]],
   waiting:[{route:"coral",count:6}],tools:{shuffle:2}});
 assert.equal(game.safeSwap(),null);
 game.shuffle();
 assert.equal(game.inspect().tools.shuffle,2);
 game.seed({stage:73,remaining:[...base,["c",0,0,"h","right","sky",6]],
   waiting:[{route:"coral",count:6}],tools:{shuffle:2}});
 assert.equal(JSON.stringify(game.safeSwap()),JSON.stringify(["a","c"]));
 game.shuffle();
 assert.equal(game.inspect().tools.shuffle,1);
 assert.equal(game.state().history,1);
 assert.equal(game.inspect().remaining.find(b=>b[0]==="a")[5],"sky");
 assert.equal(game.inspect().remaining.find(b=>b[0]==="c")[5],"coral");
});
test("a jam remains recoverable if earned coins can buy a usable VIP tool",()=>{
 const {game,flush,document}=launch();
 const trapped=[["a",2,0,"h","right","coral"],["b",2,2,"h","left","sky"]];
 game.seed({stage:3,remaining:trapped,waiting:[{route:"coral",count:16}],
  tools:{sort:0,shuffle:0,vip:0},coins:30});
 game.check();
 flush(6);
 assert.equal(game.state().phase,"play");
 assert.match(document.getElementById("message").textContent,/المتجر/);
 game.credit(0);
 game.check();
 flush(1);
 assert.equal(game.state().phase,"lost","A truly unrecoverable blocked board eventually loses");
});

test("sort booster is preserved while first color can already board",()=>{
 const {game,document}=launch();
 game.seed({stage:2,remaining:[["c",4,3,"h","right","amber"]],
  waiting:[{route:"coral",count:16},{route:"sky",count:16}],
  parked:[{route:"coral",need:16,capacity:16,vip:false,slot:0},
          {route:"sky",need:16,capacity:16,vip:false,slot:1}],
  tools:{sort:1}});
 assert.equal(game.usefulSort(),-1);
 const before=JSON.stringify(game.inspect().waiting);
 game.sort();
 assert.equal(game.inspect().tools.sort,1);
 assert.equal(game.state().history,0);
 assert.equal(JSON.stringify(game.inspect().waiting),before);
 assert.match(document.getElementById("message").textContent,/لم تُستهلك الأداة/);
});
test("sorting a third matching group actually opens boarding and records one undoable decision",()=>{
 const {game}=launch();
 game.seed({stage:2,remaining:[["c",4,3,"h","right","amber"]],
  waiting:[{route:"coral",count:16},{route:"sky",count:16},{route:"amber",count:16}],
  parked:[{route:"amber",need:16,capacity:16,vip:false,slot:0}],
  tools:{sort:1}});
 assert.equal(game.usefulSort(),2);
 game.sort();
 assert.equal(game.inspect().tools.sort,0);
 assert.equal(game.state().history,1);
 assert.equal(game.inspect().waiting[0].route,"amber");
 game.undo();
 assert.equal(game.inspect().tools.sort,1);
 assert.equal(game.inspect().waiting[0].route,"coral");
});
test("front-of-queue groups board in FIFO order, even when second color has a bus",()=>{
 const {game,flush}=launch();
 game.seed({stage:2,remaining:[["a",0,0,"h","right","sky"]],
  waiting:[{route:"coral",count:6},{route:"coral",count:16}],
  parked:[{route:"coral",need:16,capacity:16,vip:false,slot:0},
          {route:"coral",need:6,capacity:6,vip:false,slot:1}]});
 game.boardNext();flush(1);
 assert.deepEqual([...game.inspect().waiting.map(g=>g.count)],[2,16],"The second same-color group must wait for the first");
 // Different colors must NOT bypass the earlier group in the U-shaped queue.
 game.seed({stage:2,remaining:[["a",0,0,"h","right","amber"]],
  waiting:[{route:"coral",count:16},{route:"sky",count:16}],
  parked:[{route:"coral",need:16,capacity:16,vip:false,slot:0},
          {route:"sky",need:16,capacity:16,vip:false,slot:1}]});
 game.boardNext();flush(1);
 assert.deepEqual([...game.inspect().waiting.map(g=>g.count)],[12,16]);
});
test("a genuinely stuck board stays playable while Undo can reverse the last decision",()=>{
 const {game,flush,document}=launch();
 game.seed({stage:2,remaining:[["a",2,0,"h","right","coral"],["b",2,2,"h","left","sky"]],
  waiting:[{route:"coral",count:16}],tools:{sort:0,shuffle:0,vip:0},coins:0});
 game.remember();
 game.check();
 flush(8);
 assert.equal(game.state().phase,"play");
 assert.equal(game.state().history,1);
 assert.match(document.getElementById("message").textContent,/التراجع/);
 game.undo();
 assert.equal(game.state().history,0);
 game.check();
 flush(1);
 assert.equal(game.state().phase,"lost","An unrecoverable first decision may still end after the normal jam timer");
});

test("a parked bus for the second color must wait until the front riders have boarded",()=>{
 const {game,flush,document}=launch();
 game.seed({stage:2,remaining:[["c",0,0,"h","right","amber"]],
  waiting:[{route:"coral",count:8},{route:"sky",count:16}],
  parked:[{route:"sky",need:16,capacity:16,vip:false,slot:0}],tools:{sort:1}});
 assert.equal(game.frontReady(),null);
 assert.equal(game.usefulSort(),1,"Bringing the second group forward now has a real effect");
 game.boardNext();flush(2);
 assert.deepEqual(game.inspect().waiting.map(g=>g.count),[8,16],"No passenger jumps ahead of coral");
 game.sort();
 assert.equal(game.inspect().tools.sort,0);
 assert.equal(game.state().history,1);
 assert.equal(game.frontReady(),"sky");
 flush(1);
 assert.deepEqual(game.inspect().waiting.map(g=>g.count),[12,8],"Only sorted front group boards");
 assert.match(document.getElementById("boardingGate").textContent,/12/);
});
test("a stale jam countdown cannot force a loss after buying becomes possible",()=>{
 const {game,flush}=launch();
 game.seed({stage:3,remaining:[["a",2,0,"h","right","coral"],["b",2,2,"h","left","sky"]],
  waiting:[{route:"coral",count:16}],tools:{sort:0,shuffle:0,vip:0},coins:0});
 game.check(); // Arms a possible loss countdown.
 game.credit(30); // The player now has enough earned coins for VIP.
 flush(1);
 assert.equal(game.state().phase,"play","Re-evaluate rescue after the timer was armed");
});
test("the first 80 levels still load with live first-color queue and unchanged counts",()=>{
 const {game,document}=launch();
 for(let i=0;i<80;i++){
  game.start(i);
  assert.equal(game.state().stage,i);
  assert.match(document.getElementById("boardingGate").textContent,/الدور:/);
  assert.equal(game.state().parked,0);
  assert.equal(game.state().moves,0);
 }
});
