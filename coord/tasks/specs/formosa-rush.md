# 狂飆福爾摩沙發布副本

## 範圍

從 [stasischen/formosa-rush](https://github.com/stasischen/formosa-rush) 的 main 發布四條賽道到 `games/formosa-rush/`。首頁第一張卡片使用九份實機比賽截圖。原站和 `games/racing/` 保持原樣，不接排行榜。兩個站共用同源的 `formosa.*`、`rush.*` 存檔。

## 更新

在 mini-games 根目錄執行 `tools/sync-formosa-rush.sh <formosa-rush 資料夾>`。腳本只取來源 HEAD，會替換整個發布目錄，請在來源專案開發。首版來源為 `2451831d768eb1b482bdb1c3c0287cea488f965e`。

- 比對來源 `tools/build-site.sh` 產出，保留 Three.js 授權，排除測試賽道。另寫入 `SOURCE`，在 HTML 載入本站離線腳本，並清除兩個會讓 Git 檢查失敗的行尾空白。
- 檔案有增減時同步核對 `sw.js` 清單。更新共用快取版本後執行 `node games/survivor/tools/version.cjs --write`。Google Fonts 離線時沿用系統字型。
- 沿用來源的網頁遊戲與存檔，不涉及 Godot 專案或移植。

## 驗收

從首頁及直接網址進入，確認標題、單場競速、四條賽道與車速。橫向 740×360 檢查觸控操作。首次連線載入後斷網重開並開賽。確認無 404 或程式錯誤、其他遊戲無存檔鍵衝突，重跑同步後逐檔比對。
