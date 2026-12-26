# 換版時新舊頁面相容

從第一次提供語言檔前的版本取出舊頁面，用本機 Chrome 檢查首頁、頂樓不能加蓋、共用暱稱視窗。驗證舊頁面配新資源、新頁面配舊腳本、舊離線程式只在導覽失敗時回退的真實流程，以及完整更新後斷網重開。共用測試與其他遊戲的套用方式見 [I18N](../../../docs/I18N.md#換版時舊頁面相容)。

保留原有腳本順序、介面、玩法、存檔與分數，不改離線程式的行為或版號。Godot §11 本卡僅涉及網頁入口與資源載入，未改遊戲引擎。

## 本機驗證

修正前 Chrome 在導覽斷線後由舊 service worker 交回舊頁，網路取得新 game.js，出現 `MGI18N is not defined`。修正後依序執行下列測試。

- `node tools/i18n-mix-test.mjs breakout` 與 `home` 均通過 old-html、old-js、drop、fresh、offline，未發生頁面或主控台錯誤。drop 驗證舊頁確實來自 service worker，新資源由伺服器供應。首頁驗遊戲卡和圖檔，打磚塊驗發球、移動、暫停與繼續。另通過 score-only，確認舊頁與舊遊戲搭配新版排行榜能顯示繁中暱稱提示、按鈕與空值錯誤。
- `node tools/i18n-check.mjs home` 與 `breakout` 通過。直橫兩向首頁共 2 張、遊戲共 10 張與主分支一致，兩向舊存檔讀回一致。
- `node tools/score-all-test.mjs` 通過，289 次驗證、130 個本機榜單、未攔截請求 0。`node tools/test-lock-test.mjs` 全過。
- `node --import ./tools/test-lock.mjs games/survivor/tools/test.cjs --layout` 全過，含版本檢查。
- 另在隔離的 Chrome 測試中把文件範例套入 garden、banquet-turf、giant-cat、formosa-rush 的抽字版本，四款均從舊頁載入至標題。此項只驗範例，其他批次仍須逐款跑混搭。
