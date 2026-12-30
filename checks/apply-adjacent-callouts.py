from pathlib import Path
import re,runpy,json
root=Path(__file__).resolve().parents[1];sop=root/'site/sop';p=sop/'index.html';s=p.read_text();plane=runpy.run_path(str(root/'checks/adjacent-callouts.py'))['plane'];results=[];rules=[]
def nums(v):return tuple(map(int,v.split(',')))
def transform(m):
 full=m[0];head,capture=m[1],m[2];name=re.search(r'<img src="([^"]+)"',capture)[1];boxes=re.findall(r'data-rect="([^"]+)" data-number="([^"]+)" data-badge="([^"]+)" data-leader="([^"]+)"',capture)
 texts=[re.sub(r'^\d+ ','',q) for q in head.split('；')]
 if boxes:rects=[nums(a[0]) for a in boxes];extras=[nums(v) for a in boxes for v in a[2:] if any(nums(v))]
 elif 'native-picker-capture' in capture:
  rects=[nums(v) for v in re.findall(r'data-native-rect="([^"]+)"',capture)];extras=[]
 elif 'recycle-capture' in capture:
  j=json.loads((sop/name.replace('.png','.json')).read_text());rects=[tuple(round(r[k]) for k in ('x','y','width','height')) for r in j['rects'].values()];extras=[]
 else:raise ValueError(name)
 # Short labels at actual frame, full next-step explanation remains below.
 if name.endswith('native-backup-open.png'):texts=['找到備份資料夾']
 if name.endswith('native-backup-selected.png'):texts=['核對備份檔名','按 Open／開啟']
 assert len(rects)==len(texts),(name,rects,texts)
 style,sourceStyle,labels,rows,margin=plane(sop/name,rects,texts,extras)
 key=f'local-{len(results)+1}'
 rules.extend([f'[data-local-plane="{key}"]{{{style}}}',f'[data-local-plane="{key}"]>:first-child{{{sourceStyle}}}'])
 def local_label(m):
  number=m[1];rules.append(f'[data-local-plane="{key}"]>.local-red-action[data-number="{number}"]{{{m[2]}}}');return m[0].replace(' style="'+m[2]+'"','')
 labels=re.sub(r'<span class="local-red-action" data-number="([^"]+)"[^>]*? style="([^"]+)"',local_label,labels)
 results.append({'file':name,'rows':rows,'margin':margin})
 return f'<div class="local-callout-plane" data-local-plane="{key}">{capture}{labels}</div>'
s,n=re.subn(r'<div class="shot-instruction">([^<]+)</div>(<div class="(?:capture|native-picker-capture|recycle-capture)[^"]*"[^>]*>.*?</div>)',transform,s,flags=re.S)
assert n==48,n
p.write_text(s)
css=sop/'guide.css';v=css.read_text();v+='\n.local-callout-plane{position:relative;width:100%;margin:auto;container-type:inline-size;background:#fff;isolation:isolate}.local-callout-plane>.capture,.local-callout-plane>.native-picker-capture,.local-callout-plane>.recycle-capture{position:absolute;margin:0;max-width:none}.local-red-action{position:absolute;display:flex;align-items:center;color:#b70019;font-weight:800;line-height:1;white-space:nowrap;z-index:3;pointer-events:none;background:transparent}.local-red-action[data-mode="margin"]{background:white}.local-callout-plane .capture{overflow:hidden}.shot-annotated{max-width:100%}.recycle-visual.mobile{max-width:100%}\n';css.write_text(v+'\n'+'\n'.join(rules)+'\n')
(sop/'assets/adjacent-callout-receipt.json').write_text(json.dumps({'schema':'adjacent-source-control-v1','images':results},ensure_ascii=False,indent=2)+'\n')
print('screens',n,'labels',sum(len(x['rows']) for x in results),'margins',[(x['file'],x['margin']) for x in results if any(x['margin'])])
