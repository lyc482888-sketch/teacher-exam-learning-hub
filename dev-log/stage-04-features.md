# 第四階段開發紀錄：Padlet Arcade 遊戲館、跨科測評圖卡與 115 官方真題庫擴充

- **記錄日期**：2026-12-19
- **階段狀態**：已完成 4A（Padlet Arcade 遊戲館整合）、4B（2 組測評學習圖卡 `#004`、`#005` ＋ 1 張 IG 1:1 社群速查圖卡）與 4C（擴充 115 學年度五區縣市教甄官方題庫至 148 題並全數移除 AI 自編題），均完成實測驗證，等待使用者最終確認後進入第五階段（GitHub Pages 公開發布）

---

## 1. 本階段目標
1. **工作 A（外部遊戲整合）**：接入使用者於 **Padlet Arcade** 建立之《教甄冒險島：企鵝教師養成記》RPG 遊戲，升級「🎮 互動遊戲館」為正式啟用模組並與站內簡報／主題樞紐串聯。
2. **工作 B（跨科學習圖卡與 IG 社群素材）**：依 `edu-study-cards` 三階段人工確認流程，新增 2 組測驗與評量高頻比較圖卡（`#004 常模參照 vs. 標準參照`、`#005 信度 vs. 效度`，各含 Markdown、風格 A 單頁 A4 HTML 與 300 DPI 手繪 A4 PNG）及 1 張 IG 1:1 社群速查素材（`2160 × 2160 px`）。
3. **工作 C（115 學年度官方真題庫擴充與移除 AI 自編題）**：依使用者上傳之 115 學年度五大考區／聯盟國小教甄官方試題與標準答案（含疑義釋復與重新公布答案），擴充純教育專業科目官方試題，排除所有非教育科目試題，並依使用者要求**完全移除網站題庫內 50 題 AI 自編檢核題**，使題庫成為 100% 官方歷屆真題庫。

## 2. 使用的 AI 模型或工具
- **AI 開發助理**：Google Antigravity（模組程式整合、官方試題解析整理、建置驗證、HTML/SVG/KaTeX 排版與 Headless 高解析渲染）
- **AI 繪圖生成**：內建影像生成代理（生成 `#004` 零文字水彩手繪插圖，原始生成圖完整保存於 `dev-log/generated-illustrations/004-nrt-vs-crt-raw.jpg`）
- **外部生成式 AI 遊戲工具**：**Padlet Arcade**（使用者自製《教甄冒險島：企鵝教師養成記》2D 像素風 RPG 問答遊戲）
- **實機驗證工具**：內建瀏覽器代理檢查 Padlet Arcade 公開存取狀態、PowerShell `scripts/build.ps1`、Microsoft Edge Headless（2x DPR 輸出 300 DPI PNG、DOM 驗證與截圖品管）

## 3. 實際使用的 Prompt
- 使用者提供自製之 Padlet Arcade 公開連結：`https://arcade.padlet.com/game/VKZGAP8Prm?link_shared=1`。
- 使用者審閱 `#004`、`#005` 階段 1 Markdown 草稿後回覆「都幫我放進去」，核准執行完整 HTML 講義、300 DPI A4 手繪 PNG、IG 1:1 社群海報製作與全站掛載。
- 使用者上傳 115 學年度五大考區／聯盟國小教甄官方試題與答案 PDF（新北、臺北、桃園、高雄、中區策略聯盟）與 115 教檢疑義釋復表，指示：「題目可以幫我補上這些嗎? 有疑義的答案記得改，不是教育的不要放進去 還有目前網站題面練習裡面不要自編的」。

## 4. AI 生成結果
- **4A（Padlet Arcade 遊戲館整合與免跳轉展示牆）**：
  - `config/games.json`（含 `screenshots` 陣列宣告式管理 4 張實機截圖與分步驟說明）、`config/modules.json`（轉為 `active`）、`scripts/build.ps1`（新增遊戲連結、截圖檔案存在性驗證與 `content/games` 複製）、`web/assets/js/app.js`（首頁 4 格搶先看展示列＋「互動遊戲館」大圖輪播／縮圖切換／全螢幕燈箱放大，讓訪客無須點開外部網址即可完整瀏覽遊戲畫面）。
  - 遊戲實機展示圖：`content/games/penguin-rpg/01-title-screen.jpg`、`02-world-map.jpg`、`03-boss-battle.jpg`、`04-exam-challenge.jpg`。
- **4B（跨科學習圖卡與 IG 社群素材）**：
  - 階段 1 Markdown 筆記：`content/cards/notes/004-nrt-vs-crt.md`、`005-reliability-vs-validity.md`
  - 階段 2 風格 A 單頁可列印 A4 HTML 講義：`content/cards/html/004-nrt-vs-crt.html`、`005-reliability-vs-validity.html`（含 KaTeX 公式、原創 SVG 圖解、可收合 `<details>` 進階補充區與列印 PDF 支援）
  - 階段 3 高解析手繪 PNG：
    - `content/cards/png/004-nrt-vs-crt.png`（`2480 × 3508 px`，嵌入 AI 生成零文字手繪水彩插圖）
    - `content/cards/png/005-reliability-vs-validity.png`（`2480 × 3508 px`，內嵌三組手繪標靶向量插圖）
    - `content/cards/png/social-poster-002-measurement.png`（`2160 × 2160 px` 1:1 IG 速查卡，搭配一鍵複製 IG 貼文文案）
  - 原始 AI 生成插圖證據：`dev-log/generated-illustrations/004-nrt-vs-crt-raw.jpg`
  - 跨資源整合：已同步更新 `config/resources.json` 與 `config/topics.json`，將 `#004`、`#005` 與 `IG-02` 全面掛載至「測驗信效度、常模／標準參照與試題分析」主題樞紐。
- **4C（115 學年度官方真題庫 148 題整合與題庫介面升級）**：
  - 新增 5 份官方教甄真題 JSON（共新增 130 題純教育專業真題，搭配既有 18 題 115 國小教檢真題，總計 **148 題 100% 官方歷屆考題**）：
    1. `content/quizzes/exam-115-elementary.json`（18 題｜115 國小教檢，含 3 題試題疑義釋復維持原答案）
    2. `content/quizzes/exam-115-newtaipei.json`（30 題｜115 新北教甄 Q1–30 純教育專業；完整排除 Q31–60 國／英／數）
    3. `content/quizzes/exam-115-taipei.json`（25 題｜115 臺北教甄，採用「重新公布」官方最終標準答案）
    4. `content/quizzes/exam-115-taoyuan.json`（25 題｜115 桃園教甄教育專業-A 最終答案；完整排除 Q1–3 桃園地方文史題）
    5. `content/quizzes/exam-115-kaohsiung.json`（25 題｜115 高雄教甄教育專業最終答案）
    6. `content/quizzes/exam-115-central.json`（25 題｜115 中區策略聯盟國小教育專業最終答案；跳過需原圖之 Q38、Q40）
  - 六大考科分布均衡：教育心理學 37 題、測驗與評量 29 題、教育行政與法規 23 題、輔導原理與實務 21 題、教育人物與哲學 19 題、教育社會學 19 題，並直接串聯全站 66 / 122 篇對應筆記。
  - 修改 `scripts/build.ps1`：停止匯入 `teacher-exam-wiki` 筆記 YAML 內嵌之 50 題 AI 自編檢核題，強制檢核 `sourceType === "official-exam"`、`examGroup`、`examLabel`、`noteId` 存在性與 ID 唯一性。
  - 升級 `web/assets/js/app.js` 題庫介面：新增**考區／試卷篩選**（6 大官方試卷）、**六大考科動態題數篩選**、**練習模式**（全部顯示／🎲 隨機抽 10 題模擬測驗＋重新抽題／❌ 只看錯題／◷ 尚未作答）與**即時正確率統計列**。

## 5. 發現的問題
1. **PowerShell 5.1 單一元素 JSON 陣列拆包陷阱**：實機截圖測試 `#games` 時發現畫面顯示「已接入 0 款互動遊戲」，追查發現 PowerShell 5.1 在 `if` 區塊內賦值單一元素陣列時自動將 `[ {...} ]` 拆成單一物件 `{...}`，導致前端 `Array.isArray(DATA.games)` 判定為 `false`。已於 `build.ps1` 改用 `List[object]` 並輸出 `@($games.ToArray())`，同時在 `app.js` 補上陣列正規化防呆，重測確認正常顯示「已接入 1 款互動遊戲」。
2. **影像生成模型暫時性容量上限（503 `MODEL_CAPACITY_EXHAUSTED`）**：循序生成第二張插圖（`#005` 標靶圖）時，影像生成端回傳 `503 Service Unavailable`。考量距 12/20 23:59 截止時程緊迫，且標靶三種狀態（高信高效／高信低效／低信低效）以精確幾何位置呈現更具教學準確性，故保留已成功生成之 `#004` 原創水彩插圖，並為 `#005` 改採「同色系手繪風格精準標靶 SVG ＋ 混合式 300 DPI 渲染」方案。
3. **初版 PNG 視覺品管微瑕**：首輪 `read_file` 檢視三張 PNG 時，發現 `#004` 與 `#005` 各有一處單字孤行換行、`#005` 公式 `SEM = ...` 中途換行、以及 `IG-02` 底部「標準參照」跨行拆字，已立即調整斷句與版面並重新渲染驗證。
4. **高雄市 115 官方試題 PDF 內嵌 OCR 錯字**：PDF 文字層將「文化／強化／同化／差異化／文法」誤辨識為「化資／強資／同資／差異資／化法」，已逐題對照 PDF 頁面影像人工校對修正後再寫入 `exam-115-kaohsiung.json`。
5. **JSON 檔內 LaTeX 反斜線跳脫錯誤與 PowerShell 動態屬性賦值**：初次驗證新增題庫 JSON 時，發現 `exam-115-central.json`（4 處）與 `exam-115-kaohsiung.json`（1 處）之 LaTeX 符號（`\times`、`\ge`、`\pm`、`\sim`）需雙重跳脫為 `\\times` 等；另 `scripts/build.ps1` 回填 `topicId` 時須改用 `Add-Member -Force` 以相容無預設 `topicId` 鍵之新題庫物件。兩者皆已修正並通過驗證。

## 6. 使用者提出的修改需求
1. 核准將測評新圖卡 `#004`、`#005` 完整製作並放入平台。
2. 要求補入 115 學年度五大考區／聯盟國小教甄官方試題，依試題疑義釋復與最新公布修正答案，嚴格排除非教育科目題目，並將原本網站題庫內 50 題 AI 自編檢核題全數移除。

## 7. 修改前後的差異
- **互動遊戲館**：由階段三預告卡片升級為真實可遊玩的 **Padlet Arcade 整合模組**，並串聯站內 4 份 16:9 教學簡報與官方真題庫。
- **學習圖卡牆**：由原本僅有教育心理學 3 組圖卡（`#001`–`#003`）＋ 1 張 IG 圖，擴充至跨科 5 組 A4 圖卡（新增測評 `#004`、`#005`）＋ 2 張 IG 1:1 速查海報。
- **官方真題庫**：由原本「18 題 115 教檢＋50 題 AI 自編檢核（共 68 題）」徹底升級為「**148 題 100% 115 學年度官方歷屆考題（零自編題）**」，並新增考區篩選、隨機 10 題模擬測驗、錯題複習與即時正確率統計。

## 8. 修改原因及設計取捨
- **100% 官方真題策略**：對準備臺灣國小教甄／教檢的考生而言，歷屆真題的命題語氣、誘答設計與疑義釋復最具實戰價值；完全移除 AI 自編題可避免考生練到不貼合考情之題目，並大幅提升題庫公信力（註：選項標準答案 100% 依官方公告 PDF 核對，AI 輔助撰寫之解析仍須由使用者複核確認）。
- **外部遊戲宣告式接入**：透過 `config/games.json` 獨立管理外部互動遊戲，符合「可擴充外部工具而不需重寫主架構」的模組化目標。

## 9. 測試方式與測試結果
1. **Padlet Arcade 公開連結實測**：驗證 `https://arcade.padlet.com/game/VKZGAP8Prm?link_shared=1` 回傳 HTTP 200、免登入即可遊玩。
2. **建置與品管驗證**：執行 `powershell -ExecutionPolicy Bypass -File scripts/build.ps1` 全數 PASS：
   - 6 大考科、122 篇筆記、11 組主題樞紐、4 份 16:9 教學簡報、7 項圖卡／社群素材、1 款 Padlet Arcade 遊戲、**148 題官方歷屆真題**（100% `sourceType = official-exam`，0 題自編題，66 篇筆記直接關聯官方真題）、`docs/` 總檔數僅 **25 檔**（遠低於 GitHub 網頁拖曳上傳單次 100 檔上限）。
3. **Edge Headless DOM 與截圖視覺實測**：
   - `docs/index.html#quiz`：DOM 實測渲染 `148` 張 `.quiz-card` 與 `19` 處 KaTeX 數學式，考區篩選、六科動態題數、練習模式與即時正確率統計列排版清晰無跑版。
   - `docs/index.html#home`：首頁 Hero 標題、按鈕（`115 官方真題庫 (148 題)`）與統計卡片（`刷題 0/148`）皆正確更新。
   - `docs/index.html#games`、`#cards` 與 3 張新 PNG 均經視覺實測確認無缺字或截斷。

## 10. 待改善事項與應保存截圖清單
- [ ] 請使用者檢視更新後的「官方真題庫（148 題）」、「圖卡與社群牆」與「互動遊戲館」，確認後即進入 **第五階段（GitHub 網頁上傳與 GitHub Pages 公開發布）**。
- [ ] 📸 建議保存截圖（供期末簡報 PDF 使用）：
  - `dev-log/screenshots/s04-01-PadletArcade製作與遊玩畫面.png`（您在 Padlet Arcade 的操作介面與企鵝遊戲畫面）
  - `dev-log/screenshots/s04-02-平台互動遊戲館整合畫面.png`
  - `dev-log/screenshots/s04-03-測評新圖卡與IG素材牆.png`（搭配已自動保存之 AI 原始繪圖 `dev-log/generated-illustrations/004-nrt-vs-crt-raw.jpg`）
  - `dev-log/screenshots/s04-04-115官方真題庫148題與隨機10題模擬測驗.png`
