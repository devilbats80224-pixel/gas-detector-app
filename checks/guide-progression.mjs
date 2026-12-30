import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {chromium,webkit,devices} from 'playwright';
import {contextualCapture} from './context-capture.mjs';
import {readPublishedGuidePreset} from './published-lookup-guide.mjs';
const site=fileURLToPath(new URL('../site/',import.meta.url)),mobile=process.env.SOP_MOBILE==='1',d=mobile?'mobile':'desktop',dir=process.env.SOP_CONTEXT_CAPTURE_DIR;
assert.ok(dir);
const app=readFileSync(resolve(site,'index.single.html')),sha=v=>createHash('sha256').update(v).digest('hex');
const {gas,presetSHA}=readPublishedGuidePreset(site);
const server=createServer((req,res)=>{const path=new URL(req.url,'http://localhost').pathname;if(path!=='/index.single.html'){res.writeHead(404);res.end();return;}res.setHeader('content-type','text/html;charset=utf-8');res.end(app);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
let browser;
try{
 browser=await(mobile?webkit:chromium).launch();
 const ctx=await browser.newContext(mobile?{...devices['iPhone 13']}:{viewport:{width:1100,height:900}});
 const egress=[];await ctx.route('**/*',r=>r.request().url().startsWith(origin)||r.request().url().startsWith('data:')||r.request().url().startsWith('blob:')?r.continue():(egress.push('blocked'),r.abort()));
 const page=await ctx.newPage(),dialogs=[];page.on('dialog',async dialog=>{dialogs.push(dialog.message());await dialog.accept();});
 await page.goto(origin+'/index.single.html');
 const capture=contextualCapture(page,site,d,presetSHA);
 const loc=id=>page.locator('#'+id),click=id=>loc(id).click();
 const row=page.locator('.field-manager-row[data-field-id="note"]'),swatch=row.locator('[data-role="field-color"]');
 const choice=row.locator('[data-role="color-picker"]');
 const color='#f3dea0';
 await click('btnFieldDelete');await swatch.click();await choice.fill(color);await swatch.click();
 assert.equal(await swatch.evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(243, 222, 160)');
 await capture.group('field-color-selected',[['已選備註背景色',swatch],['套用欄位設定',loc('btnSaveFieldLayout')]]);
 await click('btnSaveFieldLayout');await page.waitForFunction(()=>DB.fieldDefs.note.backgroundColor==='#f3dea0');
 await click('btnCloseFieldDeleteModal');
 await loc('q1').fill(gas);await click('btnSearch');
 const result=loc('resultGas').locator('.result-card [data-field-id="note"]');
 const originalText=await result.innerText();
 assert.equal(await result.evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(243, 222, 160)');
 await capture.group('field-color-result',[['有色備註查詢結果',result]]);
 // Use the actual app's generated public-preset backup, in a disposable
 // browser download directory. Never access real Downloads or private files.
 const downloadEvent=page.waitForEvent('download');await click('btnExportFull');const download=await downloadEvent;
 assert.equal(download.suggestedFilename(),'gas_lookup_full_config.json');const backupPath=await download.path();assert.ok(backupPath);
 const backup=readFileSync(backupPath),parsed=JSON.parse(backup.toString('utf8'));
 assert.equal(parsed.db.fieldDefs.note.backgroundColor,color);
 await page.waitForFunction(()=>document.querySelector('#btnExportFull').disabled===false);
 assert.ok(dialogs.some(v=>v.startsWith('已完成匯出。')));
 await capture.group('backup-ready',[['匯出完成入口',loc('btnExportFull')]]);
 // Deliberately change only the display color to establish a real restoration,
 // not a vacuous import of identical state.
 await click('btnFieldDelete');await swatch.click();await row.locator('[data-role="clear-color"]').click();
 await click('btnSaveFieldLayout');await page.waitForFunction(()=>DB.fieldDefs.note.backgroundColor===null);await click('btnCloseFieldDeleteModal');
 await capture.group('backup-import',[['匯入備份入口',loc('btnImport')]]);
 const fileChooserEvent=page.waitForEvent('filechooser');
 await click('btnImport');const chooser=await fileChooserEvent;await chooser.setFiles({name:'gas_lookup_full_config.json',mimeType:'application/json',buffer:backup});
 await page.waitForFunction(()=>DB.fieldDefs.note.backgroundColor==='#f3dea0');
 await page.waitForFunction(async()=>unwrapStoredDB(await getDBFromIndexedDB())?.fieldDefs?.note?.backgroundColor==='#f3dea0');
 assert.ok(dialogs.some(v=>v==='已匯入並覆蓋'));
 await loc('q1').fill(gas);await click('btnSearch');assert.equal(await result.innerText(),originalText);
 assert.equal(await result.evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(243, 222, 160)');
 await capture.group('backup-restore-result',[['匯入後有色備註',result]]);
 capture.finish();
 assert.deepEqual(egress,[]);
 mkdirSync(dir,{recursive:true});writeFileSync(resolve(dir,'progression-'+d+'.json'),JSON.stringify({appSHA:sha(app),presetSHA,device:d,publicPresetOnly:true,selectedColor:color,downloadFilename:download.suggestedFilename(),actualDownloadSHA:sha(backup),actualDownloadBytes:backup.length,actualNativeFileChooser:true,actualExportDialog:'已完成匯出。',actualImportDialog:'已匯入並覆蓋',actualRestoredValue:true,actualExactOriginalText:true,actualNativeDialogNotScreenshot:true},null,2)+'\n');
 await ctx.close();console.log('GUIDE PROGRESSION PASS: real chosen color, result, actual public-preset backup downloaded, actual file chooser import, persistent exact restored color and original text');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
