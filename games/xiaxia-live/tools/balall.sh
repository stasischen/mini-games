# 每個題材每種場次各跑一份，同時跑
cd $(dirname $0); B=$(mktemp -d); for s in ${S:-candy tea zap lion}; do for n in ${N:-0 6}; do timeout 100 node bal.mjs $s $n ${K:-1} > $B/$s$n.txt 2>&1 & done; done; wait; cat $B/*.txt | grep -v "^錯誤 0"
