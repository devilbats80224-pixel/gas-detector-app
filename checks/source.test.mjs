import { test } from 'node:test';
import assert from 'node:assert/strict';
import {verifyContextSource} from './context-source.mjs';
import { verifyGuideSource } from './guide-source.mjs';
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
const root = new URL('../site/', import.meta.url);
const read = name => readFileSync(new URL(name,root),'utf8');
const extract = text => [...text.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]).join('\n');
const sources=['index.single.html'].map(read);
for(const [i,html] of sources.entries()) test('self-contained script parses '+i,()=>{
 assert.ok(html.includes('<!DOCTYPE html>')||html.toLowerCase().includes('<!doctype html>'));
 assert.doesNotMatch(html,/<script\b[^>]*\bsrc=/i);
 assert.doesNotThrow(()=>new vm.Script(extract(html)));
 assert.ok(read('sop/index.html').includes('網頁操作說明'));
});
test('exact approved original public catalogue and explicit restore; no cross-app cleanup',()=>{
 for(const html of sources){
  const start=html.indexOf('const PRESET = ')+'const PRESET = '.length;
  const end=html.indexOf('\n};',start)+2;
  const raw=html.slice(start,end),preset=JSON.parse(raw);
  assert.equal(createHash('sha256').update(raw).digest('hex'),'e0cff43160c80a21a0da1b6fa7be244e15736ab448fccdded0f6465cdc6c0ff0');
  assert.equal(Object.keys(preset.gases).length,35);
  assert.equal(Object.keys(preset.paper2gas).length,9);
  assert.equal(preset.detectors.length,6);
  assert.equal(Object.values(preset.gases).filter(r=>r.note).length,26);
  const images=Object.values(preset.detectorImages).flat();
  assert.equal(images.length,6);
  assert.doesNotMatch(html,/getRegistrations\(|\.unregister\(|caches\.delete\(/);
  assert.doesNotMatch(html,/id="btnPreset" disabled/);
  assert.match(html,/getElementById\('btnPreset'\)\.addEventListener/);
  assert.match(html,/if\(!confirm\('還原內建預設/);
  assert.ok(html.includes('不會在開啟時自動覆蓋'));
 }
});
test('root local redirect keeps a single full catalogue artifact',()=>{assert.match(read('index.html'),/url=\.\/index\.single\.html/);assert.doesNotMatch(read('index.html'),/const PRESET/);});
test('actual startup code: blank default never persists; original legacy read and hydration retained', async()=>{
 const html=sources[0];
 const take=(name,end)=>html.slice(html.indexOf(name),html.indexOf(end,html.indexOf(name)));
 const load=take('function loadDB(){','function loadImageElementFromFile(');
 const boot=take('async function bootstrapPersistentStorage(){','function unwrapStoredDB(');
 // Capture only the exact function, excluding following unrelated declarations if any.
 const exactBoot=boot.slice(0,boot.indexOf('\n}')+2);
 const legacy={gases:{DEMO:{detectors:['D-TEST'],papers:['T-TEST'],note:'synthetic'}}};
 let stored={},writes=0,hydrated=null,redraw=0;
 const ctx={LS_KEY:'gas_lookup_db_portable_v1',LEGACY_LS_KEYS:['old'],PRESET:{gases:{DEFAULT:{note:'synthetic'}}},
 localStorage:{getItem:k=>stored[k]?JSON.stringify(stored[k]):null},
 normalizeDB:v=>v,unwrapStoredDB:v=>v,console,JSON,DB:null,
 saveLiteSnapshotToLocalStorage:()=>writes++,saveDB:async()=>writes++,
 loadDBFromIndexedDB:async()=>hydrated,refreshDatalists:()=>redraw++,renderTable:()=>redraw++,runSearch:()=>redraw++};
 vm.createContext(ctx);vm.runInContext(load+'\n'+exactBoot,ctx);
 assert.equal(JSON.stringify(ctx.loadDB()),'{"gases":{"DEFAULT":{"note":"synthetic"}}}');
 await ctx.bootstrapPersistentStorage();assert.equal(writes,0);
 stored.old=legacy;assert.equal(JSON.stringify(ctx.loadDB()),JSON.stringify(legacy));assert.equal(writes,0);
 hydrated=legacy;await ctx.bootstrapPersistentStorage();
 assert.equal(JSON.stringify(ctx.DB),JSON.stringify(legacy));assert.equal(redraw,3);assert.equal(writes,0);
});

test('exact paired primary capture provenance, original workflow controls and all current assets',()=>{
 const expected={"desktop":["輸入 1 輸入處","查詢","查詢結果：氣體、偵測器、CLPX 紙帶與備註","可量測其他氣體","紙帶編號輸入處","反查","反查結果：紙帶與關聯氣體","展開資料總覽","編輯資料總覽","欄位管理","照片管理","匯出完整設定(JSON)","匯入並覆蓋","還原預設"],"mobile":["輸入 1","查詢","查詢結果：氣體、偵測器、CLPX 紙帶與備註","可量測其他氣體","紙帶編號","反查","反查結果：紙帶與關聯氣體","展開資料總覽","編輯資料總覽","欄位管理","照片管理","匯出完整設定(JSON)","匯入並覆蓋","還原預設"]};
 const pins={desktop:'661e6e8637a735390f0539719e656e4860144c507e814e6e8af755bf55717223',mobile:'b78b8d06816556506fe0f1e7061fefb0cd1969078ffea8ffc64c3724a9cec569'};
 const allFiles=[];
 for(const d of ['desktop','mobile']){
  const bytes=readFileSync(new URL('sop/assets/context-'+d+'.json',root));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),pins[d],'exact independently reviewed capture manifest');
  const m=JSON.parse(bytes);assert.equal(m.publicPresetOnly,true);assert.equal(m.presetSHA,'e0cff43160c80a21a0da1b6fa7be244e15736ab448fccdded0f6465cdc6c0ff0');
  const main=m.records.filter(e=>e.state.startsWith('main-'));
  const result=main.filter(e=>e.state==='main-result');assert.equal(result.length,1);assert.equal(result[0].marks.length,1);assert.equal(result[0].marks[0].passive,true);
  if(d==='mobile')for(const state of ['main-result','main-management']){
   const group=main.filter(e=>e.state===state);assert.equal(group.length,1,'all related controls in one actual mobile context '+state);
   for(const v of group[0].marks){const [l,t,r,b]=v.clipRect,[x,y,w,h]=v.sourceRect;assert.ok(x>=l-.01&&y>=t-.01&&x+w<=r+.01&&y+h<=b+.01);}
  }
  assert.deepEqual(main.flatMap(e=>e.marks.map(v=>v.control)).sort(),expected[d].sort(),'every original primary control in actual '+d+' capture');
  for(const e of m.records){
   assert.ok(e.width===(d==='desktop'?1100:390)&&e.height===(d==='desktop'?900:664));
   allFiles.push(e.filename);
  }
 }
 assert.equal(new Set(allFiles).size,allFiles.length,'unique genuine screenshot source per state');
 assert.deepEqual(readdirSync(new URL('sop/assets/',root)).filter(n=>n.endsWith('.png')).sort(),allFiles.sort(),'no obsolete duplicate SOP screenshot assets retained');
});

test('original reverse index follows exact current source owners, not one stale serialized alias',()=>{
 const html=sources[0],a=html.indexOf('const PRESET = ')+'const PRESET = '.length,z=html.indexOf('\n};',a)+2;
 const original=JSON.parse(html.slice(a,z)),db=structuredClone(original);
 const start=html.indexOf('function rebuildDerivedFromGasesRaw(db){'),end=html.indexOf('function normalizeDB(db){',start);
 assert.ok(start>=0&&end>start);
 const ctx=vm.createContext({normalizeGasRecord:r=>r,sortZh:values=>values.sort(),db});
 vm.runInContext(html.slice(start,end)+'\nrebuildDerivedFromGasesRaw(db)',ctx);
 assert.equal(Object.keys(db.paper2gas).length,9);
 const stale=Object.entries(original.paper2gas).flatMap(([paper,names])=>names.filter(name=>!(db.paper2gas[paper]||[]).includes(name)));
 assert.equal(stale.length,1);assert.equal(Object.hasOwn(original.gases,stale[0]),false);
 assert.ok(Object.values(db.paper2gas).flat().every(name=>Object.hasOwn(original.gases,name)));
});



test('original image crop and exact named control rectangles; reject old broad/no-name outline',()=>{
 const root=new URL('../site/',import.meta.url),sop=readFileSync(new URL('sop/index.html',root),'utf8');
 assert.ok(verifyGuideSource(sop,root,8,35).boxes>=80);
 assert.throws(()=>verifyGuideSource(sop.replace(/data-control="[^"]+"/,'data-control=""'),root,8,35));
 assert.throws(()=>verifyGuideSource(sop.replace(/data-rect="[^"]+"/,'data-rect="0,0,99999,99999"'),root,8,35));
 assert.throws(()=>verifyGuideSource(sop.replace('電腦操作','桌面版'),root,8,35));
});

test('mobile query dialog separates accessible header and scrollable body',()=>{
 const app=read('index.single.html');
 assert.match(app,/#queryManagerModal \.modal-card[^{]*\{display:flex;flex-direction:column;overflow:hidden\}/s);
 assert.match(app,/#queryManagerModal \.modal-head[^{]*\{position:static;flex:0 0 auto\}/s);
 assert.match(app,/#queryManagerModal \.modal-scroll-body[^{]*\{flex:1 1 auto;min-height:0;min-width:0;overflow:auto;overscroll-behavior:contain\}/s);
 assert.match(app,/<div id="queryManagerModal"[^>]*>[\s\S]*?id="btnCloseQueryManagerModal"[\s\S]*?<div class="modal-scroll-body">/);
});

test('exact paired appendix captures for every independently exercised named control',()=>{assert.equal(verifyContextSource(read('sop/index.html'),root,["清空查詢 ↻", "查詢管理", "查詢顯示欄位", "查詢結果字體大小", "重設字體", "關閉查詢管理", "新增空白列", "刪除總覽列", "取消編輯", "儲存總覽編輯", "新增欄位名稱", "新增欄位", "欄位上移", "欄位下移", "刪除欄位", "套用欄位設定", "欄位內容下拉選擇", "刪除所選欄位內容", "關閉欄位管理", "照片管理欄位", "照片管理項目", "照片顯示欄位設定", "選擇本機圖片檔", "刪除單張圖片", "清除目前項目全部照片", "關閉照片管理", "圖片縮小", "圖片放大", "圖片縮放滑桿", "圖片縮放重設", "關閉圖片檢視"]),35);});

test('the grouped management screenshot has an exact action and consequence walkthrough',()=>{
 const sop=read('sop/index.html');for(const label of ['匯出完整設定(JSON)','編輯資料總覽','欄位管理','照片管理','匯入並覆蓋','還原預設'])assert.ok(sop.includes('「'+label+'」'),label);
 assert.match(sop,/紅框示範的「刪除氣體」會移除所選氣體紀錄，並非刪除欄位/);
 assert.match(sop,/在步驟 3 管理區按「編輯資料總覽」/);
 assert.match(sop,/在步驟 3 管理區按「欄位管理」/);
 assert.match(sop,/在步驟 3 管理區按「照片管理」/);
});


// FabHub: app identity and exact icon assets; preserve existing source-only guide provenance.
function fabhubPriorHtml(value,entry){const edits={"index.html":[["\n<!-- FabHub home icon v1 -->\n<link rel=\"manifest\" href=\"./manifest.webmanifest\">\n<link rel=\"apple-touch-icon\" sizes=\"180x180\" href=\"./fabhub-icon-180.png\">\n<link rel=\"icon\" type=\"image/png\" sizes=\"192x192\" href=\"./fabhub-icon-192.png\">\n<!-- /FabHub home icon v1 -->\n",""]],"index.single.html":[["<!-- FabHub previous icon link 1 -->","<link rel=\"apple-touch-icon\" href=\"./detector-icon-v2.png\" />"],["\n<!-- FabHub home icon v1 -->\n<link rel=\"apple-touch-icon\" sizes=\"180x180\" href=\"./fabhub-icon-180.png\">\n<link rel=\"icon\" type=\"image/png\" sizes=\"192x192\" href=\"./fabhub-icon-192.png\">\n<!-- /FabHub home icon v1 -->\n",""]]}[entry];let s=Buffer.isBuffer(value)?value.toString("utf8"):String(value);if(!edits)throw Error("unknown FabHub entry");for(const [after,before] of [...edits].reverse()){if(s.split(after).length!==2)throw Error("FabHub metadata not exact");s=s.replace(after,before);}return s;}
test("FabHub home screen icons match portal, and app payload stays byte-identical",async()=>{const F=await import("node:fs/promises"),A=await import("node:assert/strict"),C=await import("node:crypto");const sha=x=>C.createHash("sha256").update(x).digest("hex"),root="site/";const entries={"index.html":"a8363f7cb9fb2e2ac236d6915c6d234b5d77ba57d774e8de104c3b6f7934fedb","index.single.html":"d92c8f206a153793821f9853291bf2c2983ce2ca6bd2426c7d4ce987368a3ab6"},spec={"180":{"path":"fabhub-icon-180.png","sha":"36d5f1903abf7455e06c613f06a47727c7065e94454a25be9acc4fa7099ba00b","purpose":"any"},"192":{"path":"fabhub-icon-192.png","sha":"b62a9139ddf964d59725dd73c83c9a1dbd23c679b1a95eeed2556721513ffa42","purpose":"any"},"512":{"path":"fabhub-icon-512.png","sha":"c3a38a2919221da18be531e7985afb9b91e7f857662328ecb9cae96d57fbe472","purpose":"any maskable"}},expectedIdentity={"id":"gas-detector-offline-app-v1","name":"氣體偵測器查詢","short_name":"氣體偵測器","description":"離線查詢氣體、偵測器與 CLPX 紙帶。","start_url":"./index.html","scope":"./","display":"standalone","orientation":"portrait","background_color":"#f3f7fb","theme_color":"#2f6fed"};const manifest=JSON.parse(await F.readFile(root+"manifest.webmanifest","utf8"));const {icons,...identity}=manifest;A.deepEqual(identity,expectedIdentity);A.deepEqual(icons,[...["192","512"].map(s=>({src:"./"+spec[s].path,sizes:s+"x"+s,type:"image/png",purpose:spec[s].purpose}))]);for(const [size,item] of Object.entries(spec)){const b=await F.readFile(root+item.path);A.equal(sha(b),item.sha);A.equal(b.readUInt32BE(16),Number(size));A.equal(b.readUInt32BE(20),Number(size));}for(const [entry,digest] of Object.entries(entries)){const html=await F.readFile(root+entry,"utf8");A.equal(sha(fabhubPriorHtml(html,entry)),digest);A.equal((html.match(/rel="apple-touch-icon" sizes="180x180" href="\.\/fabhub-icon-180\.png"/g)||[]).length,1);A.equal((html.match(/rel="icon" type="image\/png" sizes="192x192" href="\.\/fabhub-icon-192\.png"/g)||[]).length,1);A.match(html,/rel=["']manifest["']/i);}});
