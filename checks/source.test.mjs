import { test } from 'node:test';
import assert from 'node:assert/strict';
import {verifyAppendixSource} from './appendix-source.mjs';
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

test('illustrated SOP holds three exact actual synthetic browser figures',()=>{
 const names=Object.entries({"01-source-empty.png": "2dea08d71d8d59dbe30b08219190f3f83f5d90cb0b043c6699c70347153942bc", "02-synthetic-query.png": "b5dd5f1d794e3065f4a6e05ceee8769016562f50626aabb37e746aefdd023ee2", "03-synthetic-overview.png": "69ef2cd3aad08eb0f516bf4d6b9f01b410022161a50ce425932be78385454af4"});
 assert.equal(names.length,3);
 for(const [name,sha] of names){
  const bytes=readFileSync(new URL('sop/assets/'+name,root));
  assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(bytes.readUInt32BE(16),1100);assert.equal(bytes.readUInt32BE(20),900);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),sha);
  assert.ok(read('sop/index.html').includes('src="assets/'+name+'"'));
 }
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

test('paired illustrated SOP has exact actual mobile and desktop figures with red boxes for every step',()=>{
 const sop=read('sop/index.html');
 const names={"mobile-01-source-empty.png": "951a890db83fd3218fb4043f2f064f1cdd44f6367d5c26c2186c161c951570cd", "mobile-02-synthetic-query.png": "a5f8a74c7bf2322bf0d61a2c0a6006d5dfb1c6c1f552b21723050d06f5d7db92", "mobile-02a-query-result.png": "c0e2a91347ad2cfd13936643c8ef80b3d57699673f627aa1e90caae016885c25", "mobile-03-synthetic-overview.png": "a349de5d8fbf97231b0bb0651fd58215c91f95b84577047677802d4e0a5f0125", "mobile-03a-management-actions.png": "db2c5abf7676f3154b3bf4ce1de816765edca5192ff4560deac2141406a69083"};
 const steps=[...sop.matchAll(/<section class="sop-step">([\s\S]*?)<\/section>/g)];
 assert.equal(steps.length,8);
 for(const [,step] of steps){
  assert.match(step,/電腦操作/);assert.match(step,/手機操作/);
  for(const [,figure] of step.matchAll(/<figure class="shot-panel"[^>]*>([\s\S]*?)<\/figure>/g))assert.match(figure,/class="red-box"/);
 }
 for(const [name,sha] of Object.entries(names)){
  const bytes=readFileSync(new URL('sop/assets/'+name,root));
  assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(bytes.readUInt32BE(16),390);assert.equal(bytes.readUInt32BE(20),664);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),sha);
  assert.ok(sop.includes('src="assets/'+name+'"'));
 }
 assert.equal(readdirSync(new URL('sop/assets/',root)).filter(n=>n.endsWith('.png')).length,70);
});

test('original image crop and exact named control rectangles; reject old broad/no-name outline',()=>{
 const root=new URL('../site/',import.meta.url),sop=readFileSync(new URL('sop/index.html',root),'utf8');
 assert.ok(verifyGuideSource(sop,root,8,80).boxes>=80);
 assert.throws(()=>verifyGuideSource(sop.replace(/data-control="[^"]+"/,'data-control=""'),root,8,80));
 assert.throws(()=>verifyGuideSource(sop.replace(/data-rect="[^"]+"/,'data-rect="0,0,99999,99999"'),root,8,80));
 assert.throws(()=>verifyGuideSource(sop.replace('電腦操作','桌面版'),root,8,80));
});

test('mobile query dialog separates accessible header and scrollable body',()=>{
 const app=read('index.single.html');
 assert.match(app,/#queryManagerModal \.modal-card[^{]*\{display:flex;flex-direction:column;overflow:hidden\}/s);
 assert.match(app,/#queryManagerModal \.modal-head[^{]*\{position:static;flex:0 0 auto\}/s);
 assert.match(app,/#queryManagerModal \.modal-scroll-body[^{]*\{flex:1 1 auto;min-height:0;min-width:0;overflow:auto;overscroll-behavior:contain\}/s);
 assert.match(app,/<div id="queryManagerModal"[^>]*>[\s\S]*?id="btnCloseQueryManagerModal"[\s\S]*?<div class="modal-scroll-body">/);
});

test('exact paired appendix captures for every independently exercised named control',()=>{assert.equal(verifyAppendixSource(read('sop/index.html'),root,["清空查詢 ↻", "查詢管理", "查詢顯示欄位", "查詢結果字體大小", "重設字體", "關閉查詢管理", "新增空白列", "刪除總覽列", "取消編輯", "儲存總覽編輯", "新增欄位名稱", "新增欄位", "欄位上移", "欄位下移", "刪除欄位", "套用欄位設定", "欄位內容下拉選擇", "刪除所選欄位內容", "關閉欄位管理", "照片管理欄位", "照片管理項目", "照片顯示欄位設定", "選擇本機圖片檔", "刪除單張合成圖片", "清除目前項目全部照片", "關閉照片管理", "圖片縮小", "圖片放大", "圖片縮放滑桿", "圖片縮放重設", "關閉圖片檢視"]),62);});
