# 選單版面：沒有瀏覽器也能看。把遊戲畫面墊在下面，用 weasyprint 照 CSS 排一次。python3 tools/menus.py 輸出資料夾 直的圖資料夾 橫的圖資料夾 [寬x高 ...]
import re,sys,subprocess,os,json
from weasyprint import HTML
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); html=re.sub(r'\n<script data-mg-fallback>[\s\S]*?</script>','',open(R+'/index.html',encoding='utf8').read()); css=open(R+'/game.css',encoding='utf8').read(); out=sys.argv[1]; os.makedirs(out,exist_ok=True)
W=json.loads(subprocess.check_output(['node','-e',"require('%s/tools/words.cjs')();const T=MGI18N;globalThis.G={};require('%s/js/words.js');console.log(JSON.stringify({m:G.MINE,w:G.WISH,s:G.STAMP,r:G.RANK,c:G.CREDIT,y:G.WHY,d:G.DOWN,i:Object.fromEntries([...new Set([...require('fs').readFileSync('%s/index.html','utf8').matchAll(/data-i18n=\"([^\"]+)/g)].map(m=>m[1]).concat(['pause.title','pause.resume','settings.done']))].map(k=>[k,T.get(k)]))}))"%((os.path.abspath(R),)*3)]))
html=re.sub(r'(<([a-z0-9]+)[^>]*\bdata-i18n="([^"]+)"(?! data-i18n-attr)[^>]*>)[^<]*(</\2>)',lambda m:m.group(1)+W['i'][m.group(3)]+m.group(4),html)
def media(w,h):
    c=css; res=''; i=0
    while True:
        m=re.search(r'@media ([^{]*)\{',c[i:])
        if not m: return res+c[i:]
        a=i+m.start(); b=i+m.end(); d=1; j=b
        while d: d+= (c[j]=='{')-(c[j]=='}'); j+=1
        q=m.group(1); ok='reduced' not in q and 'hover' not in q
        if 'orientation: landscape' in q: ok&=w>h
        if 'orientation: portrait' in q: ok&=w<=h
        for k,v in re.findall(r'(max|min)-height: ([\d.]+)px',q): ok&= h<=float(v) if k=='max' else h>=float(v)
        for k,v in re.findall(r'(max|min)-width: ([\d.]+)px',q): ok&= w<=float(v) if k=='max' else w>=float(v)
        res+=c[i:a]+(c[b:j-1] if ok else ''); i=j
def fix(c,w,h):
    c=re.sub(r'env\([a-z-]+, 0px\)','0px',c).replace('font/wish.woff2','file://'+os.path.abspath(R+'/font/wish.woff2'))
    c=c.replace('.panel { width: min(420px, 100%)','.panel { width: %dpx'%(min(420,w-36) if w<h else 350 if w>700 else 290)); c=re.sub(r'min\((\d+)px, 100%\)',lambda m:'%dpx'%min(int(m.group(1)),w-32),c); vw=lambda s:float(s[:-2])*(w if 'vw' in s else h)/100 if s[-2:] in('vw','vh') else float(s[:-2])
    c=re.sub(r'min\(([\d.]+px), ([\d.]+v[wh])\)',lambda m:'%.1fpx'%min(vw(m.group(1)),vw(m.group(2))),c); c=re.sub(r'clamp\(([\d.]+px), ([\d.]+v[wh]), ([\d.]+px)\)',lambda m:'%.1fpx'%max(vw(m.group(1)),min(vw(m.group(2)),vw(m.group(3)))),c)
    c=re.sub(r'animation: [^;}]*','',c); return re.sub(r'inset: 0;','top:0;left:0;width:%dpx;height:%dpx;'%(w,h),c)
def page(name,show,w,h,img,fill,hide=()):
    body=re.search(r'<body>([\s\S]*)</body>',re.sub(r'<script[\s\S]*?</script>','',html)).group(1); body=re.sub(r'<canvas[^>]*></canvas>','',body)
    for i in ['title','menu','pages','result','load','err']:
        if i!=show: body=re.sub(r'(?ms)^<div id="%s".*?(?=^\s*$|^<div id=|\Z)'%i,'',body)
    body=body.replace(' hidden',''); body=re.sub(r'<button id="pause"[\s\S]*?</button>','',body)
    for k in hide: body=re.sub(r'<([a-z]+)([^>]*id="%s")'%k,r'<\1 style="display:none"\2',body)
    for k,v in fill.items(): body=re.sub(r'(<[a-z0-9]+[^>]*id="%s"[^>]*>)[^<]*(</)'%k,lambda m:m.group(1)+v+m.group(2),body)
    H=f'<html><head><meta charset=utf-8><style>@page{{size:{w}px {h}px;margin:0;background:url(file://{os.path.abspath(img)});background-size:{w}px {h}px}} {fix(media(w,h),w,h)} html,body{{background:none!important}}</style></head><body>{body}</body></html>'
    f=f'{out}/{name}_{w}'; HTML(string=H).write_pdf(f+'.pdf'); subprocess.run(['pdftoppm','-r','96','-singlefile','-png',f+'.pdf',f],check=True); os.remove(f+'.pdf'); print(f+'.png')
SEG=lambda L,k:''.join(f'<button aria-pressed="{"true" if i==k else "false"}">{x}</button>' for i,x in enumerate(L))
li=lambda i:f'<li><span>{W["w"][i][0]}</span><i class="st s{W["w"][i][1]}">{W["s"][W["w"][i][1]]}</i><small>{W["w"][i][2]}</small></li>'
long=sorted(range(len(W['m'])),key=lambda i:-len(W['m'][i][0]))[:2]; ti={'tags':SEG([W['m'][0][0]]+[W['m'][i][0] for i in long],0),'lv':SEG(['散步','普通','逞強'],1),'cont':'從第 4 段「里長來回收」繼續'}; ql={'ql':SEG(['自動','最細','順一點'],0),'cr':W['c']}
rs={'rl':W['r'][2]['n']+'・普通','rs':W['s'][0],'rw':W['m'][long[0]][0],'rp':W['r'][2]['p'],'rd':''.join(li(i) for i in (0,7,20,33)),'rn':'幫 4 個人送到：核准 1，補件 2，退件 1'}
why=max(W['y'].values(),key=len)
for (w,h),d in [((w,h),sys.argv[2+(w>h)]) for w,h in ([tuple(map(int,x.split('x'))) for x in sys.argv[4:]] or [(390,844),(375,600),(360,640),(320,568),(844,390),(667,375),(640,360)])]:
    g=d; page('title','title',w,h,g+'/title.jpg',ti,()); page('pause','menu',w,h,g+'/1_120.jpg' if os.path.exists(g+'/1_120.jpg') else g+'/2_150.jpg',{**ql,'mh':'先飄在這裡','m1':'繼續飛'},('cr',)); page('set','menu',w,h,g+'/title.jpg',{**ql,'mh':'設定','m1':'好了'},('mb',)); page('down','menu',w,h,g+'/2_150.jpg',{'mh':W['d'][0],'mp':W['d'][1]+'\n\n'+why,'m1':'從第 3 段再飛'},('opts',)); page('book','pages',w,h,g+'/title.jpg',{'bn':'撿到 9 個，總共 60 個','bl':''.join(li(i) for i in range(9))}); page('result','result',w,h,g+'/5_end.jpg',rs)
