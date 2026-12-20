# 第五階段開發紀錄：GitHub Pages 公開部署、上線品管與即時除錯

- **記錄日期**：2026-12-20
- **公開網址**：`https://lyc482888-sketch.github.io/teacher-exam-learning-hub/`
- **GitHub 儲存庫**：`https://github.com/lyc482888-sketch/teacher-exam-learning-hub`
- **階段狀態**：已完成首次 GitHub 網頁上傳與 GitHub Pages 公開部署，並依使用者實測回饋完成 3 項上線後除錯（待同步更新 `docs/` 並進入第六階段 YouTube Demo 影片嵌入與期末簡報彙整）

---

## 1. 本階段目標
1. 建立全新獨立之公開 GitHub Repository `teacher-exam-learning-hub`（不動既有三個專案）。
2. 透過 GitHub 網頁拖曳上傳（遵守單次 100 檔限制），完成全站與原始教材目錄上傳。
3. 啟用 GitHub Pages（`main` 分支 `/docs` 目錄），取得公開存取網址並執行全站線上實測除錯。

## 2. 使用的 AI 模型或工具
- **AI 開發助理**：Google Antigravity（檔案盤點、分批上傳指引、Mermaid.js 圖表渲染整合、CJK Markdown 粗體修正）
- **瀏覽器實機檢測**：內建瀏覽器代理檢查 GitHub 儲存庫目錄時間戳與 GitHub Pages 線上狀態；Microsoft Edge Headless 驗證修復後之 Mermaid 概念圖渲染效果
- **部署平台**：GitHub Web UI ＋ GitHub Pages

## 3. 實際使用的 Prompt
- 使用者回報上線過程中的三個真實觀察與問題：
  1. 網頁版 GitHub 視窗較窄時 `Add file` 收合為 `+` / `...` 圖示之操作確認。
  2. 上線後首頁出現內部開發階段字樣（「第四階段：...（Stage 4）」），詢問「這個是甚麼 為啥會出現在網頁」。
  3. 閱讀教育行政筆記《工作激勵理論與組織行為》時，發現 `flowchart TD` 原始語法裸露，詢問「為甚麼這個會出現這樣」。

## 4. AI 生成結果
- 盤點專案檔案結構並規劃 3 批網頁拖曳清單（`docs/` 僅 29 檔、單檔最大 1.8 MB），協助使用者順利完成公開部署。
- **清理內部開發用語**：更新 `config/site.json`、`config/resources.json`、`web/assets/js/app.js`，移除所有公開頁面上之「第 X 階段／Stage 4／預留區塊」字樣。
- **補齊 Mermaid.js 流程圖即時渲染**：
  - 於 `web/index.html` 引入 `mermaid@10.9.3` UMD 套件（支援 GitHub Pages 與離線開啟）。
  - 於 `web/assets/js/app.js` 實作 `language-mermaid` 自動轉換與全站同色系（鼠尾草綠 `#366252`／淺綠底 `#eef5f1`／支援深色模式）主題渲染。
  - 調整兩篇超寬架構圖筆記（`工作激勵理論與組織行為.md`、`學校組織氣氛與衝突處理模式對照.md`）由 `flowchart TD` 改為 `flowchart LR`，大幅提升閱讀字級。
- **修正中文 Markdown 粗體解析限制**：於 `web/assets/js/app.js` 補上 CJK 全形引號粗體預處理（解決 `**「...」**` 在 CommonMark 規範下未轉為粗體之問題）。

## 5. 發現的問題
1. **GitHub 網頁覆蓋上傳誤放子資料夾**：使用者於 `docs/data/` 內誤拖入 `js/` 資料夾（形成 `docs/data/js/app.js`），導致原 `docs/data/hub-data.js` 與 `docs/assets/js/app.js` 仍維持舊時間戳；經實機檢視後，改指導使用者「直接在 Repo 根目錄整包拖入 29 檔的 `docs` 資料夾」即可零失誤覆蓋。
2. **內部開發標籤外露至公開介面**：開發期保留於 `config/site.json` 的 `stageLabel` 與 Demo 預留說明未在發布前改為正式面向考生之文案。
3. **Mermaid 語法未渲染**：原 `primary-teacher-exam-wiki` 中有 3 篇教育行政筆記含 5 段 ` ```mermaid ` 流程圖語法，但新版平台前端僅載入 `marked.js` 與 `KaTeX`，尚未載入 `mermaid.js`，導致流程圖以程式碼文字塊顯示。
4. **中文全形引號緊接 `**` 之 CommonMark 解析瑕疵**：實測截圖中同時發現 `**「引發個體行為...」**` 未自動轉粗體，一併修復。

## 6. 使用者提出的修改需求
1. 移除公開網頁上不合適的內部開發階段字樣。
2. 修正教育行政筆記中 `flowchart TD` 程式碼裸露問題，讓架構圖正常以圖表呈現。

## 7. 修改前後的差異
- **修正前**：首頁顯示「第四階段...（Stage 4）」；《工作激勵理論與組織行為》等 3 篇筆記之架構圖顯示為原始 `flowchart TD` 程式碼行；部分中文粗體含原始 `**` 符號。
- **修正後**：全站文案轉為正式對外學習平台語氣；5 張教育行政 Mermaid 概念圖全數渲染為溫潤鼠尾草綠風格 SVG 向量流程圖（超寬圖改採 `LR` 橫向樹狀確保字體清晰）；所有中文引號粗體正常顯示。

## 8. 修改原因及設計取捨
- 透過實機逐頁點檢才抓出僅出現在特定 3 篇筆記的 Mermaid 渲染缺漏，凸顯「上線後人工巡檢＋即時除錯」的重要性，亦成為期末專案報告中「開發過程遇到的問題及解決方式」之真實代表案例。
- 採用 `mermaid@10.9.3` 經典 UMD CDN 腳本而非 ES Module，兼顧 GitHub Pages 線上環境與 `file:///` 本機離線開啟相容性。

## 9. 測試方式與測試結果
1. **GitHub Pages 線上實測**：確認 `https://lyc482888-sketch.github.io/teacher-exam-learning-hub/` 回傳 HTTP 200，7 大功能分頁正常切換、首頁／圖卡牆／遊戲展示牆所有圖片載入成功（0 錯誤請求）。
2. **本機重建驗證**：執行 `powershell -ExecutionPolicy Bypass -File scripts/build.ps1` 全數 PASS（122 篇筆記、148 題官方真題、`docs/` 維持 29 檔）。
3. **Edge Headless 視覺實測**：實際開啟 `docs/index.html#note=administration/工作激勵理論與組織行為` 截圖檢視，確認 Mermaid 概念圖清晰渲染為鼠尾草綠 SVG 樹狀圖且無任何語法錯誤或破版。

## 10. 待改善事項與應保存截圖清單
- [ ] 待使用者將最新版 `docs`（及 `content/notes/administration/` 兩篇更新筆記）覆蓋上傳至 GitHub，或連同第六階段 YouTube Demo 影片連結一次更新。
- [ ] 📸 建議保存截圖：
  - `dev-log/screenshots/s05-01-GitHubPages公開網址設定畫面.png`
  - `dev-log/screenshots/s05-02-Mermaid修正前後對比.png`（您剛剛拍的「修正前」截圖＋更新後的「修正後」樹狀圖截圖，放進期末簡報的「開發問題與解決方式」超加分！）
