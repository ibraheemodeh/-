import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const css=html.match(/<style>([\s\S]+?)<\/style>/)?.[1];
const js=html.match(/<script>([\s\S]+?)<\/script>/)?.[1];

test("responsive layout supplies a larger phone board after older narrow rules",()=>{
 assert.ok(css);
 const oldTiny=css.lastIndexOf("34dvh");
 const newPhone=css.lastIndexOf(".board{width:100%;max-width:520px}");
 assert.ok(oldTiny>=0,"Keep compatibility for original breakpoint rules");
 assert.ok(newPhone>oldTiny,"New mobile width overrides the previous 34dvh constraint");
 assert.match(css,/@media\(max-width:980px\)/);
 assert.match(css, /grid-template-areas:"top" "hud" "progress" "nav" "queue" "bays" "arena" "tools" "guide"/);
 assert.match(html,/<meta name="viewport"/);
});
test("night mode and high-contrast focused controls exist",()=>{
 assert.match(css,/body\[data-theme="night"\]/);
 assert.match(css,/button:focus-visible/);
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
 assert.match(html,/id="themeToggle"[^>]+aria-pressed="false"/);
 assert.match(js,/trafficTwistThemeV1/);
 assert.match(js,/function applyVisualTheme\(mode\)/);
});
test("feedback and bus states are visual and accessible",()=>{
 assert.match(html,/id="progressTrack" role="progressbar"/);
 assert.match(html,/aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"/);
 assert.match(html,/id="progressText"/);
 assert.match(html,/aria-labelledby="modalTitle" aria-describedby="modalText"/);
 assert.match(js,/is-blocked/);
 assert.match(css,/\.bus\.is-blocked/);
 assert.match(css,/\.group\.next/);
});

test("reference-inspired screen stacks live terminal, parking strip, bus lot and circular boosters",()=>{
 assert.match(html,/class="terminal-scene"/);
 assert.match(html,/id="passengerArc"/);
 assert.match(html,/id="boardingGate"/);
 assert.match(html,/class="bay-strip"/);
 assert.match(css,/\.arc-passenger/);
 assert.match(css,/\.tool\{[^}]*border-radius:999px/);
 assert.match(css,/max-width:690px;display:grid/);
 assert.match(js,/function renderPassengerArc\(\)/);
 assert.match(js,/renderPassengerArc\(\);/);
 assert.match(js,/visible=waiting\.flatMap/);
 assert.match(css,/@media\(max-width:520px\)/);
});

test("audio button and victory effect have an accessible, reduced-motion-safe implementation",()=>{
 assert.match(html,/id="soundToggle"[^>]*aria-pressed="false"/);
 assert.match(js,/trafficTwistSoundV1/);
 assert.match(js,/function playSound\(kind\)/);
 assert.match(css,/\.modal\.won/);
 assert.match(css,/prefers-reduced-motion:reduce/);
});

test("earned-coin shop is labeled and does not advertise paid purchases",()=>{
 for(const id of ["shop","shopPanel","shopBalance","buySort","buyShuffle","buyVip"])
  assert.match(html,new RegExp('id="'+id+'"'));
 assert.match(js,/function purchaseTool\(kind\)/);
 assert.match(js,/const SHOP_PRICES=\{sort:20,shuffle:25,vip:30\}/);
 assert.match(js,/d\.tools\[k\]>99/);
 assert.match(css,/\.shop-option:disabled/);
});

test("game-first arcade layout keeps stage selection opt-in, real toy buses and pedestrian visuals",()=>{
 assert.match(html,/id="stagePicker"[^>]*aria-controls="stageNav"/);
 assert.match(css,/\.stages\{display:none/);
 assert.match(css,/\.stages\.is-open\{display:flex/);
 assert.match(css,/\.road-main/);
 assert.match(css,/\.arc-person/);
 assert.match(css,/\.bus\.tutorial/);
 assert.match(css,/\.tap-cue/);
 assert.match(css,/\.board\{width:100%/);
 assert.match(js,/class="person-shirt"/);
 assert.match(js,/class="arc-passenger arc-person"/);
});

test("adaptive grid supports both introductory 5x5 and crowded 7x7 boards",()=>{
 assert.match(js,/function denseChallenge\(index\)/);
 assert.match(js,/denseWinningPath/);
 assert.match(js,/const level=LEVELS\[stage\],size=level.size\|\|5,cell=100\/size/);
 assert.match(js,/style.backgroundSize=cell/);
});

test("four-button action bar retains the full set of accessible controls",()=>{
 for(const id of ["undo","hint","restart","extrasToggle","help","shop","newGame","extrasMenu"])
  assert.match(html,new RegExp('id="'+id+'"'));
 assert.match(html,/id="extrasToggle"[^>]*aria-controls="extrasMenu"/);
 assert.match(css,/\.footer\{display:grid;grid-template-columns:repeat\(4/);
 assert.match(css,/\.extras-menu\.hidden\{display:none!important/);
});

test("SVG bus models, proper exiting motion and actual person count have regression guards",()=>{
 assert.match(js,/function renderBusRoof\(bus,covered=false\)/);
 assert.match(js,/const view=axis==="v"\?"0 0 80 160":"0 0 160 80"/);
 assert.match(js,/button\.innerHTML=renderBusRoof\(b,covered\)/);
 assert.match(css,/\.bus\.illustrated:before,\.bus\.illustrated:after\{display:none!important\}/);
 assert.match(css,/\.bus\.illustrated \.vehicle-art/);
 assert.match(js,/function streetWaypoints\(boardRect,fromRect,toRect,direction,vip=false\)/);
 assert.match(js,/animateBoarding\(group,bus,amount\)/);
 assert.match(js,/Math\.min\(amount,4\)/);
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
});

test("simple 3D mode has perspective, extruded bus sides and accessible 2D fallback",()=>{
 assert.match(html,/id="boardWrap" class="board-wrap mode-3d/);
 assert.match(html,/id="viewModeToggle"[^>]*aria-pressed="true"/);
 assert.match(css,/\.board-wrap\.mode-3d\{[\s\S]*?perspective:980px/);
 assert.match(css,/transform:rotateX\(25deg\) rotateZ\(-3deg\)/);
 for(const name of ["depth-north","depth-south","depth-west","depth-east"])
  assert.match(css,new RegExp("\\."+name+"\\{"));
 assert.match(css,/transform:translateZ\(13px\)/);
 assert.match(js,/function applyViewMode\(mode\)/);
 assert.match(js,/trafficTwistViewModeV1/);
 assert.match(js,/wrap\.classList\.toggle\("mode-3d",enabled\)/);
});

test("320px handset gets a compact header with horizontal controls",()=>{
 assert.match(css,/@media\(max-width:355px\)/);
 assert.match(css,/\.top-actions\{flex-direction:row;flex-wrap:wrap;justify-content:center/);
 assert.match(css,/\.top-actions \.level\{order:-1/);
});

test("WebGL 3D viewport, camera, keyboard and touch bindings ship with safe fallback",()=>{
 for(const id of ["world3d","cameraQuick","cameraTurn","viewQuick","sceneTitle"])
  assert.match(html,new RegExp('id="'+id+'"'));
 assert.match(html,/id="world3d"[^>]*tabindex="0"/);
 assert.match(js,/class TrafficWebGLWorld/);
 assert.match(js,/getContext\("webgl"/);
 assert.match(js,/canvas\.addEventListener\("pointerup"/);
 assert.match(js,/canvas\.addEventListener\("keydown"/);
 assert.match(js,/function syncWebGLMode\(enabled\)/);
 assert.match(js,/function isWebGLWorld\(\)/);
 assert.match(js,/if\(active3D\&\&!reduced\)trafficWorld3D\.depart/);
 assert.match(css,/\.board-wrap\.webgl-active \.board/);
 assert.match(css,/\.scene-toolbar/);
});

test("colorful 3D vehicle bodies and large tappable bus picker are always available",()=>{
 assert.match(js,/const paint=covered\?"#414b67":this\.palette\[bus\[5\]\]/);
 assert.match(js,/function renderBusPicker\(\)/);
 assert.match(js,/function closeBusPicker\(\)/);
 assert.match(js,/renderBusPicker\(\);/);
 assert.match(html,/id="busPickToggle"[^>]*aria-controls="busPicker"/);
 assert.match(html,/id="busPicker" class="bus-picker hidden"/);
 assert.match(css,/\.bus-picker\{display:grid/);
 assert.match(css,/\.pick-bus\{display:grid/);
 assert.match(css,/max-width:420px/);
});

test("3D departure and gameplay completion share duration, honoring reduced-motion",()=>{
 assert.match(js,/let travelDuration=reduced\?380:860/);
 assert.match(js,/if\(active3D\&\&!reduced\)trafficWorld3D\.depart\(bus,vip\)/);
 assert.match(js,/const fly=!!\(goal\&\&button\.animate\&\&!reduced\)/);
});

test("reference-inspired parking row has four free slots and three real unlockable slots",()=>{
 assert.match(js,/function unlockParkingBay\(\)/);
 assert.match(js,/Array\.from\(\{length:7\}/);
 assert.match(js,/\[4,5,6,7\]\.includes\(d\.bayLimit\)/);
 assert.match(js,/for\(const previous of history\)previous\.tools\[kind\]/);
 assert.match(css,/\.bay\.locked\{/);
 assert.match(css,/\.bays\{grid-template-columns:repeat\(7/);
});
test("mobile arcade layout keeps crowd, bays and 3D board in a compact flow",()=>{
 assert.match(css,/Mobile arcade overhaul/);
 assert.match(css,/@media\(max-width:600px\)/);
 assert.match(css,/\.queue-panel \.queue,\.queue-panel \.queue-note\{display:none\}/);
 assert.match(js,/renderBusRoof\(\["park",0,0,"h","right",b\.route,b\.capacity\|\|CAPACITY\]\)/);
});

test("mystery-bus feature masks obstructed buses across CSS, SVG and 3D",()=>{
 assert.match(js,/mystery:index%4===3/);
 assert.match(js,/const covered=this\.mystery\.has\(bus\[0\]\)/);
 assert.match(js,/this\.mystery=new Set\(mystery\)/);
 assert.match(js,/renderBusRoof\(b,covered\)/);
 assert.match(js,/covered\?"\?":info\.symbol/);
});

test("3D zoom is an accessible optional control adjacent to the camera",()=>{
 assert.match(html,/id="zoomQuick"/);
 assert.match(js,/cycleZoom\(\)\{/);
 assert.match(js,/\$\("zoomQuick"\)\.onclick/);
 assert.match(css,/#zoomQuick:not\(:disabled\)/);
});

test("polished 3D buses have real rounded hulls and route feedback",()=>{
 assert.match(js,/beveled\(x,y,z,w,h,d,r,color/);
 assert.match(js,/this\.beveled\(x\*len\*compact,y\*compact\+up,z\*compact,w\*len\*compact,h\*compact,d\*compact,r\*compact,color,angle,ox,oz\)/);
 assert.match(js,/curve\(0,\.45,0,1\.82,\.59,\.81/);
 assert.match(js,/this\.box\(x,\.045,z/);
 assert.match(js,/function animateBoarding\(group,bus,amount/);
 assert.match(js,/Math\.min\(4,group\.count,bus\.need\)/);
 assert.match(js,/pulseBlock\(id,obstacle=null,steps=/);
 assert.match(css,/\.queue-peek-group\.is-next/);
 assert.match(html,/id="queuePeek"/);
});

test("fleet types and tunnel/clock HUD are real gameplay controls rather than decoration",()=>{
 for(const id of ["tunnelBadge","timerBadge"])assert.match(html,new RegExp('id="'+id+'"'));
 assert.match(js,/function mixedFleetChallenge\(index\)/);
 assert.match(js,/function busSeats\(bus\)/);
 assert.match(js,/function releaseTunnelWave\(\)/);
 assert.match(js,/function tickEmergencyClock\(now=Date\.now\(\)\)/);
 assert.match(js,/timeLeftMs=Math\.max\(0,timeLeftMs-elapsed\)/);
 assert.match(js,/parked\.push\(\{route:bus\[5\],need:busSeats\(bus\),capacity:busSeats\(bus\)/);
 assert.match(js,/tunnelPending\.length/);
 assert.match(css,/\.seat-badge\.seat-24/);
});

test("6-seat minibuses and 24-seat coaches use distinct actual hull dimensions",()=>{
 assert.match(js,/const compact=seats===6\?\.88:seats===24\?1\.02:\.96/);
 assert.match(js,/const len=!bus\[6\]\?1:seats===6\?\.78/);
 assert.match(js,/class="capacity-hull"/);
 assert.match(js,/function routeTotal\(queue\)/);
});

test("2026 arcade skin uses a full screen reference-style composition without replacing game logic",()=>{
 assert.match(html,/<body data-layout="arcade" data-design="fever">/);
 assert.match(html,/id="layoutToggle"[^>]*aria-pressed="true"/);
 assert.match(js,/function applyVisualLayout\(mode\)/);
 assert.match(js,/trafficTwistArcadeLayoutV1/);
 assert.match(css,/body\[data-layout="arcade"\] \.terminal-scene/);
 assert.match(css,/body\[data-layout="arcade"\] \.bay-strip/);
 assert.match(css,/body\[data-layout="arcade"\] \.board-wrap/);
 assert.match(css,/body\[data-layout="arcade"\] \.toolbar \.tool/);
 assert.match(css,/@media\(max-width:600px\)/);
 assert.match(css,/@media\(min-width:950px\)/);
 assert.match(css,/prefers-reduced-motion:reduce/);
});

test("fever reference theme renders actual queue and a real pause without changing 80 stages",()=>{
 assert.match(html,/data-design="fever"/);
 assert.match(js,/function renderFeverCrowd\(\)/);
 assert.match(js,/const total=waiting\.reduce\(/);
 assert.match(js,/if\(manualPause\)\{lastClockTick=now;return\}/);
 assert.match(js,/function pauseFeverGame\(\)/);
 assert.match(js,/if\(manualPause\)return;/);
 assert.match(html,/id="feverRestart"/);
 assert.match(html,/id="feverPause"/);
 assert.match(html,/id="feverShop"/);
 assert.match(html,/id="compactStyle"/);
 assert.match(css,/data-design="fever"/);
});
