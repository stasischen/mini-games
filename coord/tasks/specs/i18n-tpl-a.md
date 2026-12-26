# 七款畫布遊戲抽出繁中文字

在 i18n-core 的底座上處理 block-grid、bubble-pop、clown-catch、garden、ice-cream-stacker、mario-like、memory-flip。各款只載入繁中，保留 HTML 的標題、描述、安裝名稱及畫布標籤預設值。顯示文字與比對值、存檔鍵分開，玩法、分數與送分維持原樣。沒有 Godot 或共用資源版本變更。

每款執行 `node tools/i18n-check.mjs <遊戲代號>`，比對直橫畫面並檢視 qps。另驗舊存檔、英文偏好回退、離線重開、`node tools/score-all-test.mjs` 及 `git diff --check`。截圖及日誌留在本機。每款一筆提交，交主控驗收後送 Dot 審查。
