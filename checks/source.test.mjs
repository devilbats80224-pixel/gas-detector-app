import { test } from 'node:test';
import assert from 'node:assert/strict';
import {verifyContextSource} from './context-source.mjs';
import { verifyGuideSource } from './guide-source.mjs';
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
const root = new URL('../site/', import.meta.url);
const read = name => readFileSync(new URL(name,root),'utf8');
const bothGuides=()=>read('sop/index.html')+read('sop/mobile.html');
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
 const pins={desktop:'527677aa43c8ccfda66f507c7f70ecca2924f867e85976e356eec4fae852e087',mobile:'47164ea379d316ede8b831be13d5faf6b90d575ff1aa0218de004dee86980c00'};
 const allFiles=[];
 for(const d of ['desktop','mobile']){
  const bytes=readFileSync(new URL('sop/assets/context-'+d+'.json',root));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),pins[d],'exact independently reviewed capture manifest');
  const m=JSON.parse(bytes);assert.equal(m.publicPresetOnly,true);assert.equal(m.presetSHA,'e0cff43160c80a21a0da1b6fa7be244e15736ab448fccdded0f6465cdc6c0ff0');
  const fieldCaptures=m.records.filter(e=>e.state.startsWith('field-'));assert.equal(new Set(fieldCaptures.map(e=>e.sha256)).size,fieldCaptures.length,'coalesce byte-identical field manager context, preserve every red-box control');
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
 const root=new URL('../site/',import.meta.url),sop=bothGuides();
 assert.ok(verifyGuideSource(sop,root,8,44).boxes>=80);
 assert.throws(()=>verifyGuideSource(sop.replace(/data-control="[^"]+"/,'data-control=""'),root,8,44));
 assert.throws(()=>verifyGuideSource(sop.replace(/data-rect="[^"]+"/,'data-rect="0,0,99999,99999"'),root,8,44));
 assert.throws(()=>verifyGuideSource(sop.replace('電腦操作','桌面版'),root,8,44));
});

test('mobile query dialog separates accessible header and scrollable body',()=>{
 const app=read('index.single.html');
 assert.match(app,/#queryManagerModal \.modal-card[^{]*\{display:flex;flex-direction:column;overflow:hidden\}/s);
 assert.match(app,/#queryManagerModal \.modal-head[^{]*\{position:static;flex:0 0 auto\}/s);
 assert.match(app,/#queryManagerModal \.modal-scroll-body[^{]*\{flex:1 1 auto;min-height:0;min-width:0;overflow:auto;overscroll-behavior:contain\}/s);
 assert.match(app,/<div id="queryManagerModal"[^>]*>[\s\S]*?id="btnCloseQueryManagerModal"[\s\S]*?<div class="modal-scroll-body">/);
});

test('exact paired appendix captures for every independently exercised named control',()=>{assert.equal(verifyContextSource(bothGuides(),root,["清空查詢 ↻", "查詢管理", "查詢顯示欄位", "查詢結果字體大小", "重設字體", "關閉查詢管理", "新增空白列", "刪除總覽列", "取消編輯", "儲存總覽編輯", "新增欄位名稱", "新增欄位", "拖曳排序", "輸入方式", "背景色", "選擇顏色", "無色", "刪除欄位", "套用欄位設定", "欄位內容下拉選擇", "刪除所選欄位內容", "關閉欄位管理", "照片管理欄位", "照片管理項目", "照片顯示欄位設定", "選擇本機圖片檔", "刪除單張圖片", "清除目前項目全部照片", "關閉照片管理", "圖片縮小", "圖片放大", "圖片縮放滑桿", "圖片縮放重設", "關閉圖片檢視", "已選備註背景色","套用欄位設定","有色備註查詢結果","匯出完成入口","匯入備份入口","匯入後有色備註"]),44);});

test('the grouped management screenshot has an exact action and consequence walkthrough',()=>{
 const sop=read('sop/index.html');for(const label of ['匯出完整設定(JSON)','編輯資料總覽','欄位管理','照片管理','匯入並覆蓋','還原預設'])assert.ok(sop.includes('「'+label+'」'),label);
 assert.match(sop,/紅框示範的「刪除氣體」會移除所選氣體紀錄，並非刪除欄位/);
 assert.match(sop,/在步驟 3 管理區按「編輯資料總覽」/);
 assert.match(sop,/在步驟 3 管理區按「欄位管理」/);
 assert.match(sop,/在步驟 3 管理區按「照片管理」/);
});

test('user-created removals enter recoverable trash, preset and cache do not; no stale overwrite',()=>{
 const html=sources[0], code=html.match(/\/\* RECYCLE_CORE_START \*\/([\s\S]*?)\/\* RECYCLE_CORE_END \*\//)?.[1];
 assert.ok(code,'missing recycle mechanism');
 const ctx=vm.createContext({JSON,Date,Math,Set});
 vm.runInContext(code,ctx);
 const sample={gases:{PRESET:{note:'built-in'},OWN:{note:'user note'},KEEP:{note:'keep'}},fieldImages:{photo:{OWN:['preset-photo','own-photo']}},fieldOrder:['gas','photo']};
 const preset={gases:{PRESET:{note:'built-in'}},fieldImages:{photo:{OWN:['preset-photo']}},fieldOrder:['gas','photo']};
 const after={gases:{KEEP:{note:'keep'}},fieldImages:{photo:{OWN:['preset-photo']}},fieldOrder:['gas','photo']};
 const entry=ctx.collectRecycleEntry(sample,after,preset,'Test');
 assert.equal(entry.patches.length,2);
 assert.equal(JSON.stringify(entry).includes('built-in'),false);
 const later=JSON.parse(JSON.stringify(after));later.gases.KEEP.note='edited later';
 const restored=ctx.restoreRecycleEntry(later,entry);
 assert.equal(restored.gases.OWN.note,'user note');
 assert.equal(restored.gases.KEEP.note,'edited later');
 assert.equal(JSON.stringify(restored.fieldImages.photo.OWN),'["preset-photo","own-photo"]');
 assert.equal(restored.gases.PRESET,undefined);
 later.gases.OWN={note:'different'};
 assert.throws(()=>ctx.restoreRecycleEntry(later,entry),/衝突/);
 assert.ok(html.includes('id="recycleList"'));
});

test('new recycle SOP screenshots are exact candidate captures with both named action bounds',()=>{
 for(const d of ['desktop','mobile']){
  const p=new URL('sop/recycle-assets/',root),m=JSON.parse(readFileSync(new URL('recycle-'+d+'.json',p))),b=readFileSync(new URL(m.filename,p));
  assert.equal(createHash('sha256').update(b).digest('hex'),m.sha256);
  const candidate=readFileSync(new URL('index.single.html',root));assert.equal(createHash('sha256').update(candidate).digest('hex'),m.appHash);
  assert.equal(b.readUInt32BE(16),m.viewport.width);assert.equal(b.readUInt32BE(20),m.viewport.height);
  for(const k of ['restore','purge']){const r=m.rects[k];assert.ok(r.x>=0&&r.y>=0&&r.x+r.width<=m.viewport.width+1&&r.y+r.height<=m.viewport.height+1);}
  assert.match(read('sop/'+(m.filename.includes('mobile')?'mobile.html':'index.html')),new RegExp('recycle-assets/'+m.filename));
 }
});

test('each real screenshot has numbered controls, plain red Chinese callouts adjacent to each actual control and next step',()=>{
 const sop=bothGuides();
 const figures=[...sop.matchAll(/<figure class="shot-panel"[^>]*>([\s\S]*?)<\/figure>/g)];
 assert.ok(figures.length===44);
 for(const [,figure] of figures){
  assert.doesNotMatch(figure,/class="shot-instruction"/);assert.equal((figure.match(/class="local-red-action"/g)||[]).length,(figure.match(/class="red-box"/g)||[]).length);assert.match(figure,/<span class="local-red-action"[^>]*>[^<]*[\u3400-\u9fff]/);
  assert.match(figure,/<p class="shot-next">[^<]*[\u3400-\u9fff]/);
  assert.doesNotMatch(figure,/data-plain="true"/);
 }
 assert.match(read('sop/guide.css'),/\.local-red-action\s*\{[^}]*color:\s*#b70019/);
});

test('actual guide progression receipts retain same public source, real backup and file chooser/restore without synthetic native dialog',()=>{
 for(const d of ['desktop','mobile']){
  const receipt=JSON.parse(read('sop/assets/progression-'+d+'.json'));
  assert.equal(receipt.appSHA,createHash('sha256').update(readFileSync(new URL('index.single.html',root))).digest('hex'));
  assert.equal(receipt.presetSHA,'e0cff43160c80a21a0da1b6fa7be244e15736ab448fccdded0f6465cdc6c0ff0');
  assert.equal(receipt.device,d);assert.equal(receipt.publicPresetOnly,true);assert.equal(receipt.selectedColor,'#f3dea0');
  assert.match(receipt.actualDownloadSHA,/^[a-f0-9]{64}$/);assert.ok(receipt.actualDownloadBytes>0);
  assert.equal(receipt.downloadFilename,'gas_lookup_full_config.json');assert.equal(receipt.actualNativeFileChooser,true);
  assert.equal(receipt.actualExportDialog,'已完成匯出。');assert.equal(receipt.actualImportDialog,'已匯入並覆蓋');
  assert.equal(receipt.actualRestoredValue,true);assert.equal(receipt.actualExactOriginalText,true);assert.equal(receipt.actualNativeDialogNotScreenshot,true);
  if(d==='mobile'){
   const reuse=receipt.restoreResultSameImageAsColorResult;
   assert.equal(createHash('sha256').update(readFileSync(new URL('sop/assets/'+reuse.existingFilename,root))).digest('hex'),reuse.sha256);
   const manifest=JSON.parse(read('sop/assets/context-mobile.json')),actual=manifest.records.find(v=>v.filename===reuse.existingFilename);
   assert.equal(actual.state,'field-color-result');
   assert.deepEqual(actual.marks[0].sourceRect,reuse.actualRestoreMark.sourceRect);
  }
 }
 assert.match(read('sop/index.html'),/沒有製作假的選檔視窗/);
});

test('genuine native backup picker popup and actual selected public backup are shown with verified red action controls',()=>{
 const dir=new URL('sop/native-picker-assets/',root),m=JSON.parse(readFileSync(new URL('receipt.json',dir)));
 assert.equal(m.appSHA,createHash('sha256').update(readFileSync(new URL('index.single.html',root))).digest('hex'));
 assert.equal(m.publicPresetOnly,true);assert.equal(m.isolatedHome,true);assert.equal(m.noPrivateFiles,true);
 assert.equal(m.realNativeChooser,true);assert.equal(m.actualSelected,true);assert.equal(m.actualRestored,true);assert.equal(m.actualOriginalNote,true);
 assert.equal(m.actualFilename,'gas_lookup_full_config.json');assert.equal(m.actualRestoredColor,'#f3dea0');assert.equal(m.captures.length,2);
 const sop=read('sop/index.html');
 for(const e of m.captures){const data=readFileSync(new URL(e.name,dir));assert.equal(createHash('sha256').update(data).digest('hex'),e.sha256);assert.deepEqual([data.readUInt32BE(16),data.readUInt32BE(20)],[1440,1000]);assert.equal(e.windowTitle,'Open File');assert.ok(sop.includes('native-picker-assets/'+e.name));for(const [label,r] of e.marks){assert.ok(r[0]>=0&&r[1]>=0&&r[0]+r[2]<=1440&&r[1]+r[3]<=1000);assert.ok(sop.includes('data-native-control="'+label+'" data-native-rect="'+r.join(',')+'"'));}}
 assert.match(sop,/真正系統選檔視窗/);
});

test('local red instructions preserve every original screenshot and exact disjoint source control',()=>{
 const sop=bothGuides(),r=JSON.parse(read('sop/assets/adjacent-callout-receipt.json'));assert.equal(r.images.length,48);assert.equal(r.images.reduce((n,x)=>n+x.rows.length,0),114);assert.doesNotMatch(sop,/class="shot-instruction"/);
 const overlap=(a,b)=>a[0]<b[0]+b[2]&&a[0]+a[2]>b[0]&&a[1]<b[1]+b[3]&&a[1]+a[3]>b[1];
 for(const image of r.images){const b=readFileSync(new URL('sop/'+image.file,root)),w=b.readUInt32BE(16),h=b.readUInt32BE(20),[l,t,rr,bb]=image.margin;
  for(const x of image.rows){assert.ok(x.label&&x.rect[0]>=-l&&x.rect[1]>=-t&&x.rect[0]+x.rect[2]<=w+rr&&x.rect[1]+x.rect[3]<=h+bb);for(const y of image.rows){assert.ok(!overlap(x.rect,y.sourceRect));if(x!==y)assert.ok(!overlap(x.rect,y.rect));}if(x.mode==='blank')assert.ok(x.rect[0]>=0&&x.rect[1]>=0&&x.rect[0]+x.rect[2]<=w&&x.rect[1]+x.rect[3]<=h);}
 }
});
