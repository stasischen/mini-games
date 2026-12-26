# 把畫面會用到的字從免費字型（OFL，激燃體）裡切出來。字型來源：npm @fontsource/chiron-goround-tc
cd "${ROOT:-$(dirname "$0")/..}"; W=${W:-/tmp/dragon-font}; mkdir -p font $W; [ -d $W/package ] || (cd $W && npm pack @fontsource/chiron-goround-tc@6.0.0 >/dev/null 2>&1 && tar xzf fontsource-*.tgz)
python3 -I - "$W" <<'P'
import sys,glob,re,json,subprocess
from fontTools.ttLib import TTFont
from fontTools.merge import Merger
from fontTools import subset
W=sys.argv[1]; t=''.join(open(f,encoding='utf8').read() for f in ['index.html']+glob.glob('js/*.js')+glob.glob('lang/*.js'))
S={c for c in t if ord(c)>0x2e7f or 32<=ord(c)<127 or c in '…×'}|set('，。！？「」、：（）＋⋯×0123456789')
need=set(S); parts=[]
for f in sorted(glob.glob(W+'/package/files/*-900-normal.woff2')):
    F=TTFont(f); cm=F.getBestCmap(); u=[ord(c) for c in need if ord(c) in cm]
    if not u: continue
    o=subset.Options(); o.layout_features=[]; o.hinting=False; s=subset.Subsetter(o); s.populate(unicodes=u); s.subset(F); F.flavor=None; [F.__delitem__(q) for q in ('vmtx','vhea','VORG') if q in F]; p=f'{W}/p{len(parts)}.ttf'; F.save(p); parts.append(p); need-={chr(x) for x in u}
print(len(S),'字，',len(parts),'塊，缺',''.join(sorted(need)))
M=Merger().merge(parts); M.save(W+'/m.ttf'); M=TTFont(W+'/m.ttf',lazy=False); import copy; gf=M['glyf']; cm=M.getBestCmap(); hx=dict(M['hmtx'].metrics);
for a,b,w in [('！','!',640),('？','?',760),('，',',',620),('：',':',560),('；',';',560),('（','(',560),('）',')',560),('＋','+',760)]:
    if ord(a) in cm or ord(b) not in cm: continue
    n='fw%04X'%ord(a); g=copy.deepcopy(gf[cm[ord(b)]]); adv,lsb=hx[cm[ord(b)]]; d=0 if b in ',;:!)' else (w-adv)//2; d+=30 if b in ',;:!' else 0
    if hasattr(g,'coordinates'): g.coordinates.translate((d,0)); g.recalcBounds(gf)
    gf[n]=g; M['hmtx'][n]=(max(w,adv),lsb+d)
    for t in M['cmap'].tables:
        if t.isUnicode(): t.cmap[ord(a)]=n
M.flavor='woff2'; M.save('font/shrimp.woff2')
P
cp $W/package/LICENSE font/OFL.txt; ls -la font
