# 第二階段開發紀錄：模組化架構骨架、資料管線與小量樣本試作

- **記錄日期**：2026-12-19
- **階段狀態**：已完成原型建置與自動化測試，等待使用者審閱確認後進入第三階段（全量匯入）

---

## 1. 本階段目標
1. 建立專案規則（`AGENTS.md`）、說明文件（`README.md`）與獨立開發紀錄機制（`dev-log/`）。
2. 建立「設定與內容分離」的模組化架構（`config/`、`content/`、`web/`、`scripts/`、`docs/`）。
3. 依據「先樣本、後批量」原則，僅匯入 **六大考科各 1 篇筆記（共 6 篇）＋ 1 份互動 HTML 手帳簡報 ＋ 1 組學習圖卡（HTML/PNG）＋ 1 張社群 1:1 海報 ＋ 3 題互動題目**，驗證跨資源主題樞紐（Topic Hub）、KaTeX 公式渲染、收藏進度與離線開啟功能。

## 2. 使用的 AI 模型或工具
- **AI 開發助理**：Google Antigravity
- **本機驗證工具**：Windows 原生 PowerShell（執行 `scripts/build.ps1`）、Microsoft Edge Headless（實機渲染截圖與 DOM 驗證）
- **前端外部套件（CDN）**：`marked.min.js`（Markdown 解析）、`KaTeX 0.16.11`（數學公式渲染）、Google Fonts（`Noto Serif TC` / `Noto Sans TC`）

## 3. 實際使用的 Prompt
- 承接第一階段確認條件（截止日 `12/20 23:59`、專注六大教甄考科、全新 Repository 獨立開發、GitHub 網頁上傳、P1 兩項採小規模精製版），展開第二階段小量樣本骨架實作。

## 4. AI 生成結果
- **專案規範與開發紀錄**：`AGENTS.md`、`README.md`、`dev-log/README.md`、`dev-log/stage-01-analysis.md`、`dev-log/stage-02-prototype.md`
- **宣告式設定檔（`config/`）**：
  - `site.json`（含首頁三分鐘 YouTube Demo 影片預留設定）
  - `subjects.json`（六大國小教甄考科色票與說明）
  - `modules.json`（7 個功能模組登錄表，其中 `rpg` 誠實標示為 `coming_soon`／階段四開發中）
  - `topics.json`（4 組跨資源主題樞紐示範）
  - `resources.json`（簡報、學習圖卡與 IG 社群海報登錄表）
- **小量跨科樣本（`content/`）**：
  - 6 篇六科代表筆記（唯讀下載自既有兩座公開 Wiki，未改動原專案）
  - 1 份互動手帳簡報（`教育測驗與評量核心考點手帳.html`）
  - 1 組圖卡（`002-piaget-vs-vygotsky` 之 HTML 講義與 A4 PNG）＋ 1 張社群海報（`social-poster-1x1.png`）＋ 1 張封面（`series-cover-16x9.png`）
  - 1 份額外樣本題庫（`content/quizzes/sample-quizzes.json`，共 2 題 AI 自編樣本題並明確標註待使用者審核；另自動從教心筆記 YAML 擷取 1 題，共 3 題）
- **建置與前端程式**：
  - `scripts/build.ps1`（零依賴 Windows PowerShell 建置與品管腳本）
  - `web/index.html`、`web/assets/css/style.css`、`web/assets/js/app.js`
  - 自動輸出 `docs/`（總計僅 10 個檔案，遠低於 GitHub 網頁單次 100 檔上傳上限）

## 5. 發現的問題
1. **本機未安裝 Python 與 Node.js**：環境檢測顯示 `python` 為 Windows Store 空捷徑（未實際安裝），`py`、`node` 皆不存在；僅 Windows 原生 PowerShell 與 Microsoft Edge 可直接使用。
2. **初版導覽列於 1366px 桌機寬度發生折行**：首次 Headless 截圖檢查時，發現品牌標題區較寬導致 7 個導覽按鈕折至第二行。
3. **樣本筆記數學式語法查核**：原推測 `測驗信度理論與測量標準誤.md` 內含 `$...$` 語法，實際查核發現該篇內文採 Unicode 上下標（`Sx² = St² + Se²`），而 `$...$` 語法主要出現在 `primary-teacher-exam-wiki/index.md` 摘要與新加入之題庫詳解中。

## 6. 使用者提出的修改需求
1. **介面風格與模組架構**：確認滿意通過。
2. **純教甄內容邊界**：一併排除歸類在教育社會學下的 2 份 AI 相關簡報，僅保留 4 份純教甄考點互動手帳。
3. **題庫樣本替換**：移除第 2、3 題 AI 自編樣本題，改由使用者上傳「115 年度國民小學教師資格考試」官方試題與標準答案（含試題疑義釋復表）作為正式題庫。
4. **遊戲化路線定案**：採用方案 A——透過 **Padlet Arcade** 建立 1–2 款外部互動小遊戲整合進平台，搭配站內 115 教檢官方試題＋教心 50 題（答錯一鍵回讀筆記）。
5. **第四階段圖卡與 IG 素材主題**：選定測驗評量《常模參照 vs. 標準參照》與／或《信度 vs. 效度》。

## 7. 修改前後的差異
- **建置腳本調整**：由第一階段暫定之 `scripts/build.py` 改為 Windows 原生零依賴 `scripts/build.ps1`，同時保留嚴格自動化檢核邏輯（ID 唯一性、考科合法性、跨資源檔案存在性、題庫格式檢查）。
- **導覽列版面微調**：調整 `.topbar-inner` 寬度至 `1240px` 與 `.nav-btn` 內距，修正後於 1366px 桌機畫面成功維持單行整齊排版。
- **補上 URL Hash 路由（`#topics`、`#wiki`、`#quiz`、`#note=...`）**：使單一筆記與各模組頁面可直接透過網址定位，並方便測試與分享特定主題。

## 8. 修改原因及設計取捨
- **改用 PowerShell 建置**：距離截止日不到 48 小時，使用本機原生環境可立即免安裝執行，避免環境排錯消耗寶貴時間。
- **單一資料打包（`docs/data/hub-data.js`）**：兼顧「本機雙擊離線開啟零 CORS」與「GitHub 網頁上傳檔案數極簡化」，未來即使全量匯入 124 篇筆記，`docs/` 仍可控制在 30 檔以內，一次網頁拖曳即可完成部署。

## 9. 測試方式與測試結果
1. **自動化資料檢核與建置測試**：執行 `powershell -ExecutionPolicy Bypass -File scripts/build.ps1`
   - 結果：**PASS**（6 考科、6 筆記、4 主題樞紐、1 簡報、2 圖卡/社群素材、3 題目、`docs/` 共 10 檔，零錯誤）。
2. **Microsoft Edge Headless 實機渲染與 DOM 測試**（以 `file://` 開啟 `docs/index.html`）：
   - 首頁（`#home`）：JS 正常掛載，7 個導覽鈕完整呈現，Cover 圖片、進度條、YouTube 預留區與六大考科卡片正常渲染。
   - 主題樞紐（`#topics`）：4 組跨資源主題卡與「閱讀筆記／開啟簡報／HTML 講義／A4 手繪圖卡／立即刷題」按鈕正確顯示，且桌機版導覽列已修正為單行。
   - 單篇閱讀彈窗（`#note=measurement/測驗信度理論與測量標準誤`）：彈窗正常開啟、頂部自動顯示「🔗 本主題關聯資源：教育測驗與評量核心考點手帳」按鈕、底部自動呈現「隨堂即時檢核」。
   - 互動題庫（`#quiz`）：DOM 偵測到 3 個 `.katex` 渲染節點，驗證 `$M = E \times I \times V$` 等數學式成功渲染且無亂碼。

## 10. 待改善事項與應保存截圖清單
- [ ] 待使用者本機雙擊開啟 `docs/index.html`，實際測試深淺色模式、書籤收藏、答題互動、簡報彈窗預覽與圖卡檢視，確認整體風格與架構是否符合期待。
- [ ] 待確認 `primary-teacher-exam-wiki` 歸類於教育社會學下的 2 份 AI 相關簡報（《LLM 在教學上的運用與教育社會學省思》、《國小教師 AI 教學實戰與倫理手帳》）在第三階段是否保留。
- [ ] 📸 建議保存截圖：
  - `dev-log/screenshots/s02-01-build檢核通過畫面.png`
  - `dev-log/screenshots/s02-02-首頁與主題樞紐原型.png`
  - `dev-log/screenshots/s02-03-筆記閱讀與跨資源關聯.png`
