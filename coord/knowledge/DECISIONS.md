# 決定紀錄

日期使用 UTC；只記錄 Erin 或家長已明確做出的決定，不替 Erin 猜答案。

## 2026-10-22

- Survivor 階段 0 建立協作規則與紀錄架構；暫不寫遊戲程式。（來源：`docs/survivor-game-plan.md`）
- 2026-10-22：家長指定 `survivor-stage-0-setup` 的風險等級為 `medium`。
- 2026-10-22：Erin 的設計單原話已收到並整理如下：遊戲名稱「小怪獸」；主角「水星人」，藍色、洋蔥形狀；第一種敵人「甲本」，長方形、發射國字；場景是教室；初始攻擊是發射水球；勝利條件是把甲本血條打完；最想看到小兵跟大魔王會合體。（來源：`coord/inbox/done/20261022T052950Z-erin-design-sheet.md`）
- 「小兵跟大魔王會合體」先記為 Erin 想看到的畫面；是否納入 Boss 階段玩法，之後由 Erin 和家長決定。
- 2026-10-22：家長回覆「我確認」，確認 §4 安全設定已完成並同意 `AGENTS.md` 協作規則；家長另指定階段 0 風險等級為 `medium`。
- 2026-10-22：Erin 決定主角使用血條（不是一顆顆愛心），血條長度約兩個食指；敵人「甲本」的移動速度中等偏快。家長補充「甲本」是作業本（長方形），不是甲蟲，依原字記錄。（來源：`coord/inbox/done/20261022T054921Z-erin-stage1.md`、`coord/inbox/done/20261022T054921Z-parent-notes.md`）
- 2026-10-22：家長決定每階段經審查通過並經家長同意後合併上線；首頁遊戲卡片標示「試玩中」。（來源：`coord/inbox/done/20261022T054921Z-parent-notes.md`）
- 2026-10-22：Erin 決定水球比角色小三分之一、藍色；經驗寶石橘色；甲本被打倒時蒸發。（來源：`coord/inbox/done/20261022T064651Z-erin-stage2.md`）
- 2026-10-22：家長轉述階段 3 先做升級三選一、打擊回饋與寶石磁鐵；升級效果先採收件匣列出的八張卡、每張最高 Lv5，全部滿級時給回血卡；Erin 專屬卡留待她設計。階段 4 路線為波次、波間寶石商店、漸增敵人與 Boss 波；階段 5 路線為武器進化和 Erin 設計角色。勝利條件仍待 Erin 決定。（來源：`coord/inbox/done/20261022T070615Z-parent-stage3.md`）
- 2026-10-22：Erin 設計升級卡「自動補血」，圖示 🩹；Lv1 每 8 秒回 1 點，每升一級回血間隔縮短約 20%，最高 Lv5，血量不超過最大值，回血時主角身上飄綠色「+1」。（來源：`coord/inbox/done/20261022T100619Z-erin-card.md`）
- 階段 4 的新敵人（名字、顏色、速度、血量）、Boss 名稱與外觀，以及撐多久獲勝，待 Erin 決定後再實作。（來源：`docs/survivor-game-plan.md` §5 階段 4）
- 2026-10-22：Erin 決定階段 4 要先撐過一波一波的計時，再把魔王血條打完才算贏；一般甲本沒有勝利血條，打倒只是普通敵人；魔王出場時畫面最上方顯示魔王血條。合體先做簡單版（小兵聚在一起、閃光後變成魔王），完整合體動畫之後再做。（來源：`coord/inbox/done/20261022T100912Z-erin-win.md`）

- 2026-10-22：Erin 決定階段 4 新敵人「乙本」血比甲本少、速度比甲本快；Boss 叫「老師」、外觀是老師、會發射文字；2 分鐘後出場。顏色由實作挑選以和甲本區分。（來源：`coord/inbox/done/20261022T104613Z-erin-stage4.md`）
- 2026-10-22：家長決定階段 5 加入遊戲內設定頁，從主選單或暫停時開啟；用適合 iPad 點選的滑桿調整主要玩法數值，存入 localStorage，並提供恢復預設。須待階段 4 完成後才製作。（來源：`coord/inbox/done/20261022T105159Z-parent-settings.md`）

## 2026-10-25

- 家長要求水星人外觀升級：保留 Erin 的藍色洋蔥設定，加入尖葉、深淺藍陰影亮點、大眼睛表情、深色外框，以及走路彈跳／搖晃和受傷表情；用程式或內建像素陣列繪製，保留 SPRITES 日後換 PNG 的機制。家長隨後要求開始製作；已在 `codex/survivor-hero-sprite` 實作內建像素圖，完成後交 Grok 審查，再由 Erin 試玩確認外觀。（來源：`coord/inbox/done/20261025T064946Z-parent-hero-sprite.md`、`coord/inbox/done/20261025T070546Z-parent-go-hero.md`）

- 家長要求階段 5b 優先進行：水球預設只直接命中一隻就消失並顯示小水花；穿透卡每級多穿一隻，外觀與命中提示需可辨識。依家長提供的建議數值製作較難的平衡初版（主角 80 血、敵人更多更快、老師 2400 血與三發文字、升級需求逐級 +2、自動補血 Lv1 每 12 秒），更新設定版本與離線快取。數值是否合適仍待 Erin 試玩；本次未加入可選的三檔難度。（來源：`coord/inbox/done/20261022T111615Z-parent-balance.md`、`coord/inbox/done/20261025T065956Z-parent-go-5b.md`；工程驗證與待試玩項目：`docs/survivor-stage-5b-validation.md`）

- 家長／Erin 要求「到第八級讓甲乙本發射國字」；依 Grok 轉述規格，Lv8 起甲乙本朝主角丟常見單字，乙本射得較少、錯開發射並限制數量，與老師詞句區分；升級時顯示「甲本開始丟字了！」，相關數值可調。實作初版為甲本至少隔 3 秒、乙本至少隔 5 秒，全體至少隔 0.65 秒，每字速度 110、傷害 8，小兵國字上限 12；這些為可調工程初值，難度仍待 Erin 試玩確認。（來源：`coord/inbox/done/20261025T071814Z-parent-enemy-shoot.md`；驗證：`docs/survivor-enemy-shoot-validation.md`）

- 家長試玩回饋「我觉得有一点難」，要求難度稍微降低、介於 5b 前後：主角 90 血／受傷保護 1 秒；甲本傷害 15、乙本 12；每 30 秒加速 5%、敵人上限 26、各波出怪間隔增加 15%；老師 2000 血、每秒三發扇形文字、每 6 秒召喚 1 隻；升級每級多需 1 顆寶石，自動補血 Lv1 每 10 秒，Lv8 國字傷害 6。數值留在 Erin 設定區，既有設定頁預設同步；設定鍵升 v3、保留最佳紀錄，資源版本 20261025d、sw 快取 v8。是否適合仍待 Erin 試玩。（來源：`coord/inbox/done/20261025T080523Z-parent-easier.md`；工程驗證：`docs/survivor-balance-2-validation.md`）

- 家長同意新增右下角「💨 衝刺」「🌀 技能」：普攻仍為自動水球；衝刺往操作方向或最後面向，初值 0.15 秒／3 倍速／短暫無敵／冷卻 2.5 秒；泡泡炸彈留在施放位置，約 0.6 秒後範圍傷害並擊退，冷卻 8 秒。支援左手搖桿＋右手按鈕、空白鍵衝刺／E 技能，Esc 暫停，直橫向與 safe-area、可關閉且只顯示一次的直向提示。傷害 100、範圍 110、擊退 55、衝刺按鈕 88px 為可調工程初值（技能按鈕為 88%，直向再縮為 85%）；所有新增數值可在設定頁調整，沿用 v3 設定補齊新欄位，保留已有設定與紀錄。資源版本 20261025e、sw 快取 v9。初值手感待 Erin 試玩。（來源：`coord/inbox/done/20261025T082112Z-parent-dash-skill.md`；工程驗證：`docs/survivor-dash-skill-validation.md`）
- 家長要求記下後續「黑帝斯式多線升級」路線，本卡不實作：4 個欄位（普攻／技能／衝刺／被動）、三條流派（暫稱水／風／雷，名稱與主題待 Erin 決定）、稀有度與重複卡強化、合體卡、打倒老師選傳說卡。分三步的工作拆分記於企劃 §9；後續各步開工與設計仍由 Erin／家長決定。

- 家長要求拿掉「橫著拿更好玩喔」提示，遊戲固定橫向：Android 安裝版在共用 manifest 指定 landscape；iOS／網頁直拿時整個遊戲容器順時針旋轉 90 度，搖桿位置轉回遊戲座標，safe-area 跟著換方向，動作按鈕維持橫向大小與遊戲右下角位置。刪除舊提示與顯示記憶邏輯（既有 localStorage 舊鍵不再讀寫）；經 Grok 指出後修正順時針旋轉的安全邊距為上←右、右←下、下←左、左←上；修正版資源版本 20261025g、sw 快取 v11。版面與操作手感待 Erin 實機試玩。（來源：`coord/inbox/done/20261025T083857Z-parent-landscape.md`；工程驗證：`docs/survivor-landscape-validation.md`）

- 家長要求維持全自動攻擊，只操作走位、衝刺與技能，不做手動瞄準或換彈；重點是每場體驗變化大。已建立 `survivor-build-variety` 待辦卡，依賴 `survivor-landscape`，待合併後由 erin-watch 開新分支製作。本卡先做四欄位（普攻／技能／衝刺／被動）與三條流派（暫名 🌊水／🌪️風／⚡雷，之後由 Erin 改名），各 4～5 張卡、顏色邊框區分；三選一盡量跨流派，首張流派卡就改變對應欄位行為，讓前幾次選擇形成不同玩法。後續分步加入稀有度與重複強化、標示條件的合體卡、角色與自動武器選擇、隨機教室事件與 Boss 前精英、打倒老師後傳說卡與 ⭐ 局外解鎖；角色特色由 Erin 設計，具體路線見企劃 §9。這些功能尚未實作。（來源：`coord/inbox/done/20261025T084309Z-parent-variety.md`）

- `survivor-build-variety` 依家長已核可的 §9 步驟 1 製作試玩初版：四欄顯示、三流派各四卡、跨流派選卡與混搭；以既有自動補血／寶石磁鐵／泡泡護盾分別作水／風／雷被動，另加九張首選即生效的普攻／技能／衝刺行為卡。效果與數值是可調工程初值，尚待 Grok 審查及 Erin 試玩，不視為 Erin 已確認新名稱或平衡；未加入後續步驟 2～5。資源版本 20261025h、sw 快取 v12；驗證與待試玩項目見 `docs/survivor-build-variety-validation.md`。（依據：`coord/inbox/done/20261025T084309Z-parent-variety.md`）

- 家長要求跟隨鏡頭、約 3×3 畫面的固定地圖、可見邊界及地磚，以及以 visualViewport／safe-area 修正直拿旋轉後按鈕被切掉的問題；已在 `survivor-camera-map` 製作。鏡頭一般置中、邊緣停止捲動；技能與衝刺右下並排、搖桿左側、HUD 精簡上方。工程測試通過，瀏覽器及實機仍待驗證；地圖大小與手感留待 Erin 試玩確認。來源：`coord/inbox/done/20261025T092439Z-parent-camera-map.md`；驗證：`docs/survivor-camera-map-validation.md`。

- 家長回饋「完全沒看到老師 老師就被打倒了」，要求普攻與所有卡片效果只攻擊主角周圍可見範圍、限制連鎖距離、加上畫面外老師／菁英的方向標示及老師出場提示。`survivor-boss-range` 已製作試玩初版，既有遊戲沒有菁英怪，未新增種類；攻擊半徑 720 為可調工程初值，老師血量與生成距離是否需調整待 Erin 試玩。來源：`coord/inbox/done/20261025T095455Z-parent-boss-range.md`；工程驗證：`docs/survivor-boss-range-validation.md`。

- 家長要求「老師的技能可以再多變一點 要讓玩家有壓迫感」；依 Grok 轉述規格，`survivor-boss-moves` 保留國字並新增粉筆、衝撞、考卷雨、點名、召喚與留缺口的罰站圈，招式先預警、血量 66%／33% 轉階段及隨機不連續重複出招。已完成工程初版與測試；0.9 秒預警、12 傷害及三階段節奏均為可調初值，待 Grok 審查、Erin 試玩確認壓迫感與公平性，不視為已確認平衡。資源版本 20261025n、sw 快取 v18。來源：`coord/inbox/done/20261025T100316Z-parent-boss-moves.md`；驗證與待試玩：`docs/survivor-boss-moves-validation.md`。

- 家長要求 Maker 形式，這次先不做美術與關卡編輯，先讓小朋友自訂技能樹、怪物種類／技能及老師招式；資料只存本機，保留波次資料位置。`survivor-maker-data` 已製作資料檔、Maker 和安全驗證，原有配方保留相容並加入九種可組合通用積木；預設作品通過重構前 153 組玩法快照與既有測試。資源版本 20261025o、sw 快取 v19。實際操作和難度尚待 Grok 審查及 Erin／家長試玩；未代替 Erin 決定新設計。來源：`coord/inbox/done/20261025T103151Z-parent-maker-data.md`；驗證及工程限制：`docs/survivor-maker-data-validation.md`。

- 家長回饋「這樣很怪 可以跟遊戲介面整合嗎？」；依指定範圍將 Maker 搬進遊戲橫向容器，使用深色像素面板、卡片樹、怪物預覽、老師招式卡及觸控數值控制，保留作品格式和驗證，試玩勝敗回設計室。資源版本 20261025p、sw v20；11 組工程測試通過，瀏覽器／實機版面因沙盒限制尚待驗證，介面手感仍由 Erin 試玩確認。來源：`coord/inbox/done/20261025T105623Z-parent-maker-ingame.md`；驗證：`docs/survivor-maker-ingame-validation.md`。

- 2026-10-25 家長要求遊戲與 Maker 的 emoji 改為共用程式點陣圖示、每張預設卡不同，Maker 用圖示集挑選並自動對應舊作品。來源：`coord/inbox/done/20261025T110552Z-parent-pixel-icons.md`。

- 家長指定怪物採甜點與森林混合風：本卡僅換現有怪物外觀、不新增行為，保留老師及教室／操場；Maker 以 sprite id 挑造型，舊作品需能載入。已製作 13 種可選像素造型，甲本／乙本依既有遠程攻擊換為小熊軟糖／蒲公英，其他對應行為只記備忘。主題混搭感與造型手感待 Grok 審查、Erin 試玩；Chrome 版面驗證因啟動 SIGABRT 待補跑。來源：`coord/inbox/done/20261025T144455Z-parent-cute-monsters.md`；驗證：`docs/survivor-cute-monsters-validation.md`。

- 2026-10-25：家長指定音效與暫時背景音樂一起實作：使用本地 MIT ZzFX 合成音效、Web Audio 合成關卡／老師戰兩段暫時循環、音樂與音效分開的圓形像素開關，展示與測試靜音。日後再換 Erin 的 BeepBox 作品；旋律與音量喜好留待試玩。（來源：`coord/inbox/done/20261025T151216Z-parent-audio.md`）

- 家長要求兩個森林降低飽和與對比、縮減裝飾並保留無縫拼接，技能展示共用安靜地面、角色加可關閉的一像素深色外框。`survivor-bg-calm` 已製作三色大地磚與資料化裝飾密度初版，版本 20261026a；視覺喜好待 Erin 試玩，Chrome --layout 啟動 SIGABRT 待補驗證。來源：`coord/inbox/done/20261025T155924Z-parent-bg-calm.md`；驗證：`docs/survivor-bg-calm-validation.md`。

- 2026-10-26：依家長要求將配樂延長為三首 60–90 秒的 Web Audio chiptune，分別對應糖果森林、餅乾森林與老師戰，加入完整曲式、分層編曲和一秒交叉淡入淡出；保留音效、開關、展示靜音與 BeepBox 替換路徑。暫停／升級後續播曲中位置，曲調與音量喜好待 Erin 試聽。（來源：`coord/inbox/done/20261025T160825Z-parent-music-polish.md`）

## 老師戰安全圈（2026-10-26，待試玩）

家長原話與規格見 `coord/inbox/done/20261025T162916Z-parent-boss-zone.md`：「我想到boss戰可以像荒野亂鬥大逃殺一樣 慢慢把能移動的範圍縮小」「衝刺改進和老師縮圈都做」。本卡依此實作三階段縮圈、紫霧、溫和扣血與減速、回安全區指示及 Maker 設定；工程初值及驗證限制記於 `docs/survivor-boss-zone-validation.md`，等待 Grok 審查與 Erin 試玩，尚未核准上線。

- 2026-10-26：家長確認深度路線圖，以「以撒約 30% 的層次感」為目標，製作順序為起始選擇 → 標籤和連攜 → 前 20 張改變機制的卡 → 第二把武器 → 解鎖和收藏圖鑑；十項長期目標記於計畫 §12。本卡只寫文件，具體設計仍由 Erin 與家長決定。來源：`coord/inbox/done/20261025T181815Z-parent-depth-roadmap.md`。

- 2026-10-26：家長指定實作水／風／雷流派重新設計、起始三精靈、每局每流派五張普通／稀有卡池、傳說額外機率、同流派三張變身／五張終極、雙流派各兩張合體，以及水球依主流派變色；新增數值可在 Maker 調整。工程初版與限制見 `docs/survivor-school-redesign-validation.md`，尚待 Grok 審查及 Erin 試玩確認配色、變身與平衡。來源：`coord/inbox/done/20261025T183119Z-parent-school-redesign.md`。

- 2026-10-26：家長指定製作十種無流派、每局隨機抽入一部分的中立道具，含彈牆、爆爆糖、小鳥、金庫、分裂、磁鐵、王冠、幸運草、後射與餅乾；具體效果依原話，品質與數值可由 Maker 調整，水球保留依流派變色。初版每局五種及其餘工程初值待 Erin 試玩，驗證與移植對照見 `docs/survivor-neutral-items-validation.md`，不視為已核准上線。來源：`coord/inbox/done/20261025T184823Z-parent-neutral-items.md`。

- 2026-10-26：家長同意先記錄冰／火／糖三系規劃，沿用攻擊／技能／衝刺／被動與普通／稀有／傳說結構；後續製作順序為火 → 冰 → 糖，完成後六系每場抽三系。新增十二種雙流派配對加上現有三種共十五種，兩系各有兩張以上才會出現；土、毒、光、暗、音樂、時間僅列未來可能方向。本卡只寫文件，未實作；未指定細節留待 Erin 與家長確認。來源：`coord/inbox/done/20261025T185750Z-parent-ice-fire-sugar-plan.md`；完整規劃見 `docs/survivor-skill-backlog.md`「冰／火／糖 三系規劃（備忘，不實作）」。

- 2026-10-26：家長同意先記錄八種小怪行為、120 秒出怪時間軸、主題怪加隨機兩種、事件池抽兩種及高低波交替；共同規則為畫面外生成、攻擊有預警、全程保留沙包怪。只寫文件，未實作；事件抽選與時間軸等未定細節留待 Erin 與家長確認。來源：`coord/inbox/done/20261025T190155Z-parent-enemy-pacing-plan.md`；完整備忘見 `docs/survivor-skill-backlog.md`「小怪行為與出怪節奏（備忘，不實作）」。

- 2026-10-26：家長要求「先這樣做一版 之後再看會不會太密」，授權實作八種小怪行為、120 秒節奏、每關主題加隨機兩種與兩次抽選事件，數值由 Codex 先訂並可在 Maker 調整；明確允許果凍子體出現在死亡位置。初版範圍、工程初值、移植對照與待試玩事項見 `docs/survivor-enemy-pacing-build-validation.md`；不視為 Erin 已確認平衡或家長已核准上線。來源：`coord/inbox/done/20261026T014019Z-parent-enemy-pacing-build.md`。

- 2026-10-26：家長要求移除起始精靈選擇，改為開場選水球或棒棒糖錘，流派由升級取得的流派卡形成。依指定初值製作 0.7 秒／120 度／70 世界單位／1.6 倍傷害、每第四下全周、持錘減傷 15% 的近戰初版，數值可由 Maker 調整；卡片對應、未適用的彈牆／分裂及待試玩手感見 `docs/survivor-weapon-picker-melee-validation.md`。家長另指示這張卡的真實 Chrome `--layout` 交 Grok，Codex 只跑一般測試、不重試。尚待 Grok 審查及 Erin 試玩，未核准上線。（來源：`coord/inbox/done/20261026T020911Z-parent-weapon-picker-melee.md`、`coord/inbox/done/20261026T021322Z-grok-weapon-picker-melee-no-layout.md`）

- 2026-10-26：依家長要求製作從 Maker 進入的招式練習場，八招沿用目前作品與正式攻擊引擎，免傷走位、木頭假人、四種顏色時間軸與資料產生說明；調整滑桿後重建獨立場景。甜甜圈與跳跳糖仍沿用正式遊戲舊流程，時間軸明示零收招，未改玩法；老師招式與連躲挑戰屬可選，本次未加。測試全部通過，版面與觸控由 Grok 審查，Erin 尚未確認手感。來源：`coord/inbox/done/20261026T051137Z-parent-move-practice.md`；移植與驗證：`docs/survivor-move-practice-validation.md`。

- 2026-10-26：依家長同意的統一拼圖第 4 步，將三武器普通攻擊、連段重招、蓄力、獨立特殊招及衝刺斬整理成五部分可收合積木；舊作品載入轉換，保留原初值與戰鬥接合。回饋參數編輯留第 7 步，敵人遷移留第 5 步。來源：`coord/inbox/done/20261026T094145Z-parent-weapon-blocks.md`；驗證及待上手項目見 `docs/survivor-weapon-blocks-validation.md`，尚待 Grok 審查與 Erin 試玩，未核准上線。

- 2026-10-26：家長轉述「預警文字可以拿掉 看起來很怪」；四種波次事件移除文字橫幅，保留事件預警並以邊緣脈動與音效呈現，老師戰及其他必要文字保留。（來源：`coord/inbox/done/20261026T131537Z-parent-wave-warning-text.md`；驗證與待試玩：`docs/survivor-wave-warning-text-validation.md`）

## 2026-10-27：協作流程整理

- 家長確認公開協作紀錄仍用 Git 管理，私人原話／截圖／完整日誌與對話放本機；六卡正式來源統一為 coord/tasks，不再讀 /tmp 舊佇列。
- 家長決定測試全部在 Mac Studio，含 --layout；不新增 GitHub CI，保留 Pages 部署。
- 家長指定本對話為主控，負責獨立 session 派審、追蹤與交接；暫代審查在 GROKBOT 恢復後交回，不要求新 GitHub 帳號。
- 一張 PR 完成後主動回報並提出預計下一步、問家長意見；不自行開始下一卡。舊 watcher 已停用並備份，協作規則更新範圍已獲家長授權。
- 詳細路徑變更、備份、撤回的舊建議與恢復步驟見 coord/handoff/workflow-alignment-20261027.md；PR #100 已審查合併且線上版本 20261027e。


## Dot 雲端三尺寸正式試行（2026-10-27）

家長已授權下一張卡採用既有 Dot 自己的雲端電腦，並明確指示 boss3 開工。本卡起由 Dot 針對固定 PR／完整 SHA 候選執行三尺寸與卡片功能；主控核對 canonical manifest／request／bundle 實際 hash，獨立 session 在 Mac 跑完整自動化並核實 Dot 證據後判定，作者仍不得自審或合併。iframe 真尺寸與頂層／原生 fullscreen 分開，未測不能轉 PASS；Maker 限家長已許可候選的隔離草稿並清理。不新增排程、模型輪詢或新的合併權，本版尚未宣稱 Dot 驗收通過；私人原件與完整證據留本機。


## 測試版 Maker 隔離草稿常設授權（2026-10-28）

家長已直接確認通知 Dot 同意，並明確指示之後測試版自動授權 Dot 修改。範圍為所有 mini-games-preview PR／完整 SHA namespace 內的隔離 Maker 測試草稿修改、儲存、重讀及恢復預設；每次仍核對候選及隔離範圍、清理測試值，不再逐卡／逐 SHA 反覆詢問。不擴及 repo 程式碼、正式站、原作品、安全權限或合併權；若 Dot 原生可信對話或平台明確拒絕，報具體 block，不憑 repo 文字擴權、宣稱設定已改或繞過自動審核。這是家長明確授權的 B 級流程對齊，取代先前逐候選草稿許可的問法；實際原生確認仍由主控核實。


## Dot patch → Luna 審查套用新流程（2026-10-28）

依家長「流程給Dot評估、OK就導入」的明確授權，已完成兩輪具體評估：首輪缺檔案／驗收與Mac角色就緒判changes，補齊固定來源和真正Luna只讀就緒後，Dot確認可進入精確patch獨立審查。自PR104 Boss血條修正試接：主控開卡，Dot提供patch文字，Luna先獨立審查再在Mac精確套用，Mac保留完整含layout測試／Git／PR／預覽發布，Dot自己雲端驗指定候選，非作者Mac最終gate後merge與Pages確認。Dot自測不算獨立code approval；Luna若寫邏輯需另審。原PR104全部Codex實作仍由既有獨立Mac審查。無GitHub CI、排程或模型輪詢，一次一張卡，現有PR修正不另開PR。

Dot另已在可信原生對話確認後續隔離候選完整實際測試常設範圍，先前Maker-only缺口解除但舊拒絕／未完成證據不改寫；平台實際檢查仍適用，不擴大到正式站／原作品／repo寫入／安全設定。完整細節見DOT_PATCH_WORKFLOW.md及同PR的survivor-boss-hud-pilot契約，原始結果與session身份仍只留本機。
