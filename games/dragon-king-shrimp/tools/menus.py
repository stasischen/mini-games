# 選單版面：沒有瀏覽器也能看。把遊戲畫面墊在下面，用 weasyprint 照 CSS 排一次。python3 tools/menus.py 截圖資料夾 輸出.png
import re,sys,subprocess,os
from weasyprint import HTML
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); html=open(R+'/index.html',encoding='utf8').read(); css=open(R+'/game.css',encoding='utf8').read()
# WeasyPrint does not run the page's inline apply().
import json
from html import escape
keys = re.findall(r'data-i18n="([^"]+)"', html)
lookup = "require('./tools/words.cjs')(); console.log(JSON.stringify(process.argv.slice(1).map(k => MGI18N.t(k))))"
words = dict(zip(keys, json.loads(subprocess.check_output(['node', '-e', lookup, *keys], cwd=R))))
html = re.sub(r'(<[^>]+data-i18n="([^"]+)"[^>]*>)(?=</)', lambda m: m[1] + escape(words[m[2]]) if 'data-i18n-attr' not in m[1] else m[1], html)
bg,out=sys.argv[1],sys.argv[2]
land=re.search(r'@media \(orientation: landscape\).*?\{(.*)\n\}\n@media \(prefers',css,re.S); base=css.replace(land.group(0),'@media (prefers')
def page(show,w,h,img,fill):
    b=re.sub(r'<script[\s\S]*?</script>','',html); body=re.search(r'<body>([\s\S]*)</body>',b).group(1); body=re.sub(r'<canvas[^>]*></canvas>','',body)
    for i in ['title','menu','result','load','err']:   # 每一塊都從行首的 <div id=…> 到下一個空行或下一塊
        if i!=show: body=re.sub(r'(?ms)^<div id="%s".*?(?=^\s*$|^<div id=|^<script|\Z)'%i,'',body)
    body=body.replace(' hidden','')
    body=re.sub(r'<button id="pause"[\s\S]*?</button>','' if show in('title','result','load') else r'\g<0>',body)
    for k,v in fill.items(): body=re.sub(r'(<[a-z0-9]+[^>]*id="%s"[^>]*>)[^<]*(</)'%k,lambda m:m.group(1)+v+m.group(2),body)
    c=base+(land.group(1) if w>h else ''); c=re.sub(r'env\([a-z-]+, 0px\)','0px',c); c=c.replace('font/shrimp.woff2','file://'+os.path.abspath(R+'/font/shrimp.woff2'));
    # weasyprint 不認得的：-webkit-text-stroke、min()/clamp()、inset
    c=c.replace('min(420px, 100%)','420px' if w>460 else '100%').replace('min(360px, 100%)','%dpx'%min(360,w-32)).replace('min(340px, 100%)','%dpx'%min(340,w-32)).replace('min(560px, 100%)','560px').replace('min(330px, 100%)','330px').replace('clamp(60px, 19vw, 96px)','%dpx'%max(60,min(96,w*.19))); c=c.replace('inset: 0;','top:0;left:0;width:%dpx;height:%dpx;'%(w,h))
    H=f'<html><head><meta charset=utf-8><style>@page{{size:{w}px {h}px;margin:0;background:url(file://{os.path.abspath(img)});background-size:{w}px {h}px}} {c} html,body{{background:none!important}}</style></head><body>{body}</body></html>'
    if os.environ.get('DUMP'): open('/tmp/dragon-shots/dump.html','w').write(H)
    f=f'/tmp/dragon-shots/_m_{show}_{w}_{fill.get("mh","")and len(fill.get("mh"))}'; HTML(string=H).write_pdf(f+'.pdf'); subprocess.run(['pdftoppm','-r','96','-singlefile','-png',f+'.pdf',f],check=True); return f+'.png'
SEG=lambda L,k:''.join(f'<button aria-pressed="{"true" if i==k else "false"}">{x}</button>' for i,x in enumerate(L))
lv={'lv':SEG(['輕鬆','普通','硬拚'],1)}; ql={'ql':SEG(['自動','最細','順一點'],0)}
rs={'rl':'普通','rg':'龍王認證','rp':'牠說下次讓你先甩','rd':''.join(f'<dt>{a}</dt><dd>{b}</dd>' for a,b in [('釣了多久','2 分 06 秒，新紀錄'),('斷掉的線','3 條'),('被撞被咬','2 次'),('放線放得剛好','7 次'),('路上撈到的蝦','5 隻'),('重來','2 次')])+'<dt class="sum">總共 550 元</dt><dd class="sum">龍王付</dd>'}
F=[]
for w,h,d in [(390,844,'p'),(320,568,'s'),(844,390,'l')]:
    g=f'{bg}/{d}'; F+=[page('title',w,h,g+'-title.jpg',lv),page('menu',w,h,g+'-play.jpg',{**ql,'mh':'先喝口茶','mp':''}),page('menu',w,h,g+'-lose.jpg',{'mh':'線用完了，換一條','mp':'障礙中間都有空位，\n往空的那邊拖。','m1':'從第 2 關再來','opts':''}),page('result',w,h,g+'-result.jpg',rs)]
print('\n'.join(F))
