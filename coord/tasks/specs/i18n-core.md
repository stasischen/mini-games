# 共用語言底座與示範

2026-12-26 授權 Codex 本機實作與驗證，交主控驗收後送 Dot。只抽首頁、排行榜介面及 breakout 的繁中字串，提供同步離線載入、語言偏好、缺字回退及 qps。保留玩法、分數、舊稱號鍵和靜態安裝資訊。無翻譯、語言選單或素材重製。

驗收以 origin/main 對照直橫畫面，實際過關、重讀存檔、斷網重開，另查 qps、英日偏好回退、排行榜與版本同步。做法和全站素材盤點見 [I18N](../../../docs/I18N.md)。Godot §11 本次僅涉及介面文字與資料分離，未移植引擎。

## 全站素材盤點

2026-12-26 逐張檢視 27 張封面、站台圖示、遊戲內獨立圖檔和內嵌圖集，並檢查 GLB 的圖片項目。下表按資產列出需要換圖或保留原景的部分，例字用於定位。圖集小字依縮圖與局部放大辨識，未逐字轉錄。以 canvas 即時畫入貼圖的招牌仍要抽字，不算烤字。首頁原街景的 SVG text 已由 assets/street.js 套用字表。

### assets/covers/*.webp

| 檔名（省略副檔名） | 圖中的字 |
|---|---|
| banquet-turf | 宴席後方街景店招，如阿水飯店 |
| block-grid | 媽媽的冰箱、副標、冰箱便條與食品標籤 |
| breakout | 頂樓不能加蓋、副標、阿伯氣泡與樓房小字 |
| bubble-pop | 老闆你這槍歪的、老闆台詞、攤位告示 |
| clown-catch | 阿嬤覺得你餓、副標、氣泡與下方提示 |
| dinosaur-judge | 證詞牌「我只是在關心棉被」、法庭名牌、判定提示 |
| dog-run | 汪汪衝馬桶、說明、「衝！」、街景店招 |
| dragon-king-shrimp | 龍王周圍的霓虹招牌 |
| formosa-rush | 九份牌樓、賽道名、圈數、排名、速度與車牌 |
| garbage-truck | 車身「等一下啦」、路旁店招 |
| garden | 颱風前一天、副標、對話與菜價標示 |
| giant-cat | 違建等屋頂告示、店面招牌 |
| ice-cream-stacker | 半糖去冰、副標、點單與人物對話 |
| mario-like | 收衣服！、人物與雲朵對話、衣物字樣 |
| memory-flip | 大獎呢？、老闆台詞、價格、抽獎格與獎牌 |
| neon-racer | 高麗菜不要掉、對話、車牌 |
| night-shift | 好累超商、24 小時 |
| pet-care | 不是我推的、阿嬤台詞、牆面和紙箱小字 |
| piano | 整條巷子都在吵、對話 |
| pigeon-street | 鴿子佔領騎樓橫幅、街景招牌 |
| racing | 8:59、副標、氣泡與沿街招牌 |
| rhythm-memory | 跟昨天一樣、菜單、對話、代班圍裙與底部提示 |
| sea-survivor | 牠會飛！、人物對話與牆面告示 |
| survivor | 沒收專用、物件上的小標籤 |
| tower-defense | 不准空手回家、攤主手牌與下方說明 |
| typhoon-delivery | 沿街商店、燈箱與車尾文字 |
| xiaxia-live | 未見可辨識文字 |

### 遊戲內圖片

| 遊戲與位置 | 烤字內容 |
|---|---|
| dog-run/assets/t0_d.webp、t0_e.webp、t1_d.webp、t1_e.webp | 樓房店招、招牌發光層 |
| dog-run/assets/th_chair_a.webp、th_pickup_a.webp | 椅面貼字、車身「修理紗窗 紗門 換玻璃」 |
| garbage-truck/index.html 的 pak | i_fix 的「挖、補」、i_marks 的「慢、污水、阿嬤優先、前方沒路」等路面字、i_signs 的店招和交通告示、i_t0_d/e、i_t1_d/e 建物招牌、i_small_a 與 i_th_carton_a、i_th_chair_a、i_th_pickup_a、i_th_truck_a 的紙箱、椅面與車身字 |
| pigeon-street/index.html 內嵌 WebP | 4096×2048 招牌圖集含橫幅、店面、車牌與告示 |
| typhoon-delivery/index.html 內嵌 WebP | 2048×3328 商店燈箱、2048×3584 牆面小廣告、1024×1536 道路「慢、停車」等標線 |
| survivor/art/title.webp | 沒收專用、物件標籤 |

其餘 22 款未見需要換字的遊戲內點陣圖。另檢查站台四張圖示、survivor 角色與方向圖、ice-cream-stacker 六張向量圖示、dog-run 三個無內嵌圖片的 GLB。HTML 內另解出 dinosaur-judge 49、garbage-truck 36、pigeon-street 3、typhoon-delivery 16 張 WebP。封面與上述圖集在 qps 仍保留原字。字型清單見 [I18N](../../../docs/I18N.md#裁字字型)。

## 本機驗證（2026-12-26）

- Playwright 1.65.2、Chromium、390×844 和 844×390。首頁全長、breakout 標題／圖鑑／遊戲／暫停／結算共 12 組 PNG 與 origin/main 逐檔相同。測試只讀球與按鈕位置，送滑鼠、鍵盤操作，固定亂數和每格時間。
- 第一關直式 218 坪、93.6 秒，橫式 226 坪、108.8 秒。兩個舊版瀏覽器的實際儲存內容分別帶進新版，遊戲讀回的紀錄、第二關、圖鑑、機車之友、音效關閉均相同。
- 靜態掃描首頁 6 檔零例外，breakout 3 檔有 2 個探測字和 17 個舊稱號鍵，未核准字串為零。qps 首頁 72 個 key，遊戲兩方向分別取用 152、149 個 key。DOM 與暱稱視窗無漏字，逐字標題、分行對話與分色進度經截圖複核。假語言會擠窄暱稱提示及部分小招牌，原繁中無變化。
- 兩頁各驗證網址要求 en、瀏覽器 en-US、ja-JP、file 直開、首次載入完成後斷網重開，均繁中且主控台錯誤零。另以本機臨時字表測設定重載、選語順序、同步載入、重複參數、資料包及缺 key 回退，未加入譯文。
- `node tools/score-all-test.mjs` 全過，26 款 130 榜、289 次分數驗證，24 次正式網址請求全由測試攔截。兩個測試網站補齊共用腳本與字表。`node games/survivor/tools/test.cjs --layout` 含版本檢查共 85 支通過。未發布。
