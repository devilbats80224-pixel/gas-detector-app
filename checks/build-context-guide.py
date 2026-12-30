"""Rebuild illustrated guide only from unchanged original and genuine capture receipts."""
from pathlib import Path
import re, json, html, hashlib, runpy
from collections import OrderedDict
root=Path(__file__).resolve().parents[1]
site=root/'site'; assets=site/'sop/assets'; guide=site/'sop/index.html'; css=site/'sop/guide.css'
source=guide.read_text()
badge_positions=runpy.run_path(str(root/'checks/guide-annotation.py'))['badge_positions']
states={1:['main-start'],2:['main-result','main-other','main-reverse'],3:['main-overview','main-management','backup-ready','backup-import','backup-restore-result'],4:['query-actions','query-display'],5:['overview-actions','overview-row'],6:['field-create','field-order','field-color','field-color-selected','field-color-result','field-values'],7:['photo-selection','photo-actions'],8:['image-viewer']}
meta={d:json.loads((assets/f'context-{d}.json').read_text()) for d in ('desktop','mobile')}
for d,m in meta.items():
    assert m['publicPresetOnly'] and m['appHash']==hashlib.sha256((site/'index.html').read_bytes()).hexdigest()
    for e in m['records']:
        assert hashlib.sha256((assets/e['filename']).read_bytes()).hexdigest()==e['sha256']
style=css.read_text().split('[data-figure=',1)[0].split('\n.step-grid{display:flex',1)[0]
style=re.sub(r'\.full-original\{[^}]+\}','',style)
style+='\n.step-grid{display:flex;flex-direction:column;gap:0}.device-panel{width:100%}.device-panel[data-guide-device="mobile"] .capture{margin-inline:auto}.device-panel[data-guide-device="mobile"] figcaption{max-width:390px;margin-inline:auto}.mark-key{display:flex;flex-wrap:wrap;gap:.3rem .8rem;font-size:.93rem;line-height:1.5}.mark-key b{color:#b70019}.capture{container-type:inline-size}.red-box::before{content:attr(data-number);position:absolute;left:var(--badge-x);top:var(--badge-y);width:var(--badge-w);height:var(--badge-h);display:grid;place-items:center;font:bold var(--badge-font)/1 system-ui,sans-serif;color:white;background:#f00020;border:1px solid white;border-radius:3px;white-space:nowrap;box-sizing:border-box}.red-box::after{content:"";position:absolute;display:block;background:#f00020;left:var(--leader-x);top:var(--leader-y);width:var(--leader-w);height:var(--leader-h)}@media(max-width:780px){.step-grid{display:flex}.device-panel[data-guide-device="mobile"]{order:-1}}\n'
style+='\n.shot-annotated{display:flow-root;margin:0 auto}.shot-instruction{color:#b70019;font-size:1rem;font-weight:750;line-height:1.45;padding:.55rem .7rem;border:2px solid #b70019;border-bottom:0;border-radius:9px 9px 0 0;background:#fff;overflow-wrap:anywhere}.shot-next{margin:.4rem 0 1rem;color:#29455e;font-size:.92rem;line-height:1.5}.device-panel[data-guide-device="mobile"] .shot-instruction{max-width:390px;margin-inline:auto}.device-panel[data-guide-device="mobile"] .shot-next{max-width:390px;margin-inline:auto}\n'
actions={
'輸入 1 輸入處':'輸入 HNO3','輸入 1':'輸入 HNO3','查詢':'按查詢','查詢結果：氣體、偵測器、CLPX 紙帶與備註':'核對氣體、偵測器、紙帶與備註',
'可量測其他氣體':'點開其他關聯','紙帶編號輸入處':'輸入 1-410-070','紙帶編號':'輸入 1-410-070','反查':'按反查','反查結果：紙帶與關聯氣體':'核對反查結果',
'展開資料總覽':'點開總覽','編輯資料總覽':'改紀錄時按','欄位管理':'改欄位時按','照片管理':'改照片時按','匯出完整設定(JSON)':'先匯出 JSON','匯入並覆蓋':'選備份匯入','還原預設':'需要時還原預設',
'清空查詢 ↻':'清空查詢','查詢管理':'開啟查詢管理','查詢顯示欄位':'勾選顯示欄位','查詢結果字體大小':'拖曳字體大小','重設字體':'重設字體','關閉查詢管理':'關閉回查詢',
'新增空白列':'新增一列','取消編輯':'取消未存草稿','儲存總覽編輯':'核對後儲存','刪除總覽列':'刪除所選列',
'新增欄位名稱':'輸入欄名','新增欄位':'新增欄位','套用欄位設定':'套用設定','拖曳排序':'拖曳 ≡ 排序','輸入方式':'選文字／勾選','背景色':'點色塊','刪除欄位':'按 × 刪欄','關閉欄位管理':'關閉欄位管理','選擇顏色':'點色盤選色','無色':'按無色清除',
'欄位內容下拉選擇':'選既有內容','刪除所選欄位內容':'核對後刪除','照片管理欄位':'選欄位','照片管理項目':'選對應項目','照片顯示欄位設定':'選顯示尺寸','選擇本機圖片檔':'選本機照片','關閉照片管理':'關閉照片管理',
'刪除單張圖片':'刪指定照片','清除目前項目全部照片':'確認後清除該項目全部照片','圖片縮小':'縮小圖片','圖片放大':'放大圖片','圖片縮放滑桿':'拖拉倍率','圖片縮放重設':'重設倍率','關閉圖片檢視':'關閉圖片',
'已選備註背景色':'確認色塊已變色','有色備註查詢結果':'核對有色備註','匯出完成入口':'按匯出完整設定(JSON)','匯入備份入口':'按匯入並覆蓋','匯入後有色備註':'核對回復後色彩與原紀錄'
}
next_steps={
'main-start':'輸入完按查詢；查無資料只表示目前資料庫沒有這筆紀錄。',
'main-result':'結果卡片是既有資料；先核對名稱與紀錄，不作現場處置依據。',
'main-other':'需要核對其他已登錄關聯時才展開，再點同一處收合。',
'main-reverse':'只有紙帶編號時，輸入並反查，再核對結果中的既有關聯。',
'main-overview':'平常查詢不用展開。要修改、匯出或匯入時再開總覽。',
'main-management':'先匯出備份。依需要開編輯、欄位或照片管理；匯入及還原預設會取代目前資料，請先確認備份。',
'backup-ready':'瀏覽器完成實際下載 gas_lookup_full_config.json。保留此檔，不需改名；各裝置的下載位置由系統決定。',
'backup-import':'點匯入後由系統開啟選檔視窗，選剛下載的 JSON 備份。完成時出現「已匯入並覆蓋」；若提示回收紀錄差異，先核對再決定。手機的匯入結果與下方有色備註圖完全相同。',
'backup-restore-result':'實際匯入後重新查 HNO3，核對原備註與選定的背景色仍相同。這是資料復原檢查，不是安全判斷。',
'query-actions':'清空僅移除輸入框內容。查詢管理調整顯示，不會更改紀錄。',
'query-display':'氣體名稱固定顯示。選欄、調字體後關閉並重新查詢。',
'overview-actions':'新增後填氣體名稱等必要欄位。確認後儲存；不確定則取消。',
'overview-row':'只刪真正選錯的資料列。自行建立的資料可至回收區還原。',
'field-create':'新增欄位或改排序、型態及色彩後，按套用欄位設定才生效；氣體名稱固定保留。',
'field-order':'拖曳排序、選輸入方式、點色塊皆只改欄位設定；按 × 才刪欄。',
'field-color':'點小色盤開啟系統選色器，選任意背景色；無色可取消。勾選欄未確認不代表否。',
'field-color-selected':'色塊改變後回到欄位管理，按套用欄位設定。此示範只改備註背景色。',
'field-color-result':'重新查 HNO3，可看到備註顏色已套用，原始文字沒有改動。',
'field-values':'這裡是刪除指定內容，不是隱藏欄位。先核對目前選項；刪除後立即儲存。',
'photo-selection':'先選欄位與項目，再從系統選檔視窗選照片。選檔會立即儲存；核對後關閉。',
'photo-actions':'單張刪除與清除全部不同，先核對影像所屬項目並備份。',
'image-viewer':'縮放只改瀏覽倍率。確認內容後按右上關閉，不改資料或圖片原檔。'
}
rules=[]; seen=set(); count=0
def figure(num,d,j,e):
    global count
    count+=1; name=e['filename']; w,h=e['width'],e['height']; id=f'{d}-{num:02}-{j:02}'
    marks=e['marks']
    labels=[m['control'] for m in marks]
    assert len(labels)==len(set(labels)) and labels
    title=html.escape('、'.join(labels))
    instruction='；'.join(f'{k} {actions.get(label,label)}' for k,label in enumerate(labels,1))
    next_step=next_steps[e['state']]
    # The instruction band is part of the annotated visual, but remains
    # outside the immutable source pixels: no text/controls are obscured.
    out=f'<figure class="shot-panel" data-figure="{id}" data-device="{d}"><div class="shot-annotated"><div class="shot-instruction">{html.escape(instruction)}</div><div class="capture" data-crop="0,0,{w},{h}" data-source="{w},{h}"><img src="assets/{name}" alt="{title}">'
    rules.append(f'[data-figure="{id}"] .capture{{--crop-width:{w}px;--crop-ratio:{w}/{h}}}\n[data-figure="{id}"] .capture img{{width:100%;left:0%;top:0%}}')
    badges=badge_positions(assets/name,[m['rect'] for m in marks])
    for k,m in enumerate(marks,1):
        x,y,rw,rh=m['rect']
        assert x>=0 and y>=0 and x+rw<=w and y+rh<=h
        (bx,by,bw,bh),(lx,ly,lw,lh)=badges[k-1]
        out+=f'<span class="red-box" data-control="{html.escape(m["control"])}" data-rect="{x},{y},{rw},{rh}" data-number="{k}" data-badge="{bx},{by},{bw},{bh}" data-leader="{lx},{ly},{lw},{lh}" aria-hidden="true"'+'></span>'
        rules.append(f'[data-figure="{id}"] .red-box:nth-of-type({k}){{left:{x/w*100:.6f}%;top:{y/h*100:.6f}%;width:{rw/w*100:.6f}%;height:{rh/h*100:.6f}%;--badge-x:{(bx-x)/rw*100:.6f}%;--badge-y:{(by-y)/rh*100:.6f}%;--badge-w:{bw/rw*100:.6f}%;--badge-h:{bh/rh*100:.6f}%;--badge-font:{12/w*100:.6f}cqw;--leader-x:{(lx-x)/rw*100:.6f}%;--leader-y:{(ly-y)/rh*100:.6f}%;--leader-w:{lw/rw*100:.6f}%;--leader-h:{lh/rh*100:.6f}%}}')
    out+='</div></div><figcaption><p class="shot-next">'+html.escape(next_step)+'</p></figcaption></figure>'
    return out
def panel(num,d,panel):
    entries=[v for v in meta[d]['records'] if v['state'] in states[num]]
    assert entries
    for e in entries:
        assert e['filename'] not in seen;seen.add(e['filename'])
    heading=panel[:panel.index('</h4>')+5]
    return heading+''.join(figure(num,d,k,e) for k,e in enumerate(entries,1))+'</div>'
def rewrite(match):
    num=next(counter); s=match.group(0)
    for d in ('desktop','mobile'):
        regex=rf'<div class="device-panel" data-guide-device="{d}">.*?</figure></div>'
        s,n=re.subn(regex,lambda m:panel(num,d,m.group(0)),s,flags=re.S);assert n==1,(num,d)
    return s
counter=iter(range(1,9))
source=re.sub(r'<section class="sop-step">.*?</section>',rewrite,source,flags=re.S)
source=source.replace('紅框只標示當步驟的實際操作位置。局部畫面直接顯示於手機寬度；原始合成截圖未改動，可另開完整原圖。','同一個實際操作畫面集中標示相關控制；依紅框編號和下方說明操作。電腦與手機畫面均直接顯示，不需另開圖片。')
assert '查看完整原始截圖' not in source and len(seen)==sum(len(v['records']) for v in meta.values())
guide.write_text(source);css.write_text(style+'\n.red-box[data-plain="true"]::before,.red-box[data-plain="true"]::after{display:none!important}\n'+'\n'.join(rules)+'\n')
print('context figures',count)
