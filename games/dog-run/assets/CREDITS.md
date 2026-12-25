# 汪汪衝馬桶：素材來源

- 街景、路邊物件與貼圖（`assets/town.bin`、`assets/things.bin`、`assets/*.webp`）：沿用本站《垃圾車等等我》（`games/garbage-truck/`）為這個網站做的素材，不是外部下載的。
- 柴犬、女孩、食物和馬桶模型（`models/*.glb`）：為這個遊戲用 Blender 的 Python 腳本從基本形狀做出來的，腳本在 `tools/`（`common.py`、`dog.py`、`girl.py`、`props.py`）。沒有用外部模型。
- 其餘貼圖（馬路、珍奶河、水管、招牌字）和音效：遊戲執行時用程式畫出來、合成出來的。
- three.js r180（`lib/`，含 GLTFLoader、BufferGeometryUtils、RoomEnvironment）：MIT 授權，全文在 `lib/three-LICENSE.txt` 和 `index.html` 開頭。
- 字型：用裝置內建的字型，沒有附字型檔。
- 人物、店家和招牌都是虛構的。
