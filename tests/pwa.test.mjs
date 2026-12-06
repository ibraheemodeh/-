import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {execFileSync} from "node:child_process";
import {mkdtempSync,readFileSync as readFile,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import vm from "node:vm";

const root=new URL("../",import.meta.url);
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const manifest=JSON.parse(readFileSync(new URL("../manifest.webmanifest",import.meta.url),"utf8"));
const service=readFileSync(new URL("../sw.js",import.meta.url),"utf8");

test("standalone mobile manifest has local subpath-safe start and 192/512 icons",()=>{
 assert.equal(manifest.display,"standalone");
 assert.equal(manifest.start_url,"./");
 assert.equal(manifest.scope,"./");
 assert.deepEqual(manifest.icons.map(icon=>icon.sizes),["192x192","512x512"]);
 assert.ok(manifest.icons.every(icon=>icon.type==="image/png"&&icon.src.startsWith("./icons/")));
 assert.match(html,/<link rel="manifest" href="\.\/manifest\.webmanifest">/);
 assert.match(html,/navigator\.serviceWorker\.register\("\.\/sw\.js"/);
});

test("offline worker parses and caches only this game's own-origin GET requests",()=>{
 assert.doesNotThrow(()=>new vm.Script(service));
 assert.match(service,/cache\.addAll\(GAME_FILES\)/);
 assert.match(service,/event\.request\.method!=="GET"/);
 assert.match(service,/self\.location\.origin/);
 assert.match(service,/\.catch\(\(\)=>caches\.match\("\.\/index\.html"\)\)/);
});

test("GitHub Pages uploads the complete generated installation bundle",()=>{
 const workflow=readFileSync(new URL("../.github/workflows/traffic-twist-pages.yml",import.meta.url),"utf8");
 assert.match(workflow,/cp index\.html manifest\.webmanifest sw\.js _site\//);
 assert.match(workflow,/python3 tools\/generate_icons\.py _site/);
});

test("generated icons are valid PNG with correct dimensions using only stdlib",()=>{
 const folder=mkdtempSync(join(tmpdir(),"traffic-twist-icons-"));
 try{
  const python=process.platform==="win32"?"py":"python3";
  const argumentsList=process.platform==="win32"?["-3","tools/generate_icons.py",folder]:["tools/generate_icons.py",folder];
  execFileSync(python,argumentsList,{cwd:root,stdio:"pipe"});
  for(const size of [192,512]){
   const bytes=readFile(join(folder,"icons",`traffic-twist-${size}.png`));
   assert.equal(bytes.subarray(0,8).toString("hex"),"89504e470d0a1a0a");
   assert.equal(bytes.readUInt32BE(16),size);
   assert.equal(bytes.readUInt32BE(20),size);
  }
 }finally{rmSync(folder,{recursive:true,force:true})}
});
