import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const html=readFileSync(new URL('../site/index.single.html',import.meta.url),'utf8');
test('compact manager independent type selection and keyboard/pointer reorder',()=>{
 assert.match(html,/data-role="handle"/);
 assert.match(html,/data-role="input-type"/);
 assert.match(html,/setPointerCapture/);
 assert.doesNotMatch(html,/data-role="up"|data-role="down"/);
});
test('explicit checkbox values do not convert unknown or complex original values',()=>{
 const code=html.slice(html.indexOf('function normalizeInputType('),html.indexOf('function ensureFieldDefsShape('));
 assert.ok(code.length>0);
 const ctx=vm.createContext({});
 vm.runInContext(code,ctx);
 assert.equal(ctx.normalizeInputType('gas','checkbox'),'text');
 assert.equal(ctx.normalizeInputType('ignition','checkbox'),'checkbox');
 assert.equal(ctx.normalizeInputType('waterReactive','unknown'),'text');
 assert.equal(ctx.checkboxState({fieldChecks:{ignition:false}},'ignition'),false);
 assert.equal(ctx.checkboxState({ignition:'複雜原始文字'},'ignition'),null);
});
