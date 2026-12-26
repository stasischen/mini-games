# 狂飆福爾摩沙繁中字表

2026-12-26 授權本機工程。來源 formosa-rush 分支 codex/i18n-20261226，公開副本 mini-games 分支 codex/i18n-rush-20261226。保留繁中、玩法、存檔鍵、車輛和成績，不翻譯、不發布。Godot §11 本次只涉及介面文字與資料分離，未移植引擎。

來源提交後用 `tools/sync-formosa-rush.sh` 同步。只取提交內容，先核對共用底座，再改入口路徑、帶入字表及測試場景、保留 SOURCE 與離線註冊。未載入 score-client。sw.js 只補賽車字表，合批時統一換版。開發頁 dev.html、stage.html 只補共用模組需要的載入，保留開發工具與 stage-test.js 的測試內容，三者均不發布。

## 驗收

- 來源跑四站單場、環島、計時與幽靈車、澎湖、生涯、頒獎、選單、觸控、駕駛輔助及畫質調節測試。
- 公開副本執行 `node tools/i18n-check.mjs formosa-rush`，對照 origin/main 的直橫畫面。用輕鬆模式實際開完比賽，保留遊戲自行判定的名次與解鎖。逐字招牌需按原圖順序檢視完整括號。
- 舊版贏得台北金牌後以藍鵲跑九份計時，新版讀回七筆儲存資料及 706 筆幽靈車軌跡。另驗證英文網址、瀏覽器偏好、離線重開完賽、排行榜全套及兩邊的 git diff --check。
- 370 個頂層鍵。26 個逐項例外包含 15 個非 canvas 的 aria-label 繁中預設、6 個字型探測、5 個 DEC 內部標記。24 張程式繪製的文字貼圖已比對繁中並檢查 qps。遊戲內未見烤字，入口封面 assets/covers/formosa-rush.webp 的牌樓、車牌及賽況在圖片內，留待封面工作處理。

## 本機實測（2026-12-27）

- Playwright 1.65.2，來源跑完 10 組測試。Mac 使用 Metal 重跑瀏覽器測試，四站單場完賽皆為 results、nan 為 0。環島 32 分奪冠，另驗計時紀錄與 696 筆幽靈車資料。
- 靜態掃描 36 檔、未核准字串 0。固定亂數、時間與 2D 貼圖繪製方式，讓半透明面板獨立合成。390×844、844×390 各 14 張 PNG 與 origin/main 逐檔相同。另只隱藏 3D 背景，28 組介面截圖、文字、無障礙標籤及儀表也一致。qps 兩方向各使用 307 個鍵，DOM 遺漏 0，直排招牌逐字繪製的片段已對照完整貼圖。
- en-US 及 ?lang=en 均使用繁中，線上主控台錯誤 0。離線快取含 37 個賽車網址。斷網重開後跑完台北並拿到金牌，三個外部 Google 字型分片因離線未下載，瀏覽器使用替代字型。

## 英文版需按情境改寫的鍵

- boot.tips（垃圾車、修車單、大杯氮氣）、help.drift、help.boost、help.tea、touch.hint、race.refill、race.boost、sign.tea、sign.slogan（珍奶集氣、半糖少冰）。
- car.taxi.name、car.taxi.desc、car.truck.name、car.truck.desc、car.magpie.desc、car.floral.desc、race.drivers（小黃、運將、跳表、小發財、長尾山娘、阿嬤花布、選手綽號）。
- taipei.cheer、taipei.taxi、truck.cabbage、taxi.luck、taxi.private、taxi.team、taxi.fare、taxi.hero、paint.pork、paint.hero、paint.stirFry、paint.fare（口號、攤販與車身廣告）。
- sign.shops（兩地小吃與店名）、sign.highway（牌樓由右向左）、road.scooter、road.turn（機車待轉）、penghu.coupletLeft、penghu.coupletRight（春聯）。英文上圖時另驗直排和招牌空間。
