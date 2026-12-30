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
test('field background colors are independently configured and validated, with explicit no-color and legible contrast',()=>{
 const code=html.slice(html.indexOf('function normalizeFieldColor('),html.indexOf('function normalizeInputType('));
 assert.ok(code.length>0);
 const ctx=vm.createContext({getFieldDef:()=>({backgroundColor:'#112233',inputType:'checkbox'}),checkboxState:(_,id)=>id==='yes'?true:id==='no'?false:null,getFieldValue:()=>''});
 vm.runInContext(code,ctx);
 assert.equal(ctx.normalizeFieldColor('#Ab01cD'),'#ab01cd');
 assert.equal(ctx.normalizeFieldColor(null),null);
 assert.equal(ctx.normalizeFieldColor('red;display:none'),null);
 assert.equal(ctx.contrastFieldText('#000000'),'#ffffff');
 assert.equal(ctx.contrastFieldText('#ffffff'),'#000000');
 assert.equal(ctx.fieldColorStyle({},'unknown'),'');
 assert.equal(ctx.fieldColorStyle({},'no'),'');
 assert.match(ctx.fieldColorStyle({},'yes'),/background-color:#112233/);
 assert.match(ctx.fieldColorStyle({},'gas','N-test'),/background-color:#112233/);
 assert.match(html,/data-role="field-color"/);
 assert.match(html,/data-role="clear-color"/);
});
