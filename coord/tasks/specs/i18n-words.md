# 五款 3D 遊戲的繁中文字表

本批包括 banquet-turf、dog-run、dragon-king-shrimp、giant-cat、xiaxia-live。各遊戲在 lang/zh-Hant.js 註冊繁中，沿用共用底座。保留分享預覽、搜尋摘要及畫布標籤的 HTML 預設文字。沒有新增翻譯、改分數、改存檔格式或變更送分條件。

原有台詞陣列保留順序。修理單依原物件名計數，飲料點播依原飲料名比對。翻譯時只改語言檔的顯示名稱。四款裁字腳本同時讀取 lang/*.js。這批都是網頁遊戲，沒有 Godot 專案或匯出設定。共用版本及離線清單由整合分支管理。

## 驗收

依 docs/I18N.md 安裝工具，逐款執行 `node tools/i18n-check.mjs <代號>`。從舊版實玩建立存檔，對照直橫截圖和 qps 字標記，重開新版核對讀到的舊值。再從 en-US 的乾淨瀏覽器驗證繁中回退及離線重開，執行 `node tools/score-all-test.mjs` 和 `git diff --check`。截圖與完整日誌留在本機。

- 辦桌從選場地、教學圈地、暫停設定玩到排名結算。各名次用同一張結算單。
- 汪汪測滑動與跳躍提示、夜市、肚子、火鍋、用力與結算。只有背景自動暫停，沒有失敗選單。
- 龍王與巨貓從難度選擇、教學、暫停、失敗重試玩到最後一關結算。
- 呷呷測設定、自由開台、選題、教學、直播、暫停、未達標、達標、包裹與選禮物。

## 英文化要先看情境的鍵

以下的陣列索引從 0 開始。物件成員以點標示。

### dog-run

- `sign.greeting`、`banner.cheer`、`banner.market` 用吃飽沒打招呼，營業時間是夜市老闆的玩笑。
- `banner.wedding`、`wedding.title`、`wedding.tip` 是鄰里在路上搭棚辦喜宴，阿土伯是長輩稱呼。
- `sign.chicken`、`sign.rice`、`sign.tofu`、`sign.cutlet`、`sign.snack`、`lunch` 都是街邊小吃或外帶餐點。
- `sign.boba`、`boba.title`、`boba.tip`、`bounce.chewy` 把珍奶裡的粉圓當彈跳墊。「Q」同時指口感和彈力。
- `sign.exit`、`pot.tip`、`exit.pot` 指從火鍋食材跳出鍋。 `grade.banana`、`grade.ice` 是形狀笑話。

### banquet-turf

- `title`、`TITLE`、`description`、`intro`、`start`、`announce.start`、`TUT.loop`、`LOOP`、`result`、`GRADES[1]` 以街頭宴席、開桌與總舖師串起圈地玩法。
- `level.easy`、`level.normal`、`level.hard` 分別是赴喜宴、互別苗頭、爭先恐後。 `venue.temple`、`venue.shower` 是廟前廣場和午後急雨。
- `ITEM_NAME.truck`、`ITEM_SAY.truck` 指熱鬧的電子花車與催音樂。 `ITEM_NAME.bus`、`ITEM_SAY.bus` 是進香團一車客人，`ITEM_NAME.ice`、`ice` 是請吃剉冰讓對手凍住。
- `foe.aunt`、`foe.chief`、`foe.rider`、`SAY.aunt`、`OUCH.aunt`、`SAY.chief` 涉及鄰里稱呼、菜尾打包、台語驚嘆和里長拜票。 `SAY.shrimp` 指釣蝦場的蝦肯吃餌。
- `SIGNS` 是虛構在地店名，特別留意半暝滷味、金爐香舖、包中文具、灶腳小炒。 `SAY.goose[2]`、`KILL[2]` 要保留諧音和擬聲的笑點。

## 圖片裡的字

dog-run 的 assets/t0_d.webp、t0_e.webp、t1_d.webp、t1_e.webp 有建築立面與發光招牌，包含「售」、「永遠最後三天」、「看你怎麼了診所」、「考不好沒關係補習班」、「珍珠奶茶沒珍珠」、「天公疼憨人」等。th_chair_a.webp 有椅子上的「有人」，th_pickup_a.webp 有「修理紗窗　紗門　換玻璃」。改語言檔無法改這些像素。程式另外繪製的直式招牌、橫幅、車牌及場景文字已列在語言檔。
