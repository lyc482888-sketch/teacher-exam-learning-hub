# AI 教甄智慧學習平台（teacher-exam-learning-hub）

> **線上公開平台**：https://lyc482888-sketch.github.io/teacher-exam-learning-hub/  
> **三分鐘 Demo 影片**：https://youtu.be/ulwuUy1gFC0  
> **平台內容總覽**：六大考科 122 篇筆記（支援 KaTeX 數學式與 Mermaid 架構圖）、11 組跨科主題樞紐、4 份 16:9 日系教學簡報、5 組學習圖卡＋2 張 IG 社群海報、148 題 115 學年度官方歷屆真題（零 AI 自編題）與 Padlet Arcade《教甄冒險島》RPG 遊戲實機展示牆  
> **目標使用者**：準備臺灣國小教師甄試（教育專業科目）的考生  
> **發布方式**：GitHub Pages（發布來源：`main` 分支 `/docs` 目錄）

---

## 一、專案目的

將既有分散於三個不同儲存庫的國小教甄自主學習資源，整合為以「**知識主題（Topic Hub）**」為核心、模組化且可持續擴充的單一自主學習平台：

- [teacher-exam-wiki](https://github.com/lyc482888-sketch/teacher-exam-wiki)：教育心理學 LLM Wiki（50 篇筆記＋50 題自編檢核題）
- [primary-teacher-exam-wiki](https://github.com/lyc482888-sketch/primary-teacher-exam-wiki)：國小教甄五大考科 LLM Wiki（74 篇教甄筆記＋互動 HTML 手帳簡報）
- [edu-study-cards](https://github.com/lyc482888-sketch/edu-study-cards)：統一風格單頁教學圖卡（HTML 清新講義＋300 DPI 手繪 PNG＋社群海報）

> 本專案以全新獨立 Repository 開發，不覆蓋或改動既有三個專案。本期聚焦國小教甄六大核心考科，不納入原專案之 AI Agents 專題，亦不公開任何原始他人講義檔。

---

## 二、目錄結構與模組化擴充說明

```text
teacher-exam-learning-hub/
├── AGENTS.md             # AI 協作規則與設計規範
├── README.md             # 本專案說明
├── config/               # 宣告式設定檔（新增考科、模組、主題與 Demo 影片僅改此處）
│   ├── site.json         # 站台設定與首頁三分鐘 YouTube Demo 影片設定
│   ├── subjects.json     # 六大教甄考科設定
│   ├── modules.json      # 平台功能模組登錄表
│   ├── topics.json       # 跨資源知識主題樞紐對應表
│   └── resources.json    # 簡報、學習圖卡與社群素材登錄表
├── content/              # 單一真實來源（教材內容與程式分離）
│   ├── notes/            # 依六大考科分夾存放的 Markdown 筆記（每夾 ≤ 50 檔，方便網頁上傳）
│   ├── slides/           # 互動式 HTML 手帳簡報
│   ├── cards/            # 單頁 HTML 講義與高解析 PNG 圖卡／社群海報
│   └── quizzes/          # 結構化 JSON 題庫
├── scripts/
│   └── build.ps1         # Windows 原生 PowerShell 建置與品管驗證腳本（零外部依賴）
├── web/                  # 前端原始碼（HTML / CSS / JS）
├── docs/                 # GitHub Pages 發布目錄（由 build.ps1 自動產出，總檔數精簡）
└── dev-log/              # 課程評分專用開發紀錄、Prompt 與真實操作截圖
```

---

## 三、本機預覽與重建指令

- **直接離線預覽**：雙擊開啟 [docs/index.html](./docs/index.html) 即可瀏覽（所有筆記、題目與設定已打包於 `docs/data/hub-data.js`，無 CORS 限制）。
- **更新內容並重新驗證建置**（Windows PowerShell，不需安裝 Python 或 Node.js）：
  ```powershell
  powershell -ExecutionPolicy Bypass -File scripts/build.ps1
  ```
