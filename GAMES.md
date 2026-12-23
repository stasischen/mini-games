# 如何新增遊戲

新增遊戲前，建議先照 `GAME_WORKFLOW.md` 走一次「規劃 -> 範圍裁切 -> 程式 starter -> 測試 -> 美術素材 -> 分享」流程。這樣總監會先把想法說清楚，再開始產生程式。需要外部素材時，先看 `ASSETS.md`。

## 步驟

### 1. 在 `games/` 下建立遊戲資料夾

```
games/
├── ice-cream-stacker/      ← 半糖去冰（參考範例）
└── 你的遊戲名稱/
    ├── index.html           ← 遊戲本體
    ├── game.js              ← 遊戲程式
    ├── style.css            ← 遊戲樣式
    └── assets/              ← 遊戲圖片素材（需要時才建立）
```

第一版可以先不用圖片，等遊戲能玩之後再依照 `ASSETS.md` 把素材放進 `assets/`。避免直接引用外部圖片網址，因為網址可能失效或權限改變。

### 2. 在入口頁面加入卡片

編輯根目錄的 `index.html`，在 `<section class="game-grid">` 裡加入：

```html
<a class="game-card" href="games/你的遊戲名稱/">
  <img src="assets/covers/你的遊戲名稱.webp" width="480" height="300" alt="" loading="lazy" />
  <span class="game-title">遊戲中文名稱</span>
  <span class="game-desc">一句話介紹這個遊戲</span>
</a>
```

- 卡片放在「新遊戲準備中」那一格的前面，最後一排會自動補滿
- 封面是遊戲畫面截圖，480×300 的 webp，放在 `assets/covers/`，檔名跟遊戲資料夾一樣

### 3. Commit 並 Push

```bash
git add games/你的遊戲名稱/index.html games/你的遊戲名稱/game.js games/你的遊戲名稱/style.css assets/covers/你的遊戲名稱.webp index.html
git commit -m "新增遊戲：你的遊戲名稱"
git push origin codex/你的卡片id
```

離線不用另外設定：玩家打開過的遊戲，網站會自動存起來，下次沒網路也能玩。

上面只推工作分支；依 `AGENTS.md` 開 PR 並經獨立 session 審查，獲授權的審查員合併後，等待 GitHub Pages 部署成功並確認線上版本。不要直接 push main。

---

## 平板測試

打開 https://stasischen.github.io/mini-games/ 就可以玩了。
