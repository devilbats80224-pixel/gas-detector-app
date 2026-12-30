import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createServer} from 'node:http';
import {chromium,webkit,devices} from 'playwright';
const bytes=readFileSync(new URL('../site/index.single.html',import.meta.url));
const server=createServer((req,res)=>{res.setHeader('Content-Type','text/html;charset=utf-8');res.end(bytes);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const mobile=process.env.SOP_MOBILE==='1',android=process.env.SOP_ANDROID==='1';
let browser;try{
 browser=await(mobile?webkit:chromium).launch();
 const context=await browser.newContext(android?devices['Pixel 7']:mobile?devices['iPhone 13']:{viewport:{width:1100,height:900}});
 await context.route('**/*',r=>r.request().url().startsWith(origin)||r.request().url().startsWith('data:')||r.request().url().startsWith('blob:')?r.continue():r.abort());
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.goto(origin);const fixture={gases:{'TEST-01':{waterReactive:'原始條件文字',ignition:'否',detectors:['DET-01'],note:'備註原文'},'TEST-02':{waterReactive:'',ignition:'',detectors:['DET-02']}},fieldOrder:['gas','waterReactive','ignition','detectors','note']};
 const load=()=>page.locator('#fileIn').setInputFiles({name:'fixture.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
 await load();await page.waitForFunction(()=>!!DB.gases['TEST-01']);
 await page.locator('#btnFieldDelete').click();
 const row=id=>page.locator('.field-manager-row[data-field-id="'+id+'"]');
 const order=()=>page.locator('.field-manager-row').evaluateAll(els=>els.map(e=>e.dataset.fieldId));
 assert.deepEqual(await order(),fixture.fieldOrder);
 assert.equal(await row('gas').locator('[data-role="input-type"]').isDisabled(),true);
 await row('waterReactive').locator('[data-role="input-type"]').selectOption('checkbox');
 await row('detectors').locator('[data-role="input-type"]').selectOption('checkbox');
 assert.equal(await row('ignition').locator('[data-role="input-type"]').inputValue(),'text');
 const from=await row('waterReactive').locator('[data-role="handle"]').boundingBox(),to=await row('ignition').boundingBox();
 if(android){
  const cdp=await context.newCDPSession(page),a={x:from.x+from.width/2,y:from.y+from.height/2},b={x:to.x+to.width/2,y:to.y+to.height*.8};
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[a]});
  for(let i=1;i<=6;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:a.x+(b.x-a.x)*i/6,y:a.y+(b.y-a.y)*i/6}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 }else{await page.mouse.move(from.x+from.width/2,from.y+from.height/2);await page.mouse.down();await page.mouse.move(to.x+to.width/2,to.y+to.height*.8,{steps:6});await page.mouse.up();}
 assert.deepEqual(await order(),['gas','ignition','waterReactive','detectors','note']);
 await row('waterReactive').locator('[data-role="handle"]').press('ArrowDown');
 assert.deepEqual(await order(),['gas','ignition','detectors','waterReactive','note']);
 await page.locator('#btnSaveFieldLayout').click();
 await page.waitForFunction(()=>DB.fieldDefs.waterReactive.inputType==='checkbox');
 await page.locator('#btnCloseFieldDeleteModal').click();
 await page.locator('#btnToggleOverview').click();await page.locator('#btnEditOverview').click();
 const test1=page.locator('tr[data-original-gas="TEST-01"]'),test2=page.locator('tr[data-original-gas="TEST-02"]');
 const check=(r,id)=>r.locator('.ov-check[data-field-id="'+id+'"]');
 assert.equal(await check(test1,'waterReactive').evaluate(e=>e.indeterminate),true);
 assert.equal(await check(test1,'detectors').evaluate(e=>e.indeterminate),true);
 assert.equal(await test1.locator('[data-field-id="ignition"] input').inputValue(),'否');
 await check(test1,'waterReactive').click();await check(test1,'waterReactive').click(); // explicitly no, not blank
 assert.equal(await check(test2,'waterReactive').evaluate(e=>e.indeterminate),true);
 await page.locator('#btnSaveOverview').click();
 await page.waitForFunction(async()=>unwrapStoredDB(await getDBFromIndexedDB())?.gases?.['TEST-01']?.fieldChecks?.waterReactive===false);
 await page.reload();await page.waitForFunction(()=>DB.gases?.['TEST-01']?.fieldChecks?.waterReactive===false);
 const stored=await page.evaluate(()=>({a:DB.gases['TEST-01'],b:DB.gases['TEST-02'],order:DB.fieldOrder,defs:DB.fieldDefs}));
 assert.equal(stored.a.waterReactive,'原始條件文字');assert.equal(stored.a.ignition,'否');assert.deepEqual(stored.a.detectors,['DET-01']);
 assert.equal(stored.b.fieldChecks.waterReactive,undefined);assert.equal(stored.a.fieldChecks.waterReactive,false);assert.equal(stored.defs.ignition.inputType,'text');
 assert.deepEqual(stored.order,['gas','ignition','detectors','waterReactive','note']);
 await page.locator('#btnFieldDelete').click();await row('waterReactive').locator('[data-role="input-type"]').selectOption('text');await page.locator('#btnSaveFieldLayout').click();
 await page.waitForFunction(()=>DB.fieldDefs.waterReactive.inputType==='text');
 assert.equal(await page.evaluate(()=>DB.gases['TEST-01'].waterReactive),'原始條件文字');
 assert.deepEqual(errors,[]);console.log('FIELD MANAGER PASS: drag, keyboard, independent field type, unknown vs explicit no, exact legacy data, persistence');
 await context.close();
}finally{await browser?.close();await new Promise(r=>server.close(r));}
