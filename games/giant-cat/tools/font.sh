# 把畫面會用到的字從免費字型（OFL，激燃體）裡切出來。字型來源：npm @fontsource/chiron-goround-tc
cd "$(dirname "$0")/.."; W=${W:-/tmp/giant-cat-font}; mkdir -p font $W; [ -d $W/package ] || (cd $W && npm pack @fontsource/chiron-goround-tc@6.0.0 >/dev/null 2>&1 && tar xzf fontsource-*.tgz)
python3 - "$W" <<'P'
import sys,glob,re,json,subprocess
from fontTools.ttLib import TTFont
from fontTools.merge import Merger
from fontTools import subset
W=sys.argv[1]; t=''.join(open(f,encoding='utf8').read() for f in ['index.html']+glob.glob('js/*.js')+glob.glob('lang/*.js'))
S={c for c in t if ord(c)>0x2e7f or 32<=ord(c)<127 or c in '…×'}|set('，。！？「」、：（）0123456789')
need=set(S); parts=[]
for f in sorted(glob.glob(W+'/package/files/*-900-normal.woff2')):
    F=TTFont(f); cm=F.getBestCmap(); u=[ord(c) for c in need if ord(c) in cm]
    if not u: continue
    o=subset.Options(); o.layout_features=[]; o.hinting=False; s=subset.Subsetter(o); s.populate(unicodes=u); s.subset(F); F.flavor=None; p=f'{W}/p{len(parts)}.ttf'; F.save(p); parts.append(p); need-={chr(x) for x in u}
print(len(S),'字，',len(parts),'塊，缺',''.join(sorted(need)))
M=Merger().merge(parts); M.flavor='woff2'; M.save('font/cat.woff2')
P
cp $W/package/LICENSE font/OFL.txt; ls -la font
