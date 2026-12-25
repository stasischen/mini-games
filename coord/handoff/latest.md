# 目前交接

更新：2026-12-24。以前的交接見 [history-until-20261222.md](history-until-20261222.md)。

## 現在的樣子

- 網站「巷口電動間」已上線：https://stasischen.github.io/mini-games/ ，共 21 個遊戲。清單見 [GAMES_IDEAS.md](../../GAMES_IDEAS.md)。
- 公開 repo `stasischen/mini-games` 在 2026-12-18 從乾淨起點重建。更早的完整歷史與 PR 在私人的 `stasischen/mini-games-archive`。
- `games/survivor/version.json` 目前是 `20261225f`。

## 2026-12-22 到 12-23 做了什麼

依家長要求由雲端 Claude 製作並上線，紀錄在公開 repo 的 PR #1 到 #42。

- 新增《超商大夜班》，另外 15 個遊戲整個重做成台灣味主題，資料夾名稱和網址不變。《小怪獸》的玩法沒有動。
- 目錄頁換新：街景、遊戲畫面封面、手機兩欄。網站改名「巷口電動間」。
- 離線改成打開哪個遊戲才存哪個，不再一次下載全部。
- 目錄頁與各遊戲不寫設計署名，也不留原版。原版只在 git 紀錄裡。

## 2026-12-24

- 新增 3D 遊戲《鴿子佔領騎樓》（`games/pigeon-street/`），依家長要求由雲端 Claude 製作並上線。單一網頁檔，內含 three.js 與 fflate（MIT，聲明在檔案開頭）。
- 新增 3D 遊戲《台風夜送貨》（`games/typhoon-delivery/`），依家長要求由雲端 Claude 製作並上線。單一網頁檔約 10 MB，內含 three.js、fflate（MIT）和兩套中文字型（SIL OFL），聲明在檔案開頭。
- 新增 3D 遊戲《恐龍法官》（`games/dinosaur-judge/`），依家長要求由雲端 Claude 製作並上線。單一網頁檔約 9 MB，內含 three.js、fflate（MIT）和兩套中文字型（SIL OFL），聲明在檔案開頭。人物和案件都是虛構的。
- 新增 3D 遊戲《垃圾車等等我》（`games/garbage-truck/`），依家長要求由雲端 Claude 製作並上線。單一網頁檔約 5 MB，內含 three.js、fflate（MIT）和兩套中文字型（SIL OFL），聲明在檔案開頭。人物、店家和招牌都是虛構的，配樂是公版的〈給愛麗絲〉。
- 《垃圾車等等我》繞圈路的地面字改掉：兩個迴圈只留「挖」「補」兩種大字輪流出現，迴圈前加橫幅「挖了又補　補了又挖」，拿掉路邊看不清的「機車慢慢等」。

## 還沒做或沒確認

- 《垃圾車等等我》只用程式自動試玩和看截圖，沒有真手機、順暢度和聲音的測試紀錄。
- 《恐龍法官》只用程式自動試玩和看截圖，沒有真手機、順暢度和聲音的測試紀錄。
- 《台風夜送貨》只用程式自動試玩和看截圖，沒有真手機、順暢度和聲音的測試紀錄。
- 《鴿子佔領騎樓》只用程式自動試玩和看截圖，沒有真手機、順暢度和聲音的測試紀錄。
- 《超商大夜班》地獄模式調過一輪：用模擬玩家試，原本第 3 層以上沒有一局過關，現在第 1 層約六成、之後逐層變難。真人感受仍等家長試玩。
- 《超商大夜班》加了暫停、輸給奧客可從那一波重打、手機橫拿時的提示，只用瀏覽器模擬測過。
- 15 個重做的遊戲只用手機大小的畫面測過，沒有真手機的測試紀錄，聲音也還沒確認。
- 《學期末再來拿》的 boss4 三隻新魔王已做好，等獨立審查，見 [說明](../../docs/survivor-boss-gallery-4.md)。boss5 三隻新魔王也做好了，接在 boss4 後面，等獨立審查，見 [說明](../../docs/survivor-boss-gallery-5.md)。
- 封存 repo 裡有 4 個沒合併的 PR（#105、#114、#116、#117），都與主線衝突；要做就從新 repo 的 main 重做。

## 接手注意

- 規則看 [AGENTS.md](../../AGENTS.md)。Grok 已停用，審查由獨立 Codex session 負責。
- 本機 `~/Dev/projects/arcade` 的 origin 指向封存 repo，公開 repo 是 remote `public`。新工作從 `public/main` 開分支，不要把舊分支推到公開 repo（舊提交帶真實信箱）。
- 提交信箱用 10301436+stasischen@users.noreply.github.com。
