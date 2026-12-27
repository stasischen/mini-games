# 把畫面會用到的字從免費字型（OFL，激燃體）裡切出來。改了任何看得到的字都要重跑，不然新字會缺。
# 用法：bash tools/font.sh（字型來源 npm @fontsource/chiron-goround-tc，需要 python 的 fonttools、brotli）
cd "$(dirname "$0")/.."; W=${W:-/tmp/font}; mkdir -p font $W; [ -d $W/package ] || (cd $W && npm pack @fontsource/chiron-goround-tc@6.0.0 >/dev/null 2>&1 && tar xzf fontsource-*.tgz)
python3 -I - "$W" "${OUT:-font/table.woff2}" <<'P'
import sys,glob,os
from fontTools.ttLib import TTFont
from fontTools.merge import Merger
from fontTools import subset
W,O=sys.argv[1],sys.argv[2]; t=''.join(open(f,encoding='utf8').read() for f in ['index.html']+glob.glob('js/*.js')+glob.glob('lang/*.js'))
S={c for c in t if 0x2e7f<ord(c)<0xfb00 or 0xff00<ord(c)<0xffef or 32<=ord(c)<127 or c in '…×·%'}|set('，。！？「」、：（）0123456789')
need=set(S); parts=[]
for f in sorted(glob.glob(W+'/package/files/*-900-normal.woff2')):
    F=TTFont(f); cm=F.getBestCmap(); u=[ord(c) for c in need if ord(c) in cm]
    if not u: continue
    o=subset.Options(); o.layout_features=[]; o.hinting=False; s=subset.Subsetter(o); s.populate(unicodes=u); s.subset(F); F.flavor=None; p=f'{W}/p{len(parts)}.ttf'; F.save(p); parts.append(p); need-={chr(x) for x in u}
print(len(S),'字，缺',''.join(sorted(need)))
M=Merger().merge(parts); M.save(W+'/all.ttf'); M.flavor='woff2'; M.save(O)
P
cp $W/package/LICENSE font/OFL.txt; ls -la font
