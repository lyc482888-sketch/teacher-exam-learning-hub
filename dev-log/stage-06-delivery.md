# 第六階段開發紀錄：三分鐘 YouTube Demo 影片嵌入與期末交付總檢核

- **記錄日期**：2026-12-20
- **公開平台網址**：`https://lyc482888-sketch.github.io/teacher-exam-learning-hub/`
- **GitHub 專案儲存庫**：`https://github.com/lyc482888-sketch/teacher-exam-learning-hub`
- **三分鐘 Demo 影片連結**：`https://youtu.be/ulwuUy1gFC0`
- **Padlet Arcade 互動遊戲連結**：`https://arcade.padlet.com/game/VKZGAP8Prm?link_shared=1`
- **階段狀態**：已完成首頁 YouTube Demo 影片設定、雙軌相容播放機制與全站重建驗證，待使用者將最新版 `docs`（及 `config/site.json`、`README.md`、`dev-log`）同步上傳至 GitHub 並完成期末專案簡報 PDF

---

## 1. 本階段目標
1. 將使用者錄製上傳之三分鐘以內 YouTube 專案介紹與 Demo 影片（`https://youtu.be/ulwuUy1gFC0`）透過宣告式設定檔 `config/site.json` 正式嵌入平台首頁。
2. 確認本機離線開啟（`file:///`）與 GitHub Pages 線上瀏覽（`https://`）皆可流暢檢視與播放，無播放器錯誤訊息。
3. 彙整全六階段真實開發證據與 7 項課程期末簡報評分對照清單，協助使用者順利完成最終簡報 PDF。

## 2. 使用的 AI 模型或工具
- **AI 開發助理**：Google Antigravity（宣告式設定更新、響應式 YouTube 播放器排版與本機 `file:///` Error 153 防呆處理、建置品管與 Headless 實測）
- **影音發布平台**：YouTube（託管三分鐘專案介紹與平台 Demo 影片 `ulwuUy1gFC0`）
- **實機驗證工具**：PowerShell `scripts/build.ps1`、Microsoft Edge Headless

## 3. 實際使用的 Prompt
- 使用者提供錄製完成之 YouTube Demo 影片連結：`https://youtu.be/ulwuUy1gFC0`。

## 4. AI 生成結果
- 更新 `config/site.json`：將 `youtubeDemo.status` 設為 `"published"`，填入 `url: "https://youtu.be/ulwuUy1gFC0"` 與 `embedId: "ulwuUy1gFC0"`。
- 升級 `web/assets/js/app.js` 與 `web/assets/css/style.css`：
  - 建立置中 16:9 響應式影片框（`max-width: 820px`）與「▶ 前往 YouTube 觀看 ↗」快捷按鈕。
  - 加入 `referrerpolicy="strict-origin-when-cross-origin"` 與 `allow` 權限屬性，確保 GitHub Pages HTTPS 環境可正常內嵌播放。
  - 新增本機 `file:///` 偵測機制：若使用者雙擊本機檔案離線開啟，自動改以 YouTube 官方影片縮圖搭配播放按鈕卡片呈現，點擊直接前往 YouTube 觀看，徹底避免本機無 HTTP Referer 所觸發之 YouTube 錯誤 153。
- 同步更新 `README.md`，於專案開頭列出公開平台網址、三分鐘 Demo 影片連結與最終平台整合總覽。

## 5. 發現的問題
1. **本機 `file:///` 開啟觸發 YouTube 錯誤 153**：於 Edge Headless 實測 `file:///.../docs/index.html` 時，發現新版 YouTube 嵌入式播放器因 `file:///` 協定無法送出 HTTP `Referer` 標頭，顯示「影片播放器設定錯誤（錯誤 153）」。隨即於 `web/assets/js/app.js` 實作「`https://` 線上內嵌 iframe ＋ `file:///` 本機縮圖播放卡片」雙軌機制，重測後本機與線上皆呈現完整美觀畫面。

## 6. 使用者提出的修改需求
- 將 `https://youtu.be/ulwuUy1gFC0` 嵌入首頁三分鐘 Demo 影片區。

## 7. 修改前後的差異
- **修改前**：首頁 Demo 區塊僅為黃底虛線預留框（「影片即將上線」）。
- **修改後**：首頁正式呈現實線卡片與置中 16:9 YouTube Demo 播放器（線上版直接站內播放，本機離線版顯示影片封面點擊直達 YouTube），右上角同步提供「▶ 前往 YouTube 觀看 ↗」按鈕。

## 8. 修改原因及設計取捨
- 嚴格遵守「設定與內容分離」原則：影片網址與 ID 僅維護於 `config/site.json`，未來若重錄新版 Demo 影片，僅需更換一個 ID 字串並重建即可。
- 考量指導教授與評審可能透過 GitHub Pages 線上評閱，亦可能下載壓縮檔本機開啟，採協定偵測雙軌呈現可確保兩種評閱方式都零錯誤。

## 9. 測試方式與測試結果
1. **建置品管（`scripts/build.ps1`）**：全數 PASS（6 大考科、122 篇筆記、11 組主題樞紐、4 份 16:9 教學簡報、7 項圖卡與社群素材、1 款 Padlet Arcade 遊戲展示牆、148 題官方歷屆真題、`docs/` 共 29 檔）。
2. **Edge Headless 首頁視覺實測**：確認新版首頁 Hero 正式標語、統計卡片、YouTube Demo 影片封面卡片、企鵝 RPG 四格展示牆與六大考科卡片排版整齊清晰，無錯誤 153 畫面。

## 10. 期末簡報 PDF 七大評分項目最終檢核表
- [x] **1. 生成式 AI 模型與工具介紹**：Google Antigravity（架構設計／整合／驗證）、內建影像生成模型（`#004` 原創無字手繪插圖，原始圖保存於 `dev-log/generated-illustrations/004-nrt-vs-crt-raw.jpg`）、Padlet Arcade（《教甄冒險島》RPG 遊戲）、既有 LLM Wiki／圖卡整合工具鏈。
- [x] **2. 專案目的、目標使用者及設計動機**：解決臺灣國小教甄考生資料分散、複習單一、難跨媒介串聯之痛點。
- [x] **3. 操作過程、Prompt 引導、生成結果與調整歷程**：完整真實紀錄存於 `dev-log/stage-01-analysis.md` 至 `stage-06-delivery.md`（含手帳升格 16:9 教學簡報、移除 AI 自編題改為 148 題 115 官方真題、修正高雄 OCR 錯字、修復 Mermaid 概念圖與 YouTube 錯誤 153 等真實迭代案例）。
- [x] **4. 最終專案成果與可公開存取連結**：
  - 公開網站：`https://lyc482888-sketch.github.io/teacher-exam-learning-hub/`
  - 原始碼儲存庫：`https://github.com/lyc482888-sketch/teacher-exam-learning-hub`
  - 互動 RPG 遊戲：`https://arcade.padlet.com/game/VKZGAP8Prm?link_shared=1`
- [x] **5. 開發過程遇到的問題及解決方式**：無 Python/Git 環境改寫零依賴 PowerShell 建置管線、PowerShell 單元素陣列拆包陷阱、影像生成模型 503 容量上限改採混合式 SVG 精準標靶、高雄 PDF OCR 錯字人工校對、Mermaid 流程圖未渲染修復、YouTube `file:///` 錯誤 153 雙軌處理。
- [x] **6. 設計取捨、目前限制、專案反思及未來發展**：排除 AI Agents 專題聚焦六大教甄考科；嚴禁公開他人原始講義 PDF；強調官方標準答案核對與 AI 解析須由使用者人工複核；透過 `config/` 宣告式架構未來可零改碼擴充「十二年國教課綱」、「特殊教育」與更多外部遊戲。
- [x] **7. 首頁已放置三分鐘以內 YouTube Demo 影片**：`https://youtu.be/ulwuUy1gFC0`（待同步上傳最新版 `docs` 至 GitHub 即刻生效）。
