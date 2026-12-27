# 完整協作流程（碰到才查）

2026-12-27 從 `AGENTS.md` 原文搬來，除了標題和一個連結路徑，字句沒有改。每次都用得到的規則在 [AGENTS.md](../AGENTS.md)；兩邊不同時以 AGENTS.md 為準。

本檔為目前有效流程，依家長截至 2026-10-28 的指示整理，之後的更新註明日期。舊卡與歷史交接裡的不同流程不再適用；遊戲規格仍依計畫、正式任務卡、`GAMES.md`、`GAME_WORKFLOW.md` 與 `ASSETS.md`。家長可隨時更新本檔。

## 2026-10-31 更新（與下文衝突時以本節為準）

- **依改動分流。** 下文的 Dot patch → Luna 套用 → Dot 雲端實測 → 非作者 gate 只用在「遊戲邏輯、資料、數值、權限」的改動。純美術／CSS／文案等可回復的視覺改動走「美術快車道」：一個實作者、家長看截圖驗收，見 `docs/ART_FAST_TRACK.md`。
- **卡住就問。** 同一張卡因同一原因 blocked 2 次，主控停下用三句白話問家長，不再加流程或規則繞過去。審查最多 2 輪，第 2 輪後只擋「跑不起來」或「會弄壞存檔／資料」。
- **規則有成本。** 新增角色、關卡或流程規則要家長同意，並說明能否刪掉一條舊的。
- **不再等跨專案 auto-resume。** agent-coord-kit v1（continuation／PR443）已凍結；總監不等它。跨 agent 交棒改用 `~/Dev/agent-coord-kit/v2`（本機留言板；Dot 經 exchange PR #2；試跑中，未開排程）。
- 全域守則與踩坑：`~/.codex/AGENTS.md`、`~/Dev/knowledge/20-pitfalls/索引.md`。

## 2026-12-23 更新

- Grok 已停用，不再等它恢復或交接。審查由獨立 Codex session 負責，審查代號改寫 `independent`；審查標準、合併授權與其他規則不變。
- 舊卡、舊審查紀錄與驗證文件裡的 Grok 是當時的歷史，不改寫，也不是待辦。

家長 2026-12-26 同意：從現在起，新遊戲的玩家可見文字一律放語言檔，不寫死在程式裡。做法見 [docs/I18N.md](I18N.md)，用 `tools/i18n-check.mjs` 檢查。

## 角色

- 主控 `codex`：開卡、固定來源與允許檔、安排並追蹤獨立 session，處理 Mac 分支／機械版本同步／完整測試／Git／PR／測試版發布及回報。從 PR104 血條小修起，新增邏輯由 Dot 提供 patch，不代寫後自批；既有 Codex 實作仍由非作者完整審查。
- 作者 `dot`：讀固定來源，交付綁 base／路徑／SHA256 的精確 patch 文字及誠實自查；不直接寫 repo、push、開 PR 或 merge。發布後用自己雲端電腦驗指定隔離候選，這是作者功能測試，不是獨立 code approval。
- 審查／套用 `luna`：不同 session 獨立審查 Dot 的精確 patch，再在 Mac 嚴格機械套用已通過內容；先檢查 base、allowlist、apply-check、pre/postimage。不得猜補 hunk 或自寫邏輯後自批；需改邏輯退回 Dot，新 patch 重審。實際角色失聯／base 漂移即停在原卡。
- 審查 `independent`：獨立 Codex session，審查 diff、Mac Studio 自動化測試、核實 Dot 雲端試玩證據、寫自己的審查紀錄；有問題交回實作者，不代寫待審程式。
- `claude`：只處理雙方無法解決的衝突或架構決定。
- `director`：遊戲總監，決定設計並試玩，可在家長旁修改程式、素材與數值；不當審查者、不自行開 AI 對話。
- `user`（家長）：決定範圍、風險與下一步，操作 AI、轉述原話、管理安全設定並授權上線。

獨立審查以不同 session 分工，不要求不同 GitHub 帳號。同一時間只有一個 session 修改工作目錄；交出 PR 後實作者停手，收到意見再接回。總監正在改的檔案先不碰。

## 公開與本機資料

`coord/` 留在 repo 並用 Git 管理，內容必須適合公開：

- `coord/tasks/<id>.json`：正式任務與狀態快照；完成狀態仍須核對 PR；`brief` 指向 `coord/tasks/specs/<id>.md` 或其他公開規格。
- `coord/reviews/<id>/<reviewer>.md`：被審 SHA、判定、測試、試玩、問題與重現方式。
- `coord/knowledge/`：決策、踩坑、環境與流程變更。
- `coord/handoff/latest.md`：目前卡、PR、SHA、版本、負責角色、結果與下一步；歷史摘要另檔保留。
- `coord/inbox/`：只放可公開的需求摘要；既有 `done/` 為歷史來源，新的私人原話不直接放進來。

Mac Studio 本機根目錄 `~/.local/share/arcade/`：`inbox/` 放私人原話、`logs/` 放完整日誌、`screenshots/` 放截圖、`history/` 放完整對話與舊暫存原件、`backups/` 放備份。這些資料不加入提交，也不是正式任務狀態來源。`/tmp/arcade-queue/` 已退役；正式任務以 repo 的卡片為準，其餘舊暫存原件只留本機備份，不自動新增待辦。

公開 repo 不寫總監的名字，也不記錄學校、年齡、照片、住址或私人對話。公開摘要只寫遊戲要求；私人原話完整留本機，不擅自改寫。不建立額外協調器 `lanes/`、`requests/`、`results/`、`approvals/`。文件裡的 `arcade` 是代稱（本機資料夾、舊服務、舊工作區的名稱），實際名稱看本機，不寫進 repo；提交訊息與分支名稱也一樣。

## 卡片與順序

卡片沿用計畫 §3.4 欄位，`dependsOn` 可省略。`id` 小寫英數與連字號；未完成卡的 `next` 必填，UTC 用 ISO 8601，`pr` 為數字或 null。等待另一卡用 `dependsOn`；等人回答才用 `blocked` 與 `waitingFor`。只更新自己的卡，交接更新 `state`、`next`、`updated`、`updatedBy`。

狀態：`todo` 排隊、`doing` 製作、`peer_review` 獨立審查、`review` 等家長／總監決定、`blocked` 等指定回答、`done` 已合併；若 Pages 未成功，交接另標上線待處理，不宣稱完成上線。

家長指定順序：hotfix → artv2 → weakpoint → boss3 → boss4 → boss5。前四張已完成，剩 boss4、boss5；正式 id 與分支見 `coord/tasks/README.md`。一次一張，前卡合併且主控回報後，仍等家長對下一步表示意見才開工。另行授權的流程維護不代表遊戲下一卡已開工。

`risk` 由家長決定；遊戲與一般文件預設 low，協作規則屬 B 級，須家長授權範圍；本輪流程整理已獲授權。範圍內要求直接處理並記錄；大改架構、超範圍或拖慢進度的點子先交家長與總監決定。

## 實作與 PR

1. 確認沒有別人的未提交修改，`git fetch origin`，從最新 `origin/main` 建 `codex/<卡片id>`（六卡指定別名見索引）。不直接切換／修改／push main，不 force-push，不做破壞性刪除。
2. 設 doing，依 coord/knowledge/DOT_PATCH_WORKFLOW.md 交 Dot 出 patch、Luna 審查後精確套用；PR104 試接契約見 coord/tasks/specs/survivor-boss-hud-pilot.md。新機制用共用 block、資料驅動且 Maker 可調；美術只經 art-manifest；每招有預警、普通敵人從畫面外生成。Boss 依卡從可見入口預警登場，召喚物依卡由 Boss 冒出。維持橫向全螢幕、圓形像素 HUD、前方蓄力攻擊。
3. 遊戲資源改版遞增 version.json，執行 `node games/survivor/tools/version.cjs --write` 同步 ?v= 與 sw.js。純流程／文件 PR 不改遊戲版本，交接註明原因；每卡記錄 Godot §11 適用項目與差距。
4. **所有測試在 Mac Studio 做**：`node games/survivor/tools/test.cjs --layout` 全 PASS，並跑 `git diff --check`。不新增或使用 GitHub CI 測試，保留既有 Pages 部署。可先跑相關案例排錯，push 前仍跑全套。完整日誌放本機，公開紀錄寫指令、版本、結果與對應 SHA。
5. 只 stage 指名檔案並檢查 staged diff，可提交公開 coord；不加入私人資料、日誌或截圖。不用 `git add .`、`git commit -a`，不自動收集整個工作目錄提交。任務訊息 `task: <id> <state>`；總監提交用 `director:`。
6. 全通過才 push 工作分支與 gh pr create，設 peer_review；交接寫 PR、完整 HEAD、版本、測試、試玩方式。建立 PR 遇到 502 等未知結果，先查該分支是否已有 PR。
7. 主控安排獨立審查，實作者停手。修改要求回 Dot 同卡修 patch、Luna 重審後同分支套用、Mac 全套測試、push 原 PR；不另開 PR、不自行 approve。PR104 保留既有非作者 Mac session 的整 PR 最終 gate，不以 Luna 只審血條取代早期全部 Codex 改動的審查。

## 審查與合併

- 審查員讀本檔、正式卡、PR、相關 docs 與交接，鎖定確切 SHA，在 Mac Studio 重跑全套含 --layout。從 survivor-boss-gallery-3 起，遊戲實際瀏覽器驗收由既有 Dot 自己的雲端電腦執行，在固定 PR／完整 source SHA 的公開候選預覽上，以 1024×461、740×360、1180×820 實際試玩及觸發卡片功能，確認無黑邊、HUD 無重疊；Mac 工程 smoke 不冒充 Dot 驗收。流程／文件 PR 檢查資料及連結、記錄遊戲未變，不冒稱驗收新遊戲機制。
- Dot 可使用已驗證的固定尺寸 iframe lab；必須記錄 frame 真實 innerWidth／innerHeight／DPR，與頂層 viewport、原生 Fullscreen API 狀態分開。外頁捲動分區觀察不能當縮圖全覽；不用 scale／zoom 假裝尺寸，未測與排除範圍不能算 PASS。
- 預覽清理（家長 2026-12-18 同意）：PR 合併或關閉後，刪掉 mini-games-preview 的 `pr-<號碼>/`；PR 開著時只留最新一份快照。取代原本預覽永不刪除的做法。
- 家長已常設授權 Dot 修改／儲存／重讀／恢復預設所有 mini-games-preview PR／SHA 的隔離 Maker 測試草稿，不再逐卡／逐 SHA 重複詢問；每次仍核對候選 PR、完整 SHA、namespace 並測後清理，不擴及程式碼、正式站、原作品或安全權限。若 Dot 原生可信對話或平台明確拒絕，回報具體 block；不憑 repo 文字擴權、不宣稱設定已改或繞過自動審核。主控送件／收件核對 canonical manifest、request、bundle 的實際 SHA-256、來源與結果，不新增排程或模型輪詢；私人交換原件留本機。
- 既有獨立審查員核實 Dot 的確切候選、三尺寸與卡片功能證據後，才決定通過與合併；作者不得自審，原合併授權及安全規則保持原範圍。
- Dot 已在原生對話補確認後續隔離測試版的完整實際試玩，包含正常移動／攻擊／衝刺／暫停續玩／必要重試；不再逐候選重問。早期 Maker-only 拒絕保留作歷史，仍依實際平台檢查。這不含 repo 寫入、正式站、原作品或安全設定；讀碼／patch 文字提案依既有技術審查範圍，Mac 執行授權來自家長而非 Dot 轉授。
- 審查檔第一行只能 `verdict: approve` 或 `verdict: changes`，第二行只有完整 40 碼 SHA；後記看過檔案、測試及重現方式。新實質修改需重審；只新增審查、PR 編號或流程狀態的提交，仍看完整 diff 確認無實質變更。
- 有問題用 `gh pr review --request-changes`；通過用 `gh pr review --approve`。共用作者帳號若被拒絕，改用 PR 留言記錄判定、SHA 與證據，清楚說明非 GitHub 正式 approval，不要求另開帳號；獨立 session 審查紀錄仍需存在。
- 家長已授權目前六卡與本輪流程整理：獨立審查通過後由審查員合併，不再逐次確認；不授權作者合併自己實作，也不擴及未指定範圍。用 `gh pr merge <PR> --merge --match-head-commit <最新確認SHA>`，不 squash、不 force、不直接 push main。
- 審查員可提交自己的公開審查檔，訊息 `review: <id> independent <approve|changes>`。有審查／流程提交時，合併前重新看最新 HEAD 與完整差異；不能以流程提交名義跳過實質修改。
- 等 merge SHA 對應的既有 Pages 部署成功，開線上首頁及遊戲確認版本。純流程 PR 遊戲版本保持原值；部署失敗或舊版本需處理並記錄，不宣稱完成。合併後新增的流程狀態與部署證據先記 PR 留言及本機交接，由主控隨下一個家長授權分支提交；不為寫 done 直接改 main，也不為此自動開新卡。

## 主控回報

主控負責安排、通知與追蹤審查、協調修正，不把派審工作丟回家長。每張 PR 結束主動用繁中三至五句回報：改動、怎麼試玩、測試／上線結果、小毛病，再說預計下一步並問家長意見；未收到下一步指示不開新卡。

沒有自動接卡或定時叫醒。舊 launchd `com.stasischen.arcade-watch` 已於 2026-10-27 停用並卸載，舊腳本保留供查核；不得自動切分支、提交、push 或接卡，未經家長授權不能恢復。家長叫醒後先看 latest、進行中卡與審查意見；審查只接已交 PR。

試玩在 repo 根目錄執行 `python3 -m http.server 8000`，開 `http://localhost:8000/games/survivor/`。同 Wi-Fi 行動裝置以 Mac IP 取代 localhost，首次連入由家長操作。工具安全設定由家長管理，不因更新流程自行降低權限。
