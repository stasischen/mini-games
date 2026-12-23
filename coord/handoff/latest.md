# 目前交接

更新：2026-12-23。以前的交接見 [history-until-20261222.md](history-until-20261222.md)。

## 現在的樣子

- 網站「巷口電動間」已上線：https://stasischen.github.io/mini-games/ ，共 17 個遊戲。清單見 [GAMES_IDEAS.md](../../GAMES_IDEAS.md)。
- 公開 repo `stasischen/mini-games` 在 2026-12-18 從乾淨起點重建。更早的完整歷史與 PR 在私人的 `stasischen/mini-games-archive`。
- `games/survivor/version.json` 目前是 `20261223a`。

## 2026-12-22 到 12-23 做了什麼

依家長要求由雲端 Claude 製作並上線，紀錄在公開 repo 的 PR #1 到 #42。

- 新增《超商大夜班》，另外 15 個遊戲整個重做成台灣味主題，資料夾名稱和網址不變。《小怪獸》的玩法沒有動。
- 目錄頁換新：街景、遊戲畫面封面、手機兩欄。網站改名「巷口電動間」。
- 離線改成打開哪個遊戲才存哪個，不再一次下載全部。
- 目錄頁與各遊戲不寫設計署名，也不留原版。原版只在 git 紀錄裡。

## 還沒做或沒確認

- 《超商大夜班》地獄模式的難度等家長試玩。
- 15 個重做的遊戲只用手機大小的畫面測過，沒有真手機的測試紀錄，聲音也還沒確認。
- 《小怪獸》的 boss4、boss5 還沒上線，等家長指示，見 [任務索引](../tasks/README.md)。
- 封存 repo 裡有 4 個沒合併的 PR（#105、#114、#116、#117），都與主線衝突；要做就從新 repo 的 main 重做。

## 接手注意

- 規則看 [AGENTS.md](../../AGENTS.md)。Grok 已停用，審查由獨立 Codex session 負責。
- 本機 `~/Dev/projects/arcade` 的 origin 指向封存 repo，公開 repo 是 remote `public`。新工作從 `public/main` 開分支，不要把舊分支推到公開 repo（舊提交帶真實信箱）。
- 提交信箱用 10301436+stasischen@users.noreply.github.com。
