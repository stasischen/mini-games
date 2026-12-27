工作類型：工程（遊戲邏輯）

# 24 款遊戲共用網頁與 App 版本

只有 App 提供 `window.cabinetHost` 時，標題才顯示「回大廳」，文字取自 `lobbyLabel`，點擊呼叫 `exit()`。遊戲中只保留原有暫停入口。暫停與結算沿用遊戲內的返回路徑，缺少按鈕時用 `menuLabel`。學期末的局內房子圖示只在 App 隱藏。

畫面背景與遮罩鋪滿，按鈕和文字避開安全區，收到 `cabinetinsets` 時重新定位。`cabinetGame.state()` 回報標題、遊戲中、暫停或結算，覆蓋頁沿用底下的狀態。支援暫停的遊戲只在遊戲中接受 `pause()`。恐龍法官由 App 提供暫停頁。

沒有 `cabinetHost` 時網頁完全不變。以 `origin/main` 為基準，固定時間和亂數，逐像素比對直橫截圖，核對按鈕、操作結果、儲存、計分和網路請求。請求網址只略過資源版號參數 `v`。測試只連本機。

## 適用遊戲

- 半糖去冰及共用框架：ice-cream-stacker、mario-like、rhythm-memory、pet-care、piano、garden、clown-catch、racing、memory-flip、neon-racer、tower-defense、breakout、block-grid、bubble-pop。
- 個別畫布：sea-survivor、garbage-truck、typhoon-delivery、pigeon-street、night-shift。
- 網頁按鈕：dragon-king-shrimp、xiaxia-live、giant-cat、survivor、dinosaur-judge。

## 驗收

每款執行 `node tools/i18n-check.mjs <代號> --cabinet`。測試中英文大廳按鈕、三種直向尺寸和橫向尺寸、安全區變更、返回與退出次數。另開學期末的練習及預覽頁。執行 `node games/survivor/tools/test.cjs --layout` 和 `git diff --check`。版號與離線快取統一使用 20261227e。

首頁、汪汪、辦桌及 formosa-rush 沿用主線英文版。Godot §11 本次只調整網頁與 App 的導覽及安全區，沒有新增遊戲機制、素材或編輯器欄位。
