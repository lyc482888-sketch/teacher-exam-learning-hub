(() => {
  const DATA = window.HUB_DATA;
  if (!DATA) {
    document.getElementById("appRoot").innerHTML =
      `<div class="panel">
        <h2>您目前開啟的是原始碼範本（<code>web/index.html</code>）</h2>
        <p style="margin:10px 0 16px;color:var(--ink-2)">實際已打包 122 篇筆記、手帳、圖卡與題庫的完整網站在 <code>docs/index.html</code>，請點擊下方按鈕直接開啟：</p>
        <a class="btn btn-primary" href="../docs/index.html">👉 立即前往完整平台（docs/index.html）</a>
      </div>`;
    return;
  }

  const STORAGE_KEY = "teacher_exam_hub_state_v1";
  const state = loadState();

  let currentView = "home";
  let wikiFilter = { subject: "all", query: "", mode: "all" };
  let cardFilter = "all";
  let quizFilter = "all";
  let quizExamFilter = "all";
  let quizMode = "all";
  let mock10Ids = [];

  const EXAM_GROUP_PRESETS = [
    { id: "115-elementary", icon: "🏛️", label: "115 國小教檢" },
    { id: "115-newtaipei", icon: "🌉", label: "115 新北教甄" },
    { id: "115-taipei", icon: "🏙️", label: "115 臺北教甄" },
    { id: "115-taoyuan", icon: "🍑", label: "115 桃園教甄" },
    { id: "115-kaohsiung", icon: "☀️", label: "115 高雄教甄" },
    { id: "115-central", icon: "⛰️", label: "115 中區聯盟" }
  ];

  const subjectMap = new Map(DATA.subjects.map((s) => [s.id, s]));
  const noteMap = new Map(DATA.notes.map((n) => [n.id, n]));
  const slideMap = new Map(DATA.slides.map((s) => [s.id, s]));
  const cardMap = new Map(DATA.cards.map((c) => [c.id, c]));
  const quizIdSet = new Set(DATA.quizzes.map((q) => q.id));

  function loadState() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      return {
        theme: parsed.theme || "light",
        readNotes: Array.isArray(parsed.readNotes) ? parsed.readNotes : [],
        bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
        quizAnswers: parsed.quizAnswers && typeof parsed.quizAnswers === "object" ? parsed.quizAnswers : {}
      };
    } catch {
      return { theme: "light", readNotes: [], bookmarks: [], quizAnswers: {} };
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore private browsing quota errors
    }
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove("show"), 2200);
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // 先保護 LaTeX 公式區塊，避免 marked 把底線轉成斜體 <em>，再交給 KaTeX 渲染
  function renderMarkdownWithMath(mdText, container) {
    const mathTokens = [];
    let safeText = String(mdText || "");

    // 保護獨立區塊公式 $$...$$
    safeText = safeText.replace(/\$\$([\s\S]+?)\$\$/g, (m) => {
      const idx = mathTokens.push(m) - 1;
      return `@@MATH_BLOCK_${idx}@@`;
    });
    // 保護行內公式 $...$（排除跨行或純貨幣數字）
    safeText = safeText.replace(/\$([^\n$]+?)\$/g, (m) => {
      const idx = mathTokens.push(m) - 1;
      return `@@MATH_INLINE_${idx}@@`;
    });

    // 保護 [[WikiLink]]
    safeText = safeText.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, target, alias) => {
      const label = (alias || target).trim();
      const found = findNoteByWikiTarget(target.trim());
      if (found) {
        return `<button type="button" class="wikilink-btn" data-open-note="${escapeHtml(found.id)}">${escapeHtml(label)}</button>`;
      }
      return `<span class="wikilink-missing" title="延伸閱讀關鍵概念">${escapeHtml(label)}</span>`;
    });

    // 修正 CommonMark 在中文緊接全形引號（如：**「...」**）時無法解析粗體的限制（排除程式碼區塊）
    safeText = safeText
      .split(/(```[\s\S]*?```)/g)
      .map((seg, i) => (i % 2 === 1 ? seg : seg.replace(/\*\*([^\n*]+?)\*\*/g, "<strong>$1</strong>")))
      .join("");

    let html = window.marked ? window.marked.parse(safeText) : `<pre>${escapeHtml(safeText)}</pre>`;

    // 還原數學公式
    html = html.replace(/@@MATH_(?:BLOCK|INLINE)_(\d+)@@/g, (_, i) => mathTokens[Number(i)] || "");
    container.innerHTML = html;

    // 執行 Mermaid 流程圖渲染（將 ```mermaid 語法轉為視覺化心智圖／概念架構圖）
    const mermaidCodes = container.querySelectorAll("pre > code.language-mermaid");
    if (mermaidCodes.length && window.mermaid) {
      const mermaidNodes = [];
      mermaidCodes.forEach((codeEl) => {
        const wrap = document.createElement("div");
        wrap.className = "mermaid-wrap";
        const diag = document.createElement("div");
        diag.className = "mermaid";
        diag.textContent = codeEl.textContent || "";
        wrap.appendChild(diag);
        codeEl.parentElement.replaceWith(wrap);
        mermaidNodes.push(diag);
      });
      try {
        const isDark = state.theme === "dark";
        window.mermaid.initialize({
          startOnLoad: false,
          securityLevel: "loose",
          theme: "base",
          themeVariables: isDark
            ? {
                primaryColor: "#243b33",
                primaryTextColor: "#f3efe6",
                primaryBorderColor: "#63a38c",
                lineColor: "#8ec4b0",
                secondaryColor: "#3a2922",
                tertiaryColor: "#383022",
                clusterBkg: "#1e2724",
                clusterBorder: "#4e7c6c",
                fontFamily: "'Noto Sans TC', sans-serif"
              }
            : {
                primaryColor: "#eef5f1",
                primaryTextColor: "#2d3a35",
                primaryBorderColor: "#366252",
                lineColor: "#366252",
                secondaryColor: "#fdf2ec",
                tertiaryColor: "#faf3e1",
                clusterBkg: "#fdfbf7",
                clusterBorder: "#bc5a2c",
                fontFamily: "'Noto Sans TC', sans-serif"
              }
        });
        window.mermaid.run({ nodes: mermaidNodes });
      } catch (err) {
        // 離線或語法異常時保留原文字不影響閱讀
      }
    }

    // 執行 KaTeX auto-render
    if (window.renderMathInElement) {
      window.renderMathInElement(container, {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "$", right: "$", display: false }
        ],
        throwOnError: false
      });
    }

    // 綁定 WikiLink 點擊
    container.querySelectorAll("[data-open-note]").forEach((btn) => {
      btn.addEventListener("click", () => openNoteModal(btn.getAttribute("data-open-note")));
    });
  }

  function renderInlineMath(el) {
    if (window.renderMathInElement) {
      window.renderMathInElement(el, {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "$", right: "$", display: false }
        ],
        throwOnError: false
      });
    }
  }

  function findNoteByWikiTarget(target) {
    const clean = target.replace(/^#/, "").trim();
    for (const n of DATA.notes) {
      if (n.slug === clean || n.title === clean || n.id === clean) return n;
      if (Array.isArray(n.aliases) && n.aliases.includes(clean)) return n;
    }
    return null;
  }

  function getTopicsForNote(noteId) {
    return DATA.topics.filter((t) => Array.isArray(t.noteIds) && t.noteIds.includes(noteId));
  }

  function getQuizzesForNote(noteId) {
    return DATA.quizzes.filter((q) => q.noteId === noteId);
  }

  function applyTheme() {
    document.documentElement.setAttribute("data-theme", state.theme);
    document.getElementById("themeToggle").textContent = state.theme === "dark" ? "☀️" : "🌙";
  }

  function renderChrome() {
    document.getElementById("siteTitle").textContent = DATA.site.title;
    document.getElementById("siteSubtitle").textContent = DATA.site.subtitle;
    document.getElementById("footerTitle").textContent = `${DATA.site.title} · ${DATA.site.stageLabel}`;
    document.getElementById("footerSources").innerHTML = DATA.site.sourceRepos
      .map((r) => `<a href="${escapeHtml(r.url)}" target="_blank" rel="noopener">原始作品：${escapeHtml(r.name)} ↗</a>`)
      .join("");

    const nav = document.getElementById("mainNav");
    nav.innerHTML = DATA.modules
      .map((m) => {
        const badge = m.status === "coming_soon" ? '<span class="mini-tag">S4</span>' : "";
        return `<button type="button" class="nav-btn ${currentView === m.id ? "active" : ""}" data-view="${escapeHtml(m.id)}">
          <span>${m.icon}</span><span>${escapeHtml(m.name)}</span>${badge}
        </button>`;
      })
      .join("");

    nav.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => navigate(btn.getAttribute("data-view")));
    });
  }

  function navigate(viewId, opts = {}) {
    currentView = viewId;
    if (opts.subject) wikiFilter.subject = opts.subject;
    if (typeof opts.query === "string") wikiFilter.query = opts.query;
    renderChrome();
    renderView();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderView() {
    const root = document.getElementById("appRoot");
    if (currentView === "home") renderHome(root);
    else if (currentView === "topics") renderTopics(root);
    else if (currentView === "wiki") renderWiki(root);
    else if (currentView === "slides") renderSlides(root);
    else if (currentView === "cards") renderCards(root);
    else if (currentView === "quiz") renderQuiz(root);
    else if (currentView === "games") renderGames(root);
    else renderHome(root);
  }

  // === 1. 首頁總覽 ===
  function renderHome(root) {
    const totalNotes = DATA.notes.length;
    const readCount = state.readNotes.filter((id) => noteMap.has(id)).length;
    const pct = totalNotes ? Math.round((readCount / totalNotes) * 100) : 0;
    const answeredCount = Object.keys(state.quizAnswers).filter((id) => quizIdSet.has(id)).length;
    const demo = DATA.site.youtubeDemo;

    const isFileProtocol = window.location.protocol === "file:";
    const demoHtml =
      demo && demo.embedId
        ? `<div class="demo-box demo-live">
            <div class="demo-info">
              <span class="pill pill-honey" style="margin-bottom:8px">⏱ 3 分鐘平台實機導覽</span>
              <h3>🎬 ${escapeHtml(demo.title)}</h3>
              <p>${escapeHtml(demo.note || "")}</p>
              <div style="margin-top:12px">
                <a class="btn btn-warm btn-sm" href="${escapeHtml(demo.url)}" target="_blank" rel="noopener">▶ 前往 YouTube 觀看 ↗</a>
              </div>
            </div>
            <div class="video-frame-wrap">
              ${
                isFileProtocol
                  ? `<a class="video-poster-link" href="${escapeHtml(demo.url)}" target="_blank" rel="noopener" title="前往 YouTube 播放專案 Demo 影片">
                      <img src="https://i.ytimg.com/vi/${escapeHtml(demo.embedId)}/hqdefault.jpg" alt="${escapeHtml(demo.title)}" />
                      <span class="video-play-badge">▶ 前往 YouTube 播放</span>
                    </a>`
                  : `<iframe class="video-frame" src="https://www.youtube.com/embed/${escapeHtml(demo.embedId)}?rel=0" title="${escapeHtml(demo.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`
              }
            </div>
          </div>`
        : `<div class="demo-box">
            <div>
              <h3>🎬 ${escapeHtml(demo.title)}</h3>
              <p>${escapeHtml(demo.note)}</p>
            </div>
            <span class="pill pill-honey">影片即將上線（≤ 3 分鐘）</span>
          </div>`;

    const subjectCards = DATA.subjects
      .map((s) => {
        const subNotes = DATA.notes.filter((n) => n.subject === s.id);
        const subRead = subNotes.filter((n) => state.readNotes.includes(n.id)).length;
        return `<div class="card">
          <div class="card-top">
            <span class="pill" style="background:${s.tint};color:${s.accent}">${s.icon} ${escapeHtml(s.name)}</span>
            <span class="pill pill-muted">${subNotes.length} 篇</span>
          </div>
          <p>${escapeHtml(s.description)}</p>
          <div class="card-footer">
            <span style="font-size:12px;color:var(--ink-muted)">已讀 ${subRead} / ${subNotes.length}</span>
            <button type="button" class="btn btn-sm" data-goto-subject="${escapeHtml(s.id)}">進入考科 →</button>
          </div>
        </div>`;
      })
      .join("");

    root.innerHTML = `
      <section class="panel">
        <div class="hero-grid">
          <div>
            <span class="eyebrow">${escapeHtml(DATA.site.stageLabel)}</span>
            <h1 class="hero-title">${escapeHtml(DATA.site.title)}</h1>
            <p class="hero-desc">${escapeHtml(DATA.site.description)}</p>
            <div class="hero-actions">
              <button type="button" class="btn btn-primary" id="ctaTopics">🔗 體驗主題學習樞紐</button>
              <button type="button" class="btn btn-warm" id="ctaGames">🎮 挑戰《教甄冒險島》RPG</button>
              <button type="button" class="btn" id="ctaWiki">📚 六大考科知識庫</button>
              <button type="button" class="btn" id="ctaQuiz">✍️ 115 官方真題庫 (${DATA.quizzes.length} 題)</button>
            </div>
          </div>
          <div class="hero-cover">
            <img src="${escapeHtml(DATA.coverImage)}" alt="AI 教甄智慧學習平台視覺封面" />
          </div>
        </div>
      </section>

      <section class="stats-grid" aria-label="學習進度統計">
        <div class="stat-card">
          <strong>${totalNotes}</strong>
          <span>六大考科整合筆記</span>
        </div>
        <div class="stat-card">
          <strong>${DATA.topics.length}</strong>
          <span>跨科主題學習樞紐</span>
        </div>
        <div class="stat-card">
          <strong>${DATA.slides.length} / ${DATA.cards.length}</strong>
          <span>考點手帳簡報 ／ 圖卡與社群</span>
        </div>
        <div class="stat-card">
          <strong>${pct}%</strong>
          <span>已讀 ${readCount}/${totalNotes} · 收藏 ${state.bookmarks.length} · 刷題 ${answeredCount}/${DATA.quizzes.length}</span>
          <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
        </div>
      </section>

      <section class="panel">
        ${demoHtml}
      </section>

      ${(() => {
        const games = Array.isArray(DATA.games) ? DATA.games : DATA.games ? [DATA.games] : [];
        const featured = games.find((g) => Array.isArray(g.screenshots) && g.screenshots.length > 0);
        if (!featured) return "";
        return `
          <section class="panel">
            <div class="section-header">
              <div>
                <h2>🎮 實作亮點搶先看｜${escapeHtml(featured.title)}</h2>
                <p>無須跳轉外部網站即可直接瀏覽 Padlet Arcade RPG 遊戲主畫面、六大考科冒險地圖、冰晶史萊姆對戰與 115 五大考區歷屆挑戰介面；點擊任一畫面可放大檢視。</p>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <button type="button" class="btn btn-primary btn-sm" id="homeOpenGamesBtn">🎮 進入遊戲展示館 →</button>
                <a class="btn btn-warm btn-sm" href="${escapeHtml(featured.url)}" target="_blank" rel="noopener">新分頁開玩 ↗</a>
              </div>
            </div>
            <div class="game-home-grid">
              ${featured.screenshots
                .map(
                  (s, idx) => `
                    <button type="button" class="game-home-shot" data-zoom-shot="${escapeHtml(featured.id)}::${idx}" title="點擊放大檢視完整畫面">
                      <img src="${escapeHtml(s.file)}" alt="${escapeHtml(s.title)}" loading="lazy" />
                      <div class="game-home-shot-meta">
                        <small>${escapeHtml(s.badge)}</small>
                        <strong>${escapeHtml(s.title)}</strong>
                      </div>
                    </button>
                  `
                )
                .join("")}
            </div>
          </section>
        `;
      })()}

      <section class="panel">
        <div class="section-header">
          <div>
            <h2>六大國小教甄核心考科</h2>
            <p>整合 <code>teacher-exam-wiki</code> 與 <code>primary-teacher-exam-wiki</code> 共 ${totalNotes} 篇純教甄筆記，點擊任一考科立即開始複習。</p>
          </div>
        </div>
        <div class="grid-3">${subjectCards}</div>
      </section>
    `;

    document.getElementById("ctaTopics").addEventListener("click", () => navigate("topics"));
    document.getElementById("ctaGames").addEventListener("click", () => navigate("games"));
    document.getElementById("ctaWiki").addEventListener("click", () => navigate("wiki"));
    document.getElementById("ctaQuiz").addEventListener("click", () => navigate("quiz"));
    const homeOpenGamesBtn = document.getElementById("homeOpenGamesBtn");
    if (homeOpenGamesBtn) homeOpenGamesBtn.addEventListener("click", () => navigate("games"));
    root.querySelectorAll("[data-zoom-shot]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [gid, sidx] = btn.getAttribute("data-zoom-shot").split("::");
        openGameShotModal(gid, Number(sidx) || 0);
      });
    });
    root.querySelectorAll("[data-goto-subject]").forEach((btn) => {
      btn.addEventListener("click", () => navigate("wiki", { subject: btn.getAttribute("data-goto-subject") }));
    });
  }

  // === 2. 主題學習樞紐（核心跨資源整合示範） ===
  function renderTopics(root) {
    const cardsHtml = DATA.topics
      .map((t) => {
        const subj = subjectMap.get(t.subject);
        const linkedNotes = t.noteIds.map((id) => noteMap.get(id)).filter(Boolean);
        const linkedSlides = t.slideIds.map((id) => slideMap.get(id)).filter(Boolean);
        const linkedCards = t.cardIds.map((id) => cardMap.get(id)).filter(Boolean);
        const linkedQuizzes = DATA.quizzes.filter((q) => q.topicId === t.id || t.noteIds.includes(q.noteId));

        return `<article class="card">
          <div class="card-top">
            <span class="pill" style="background:${subj.tint};color:${subj.accent}">${subj.icon} ${escapeHtml(subj.name)}</span>
            <div class="tags-row">
              <span class="pill pill-muted">筆記 ${linkedNotes.length}</span>
              <span class="pill pill-muted">簡報 ${linkedSlides.length}</span>
              <span class="pill pill-muted">圖卡 ${linkedCards.length}</span>
              <span class="pill pill-muted">題目 ${linkedQuizzes.length}</span>
            </div>
          </div>
          <h3>${escapeHtml(t.title)}</h3>
          <p>${escapeHtml(t.summary)}</p>
          <p style="font-size:12.5px;color:var(--ink-muted)">💡 ${escapeHtml(t.crossSubjectHint || "")}</p>
          <div class="tags-row">
            ${(t.tags || []).map((tag) => `<span class="tag-chip">#${escapeHtml(tag)}</span>`).join("")}
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;margin-top:4px">
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              ${linkedNotes
                .map((n) => {
                  const ns = subjectMap.get(n.subject);
                  return `<button type="button" class="btn btn-sm" data-open-note="${escapeHtml(n.id)}" title="${escapeHtml(ns.name)}">${ns.icon} ${escapeHtml(n.title)}</button>`;
                })
                .join("")}
            </div>
          </div>
          <div class="card-footer">
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              ${linkedSlides.map((s) => `<button type="button" class="btn btn-primary btn-sm" data-open-slide="${escapeHtml(s.id)}">🎞️ ${escapeHtml(s.title)}</button>`).join("")}
              ${linkedCards
                .map((c) => {
                  const btns = [];
                  if (c.htmlFile) btns.push(`<button type="button" class="btn btn-primary btn-sm" data-open-card-html="${escapeHtml(c.id)}">📄 #${escapeHtml(c.code)} HTML 講義</button>`);
                  if (c.pngFile) btns.push(`<button type="button" class="btn btn-warm btn-sm" data-open-card-png="${escapeHtml(c.id)}">🖼️ #${escapeHtml(c.code)} 手繪圖卡</button>`);
                  return btns.join("");
                })
                .join("")}
              ${linkedQuizzes.length ? `<button type="button" class="btn btn-sm" data-open-topic-quiz="${escapeHtml(t.id)}">✍️ 刷題檢核 (${linkedQuizzes.length})</button>` : ""}
            </div>
          </div>
        </article>`;
      })
      .join("");

    root.innerHTML = `
      <section class="panel">
        <div class="section-header">
          <div>
            <h2>🔗 知識主題學習樞紐（Topic Hub）</h2>
            <p>不再只是外部連結集合——每個知識主題直接串聯對應的「概念筆記 × 互動簡報 × 單頁圖卡 × 檢核題」。</p>
          </div>
        </div>
        <div class="grid-2">${cardsHtml}</div>
      </section>
    `;

    bindResourceButtons(root);
  }

  // === 3. 教甄知識庫（六科整合＋KaTeX＋收藏＋已讀） ===
  function renderWiki(root) {
    const filtered = DATA.notes.filter((n) => {
      if (wikiFilter.subject !== "all" && n.subject !== wikiFilter.subject) return false;
      if (wikiFilter.mode === "bookmarks" && !state.bookmarks.includes(n.id)) return false;
      if (wikiFilter.mode === "unread" && state.readNotes.includes(n.id)) return false;
      if (wikiFilter.mode === "withQuiz" && !getQuizzesForNote(n.id).length) return false;
      if (wikiFilter.query.trim()) {
        const q = wikiFilter.query.trim().toLowerCase();
        const hay = `${n.title} ${n.summary} ${(n.tags || []).join(" ")} ${n.content}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const subjectChips = [
      `<button type="button" class="chip ${wikiFilter.subject === "all" ? "active" : ""}" data-subj="all">全部六科 (${DATA.notes.length})</button>`,
      ...DATA.subjects.map((s) => {
        const cnt = DATA.notes.filter((n) => n.subject === s.id).length;
        return `<button type="button" class="chip ${wikiFilter.subject === s.id ? "active" : ""}" data-subj="${escapeHtml(s.id)}">${s.icon} ${escapeHtml(s.shortName)} (${cnt})</button>`;
      })
    ].join("");

    const modeChips = [
      { id: "all", label: "全部" },
      { id: "bookmarks", label: `☆ 我的收藏 (${state.bookmarks.length})` },
      { id: "unread", label: "◷ 尚未閱讀" },
      { id: "withQuiz", label: "✍️ 附歷屆真題" }
    ]
      .map((m) => `<button type="button" class="chip ${wikiFilter.mode === m.id ? "active" : ""}" data-mode="${m.id}">${m.label}</button>`)
      .join("");

    const listHtml = filtered.length
      ? filtered
          .map((n) => {
            const subj = subjectMap.get(n.subject);
            const isRead = state.readNotes.includes(n.id);
            const isFav = state.bookmarks.includes(n.id);
            const noteTopics = getTopicsForNote(n.id);
            const hasSlide = noteTopics.some((t) => t.slideIds.length > 0);
            const hasCard = noteTopics.some((t) => t.cardIds.length > 0);
            const hasQ = getQuizzesForNote(n.id).length > 0;

            return `<article class="card">
              <div class="card-top">
                <span class="pill" style="background:${subj.tint};color:${subj.accent}">${subj.icon} ${escapeHtml(subj.name)}</span>
                <div style="display:flex;gap:6px;align-items:center">
                  ${isRead ? '<span class="pill pill-muted">✓ 已讀</span>' : ""}
                  ${hasSlide ? '<span class="pill pill-honey">🎞️ 簡報</span>' : ""}
                  ${hasCard ? '<span class="pill pill-warm">🎨 圖卡</span>' : ""}
                  ${hasQ ? '<span class="pill">✍️ 官方真題</span>' : ""}
                </div>
              </div>
              <h3>${escapeHtml(n.title)}</h3>
              <p>${escapeHtml(n.summary)}</p>
              <div class="tags-row">
                ${(n.tags || []).slice(0, 5).map((t) => `<button type="button" class="tag-chip" data-tag="${escapeHtml(t)}">#${escapeHtml(t)}</button>`).join("")}
              </div>
              <div class="card-footer">
                <span style="font-size:11.5px;color:var(--ink-muted)">來源：${escapeHtml(n.originRepo)}</span>
                <div style="display:flex;gap:6px">
                  <button type="button" class="btn btn-sm" data-toggle-fav="${escapeHtml(n.id)}">${isFav ? "★ 已收藏" : "☆ 收藏"}</button>
                  <button type="button" class="btn btn-primary btn-sm" data-open-note="${escapeHtml(n.id)}">閱讀全文</button>
                </div>
              </div>
            </article>`;
          })
          .join("")
      : `<div class="card"><p>找不到符合條件的筆記，請調整搜尋關鍵字或篩選條件。</p></div>`;

    root.innerHTML = `
      <section class="panel">
        <div class="section-header">
          <div>
            <h2>📚 教甄六大考科知識庫</h2>
            <p>整合 <code>teacher-exam-wiki</code> 與 <code>primary-teacher-exam-wiki</code>，全面升級支援 KaTeX 數學公式、收藏與閱讀進度。</p>
          </div>
          <span class="pill pill-muted">顯示 ${filtered.length} / ${DATA.notes.length} 篇</span>
        </div>

        <div class="filter-bar">
          <div class="search-row">
            <input type="search" id="wikiSearch" class="search-input" placeholder="搜尋關鍵字、學者或理論（例如：SEM、Vroom、皮亞傑、杜威）..." value="${escapeHtml(wikiFilter.query)}" />
          </div>
          <div class="chip-row">${subjectChips}</div>
          <div class="chip-row">${modeChips}</div>
        </div>

        <div class="grid-2">${listHtml}</div>
      </section>
    `;

    const searchInput = document.getElementById("wikiSearch");
    searchInput.addEventListener("input", (e) => {
      wikiFilter.query = e.target.value;
      renderWiki(root);
      const nextInput = document.getElementById("wikiSearch");
      nextInput.focus();
      nextInput.setSelectionRange(nextInput.value.length, nextInput.value.length);
    });

    root.querySelectorAll("[data-subj]").forEach((btn) => {
      btn.addEventListener("click", () => {
        wikiFilter.subject = btn.getAttribute("data-subj");
        renderWiki(root);
      });
    });
    root.querySelectorAll("[data-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        wikiFilter.mode = btn.getAttribute("data-mode");
        renderWiki(root);
      });
    });
    root.querySelectorAll("[data-tag]").forEach((btn) => {
      btn.addEventListener("click", () => {
        wikiFilter.query = btn.getAttribute("data-tag");
        renderWiki(root);
      });
    });
    root.querySelectorAll("[data-toggle-fav]").forEach((btn) => {
      btn.addEventListener("click", () => {
        toggleBookmark(btn.getAttribute("data-toggle-fav"));
        renderWiki(root);
      });
    });
    bindResourceButtons(root);
  }

  // === 4. 視覺化簡報廳 ===
  function renderSlides(root) {
    const items = DATA.slides
      .map((s) => {
        const subj = subjectMap.get(s.subject);
        return `<article class="card">
          <div class="card-top">
            <span class="pill" style="background:${subj.tint};color:${subj.accent}">${subj.icon} ${escapeHtml(subj.name)}</span>
            <span class="pill pill-honey">${escapeHtml(s.themeLabel || "互動手帳")}</span>
          </div>
          <h3>${escapeHtml(s.title)}</h3>
          <p>${escapeHtml(s.summary)}</p>
          <div class="card-footer">
            <span style="font-size:12px;color:var(--ink-muted)">支援鍵盤 ← → / Space 翻頁</span>
            <div style="display:flex;gap:8px">
              <button type="button" class="btn btn-primary btn-sm" data-open-slide="${escapeHtml(s.id)}">站內預覽</button>
              <a class="btn btn-sm" href="${escapeHtml(s.file)}" target="_blank" rel="noopener">新分頁全螢幕 ↗</a>
            </div>
          </div>
        </article>`;
      })
      .join("");

    root.innerHTML = `
      <section class="panel">
        <div class="section-header">
          <div>
            <h2>🎞️ 視覺化教學簡報廳（16:9 日系清新版）</h2>
            <p>4 份國小教甄核心考科已全面升級為統一 16:9 教學簡報（每份 8 頁、零捲軸等比縮放、SVG 概念圖解、KaTeX 公式與 115 教檢真題互動揭曉）。</p>
          </div>
        </div>
        <div class="grid-2">${items}</div>
      </section>
    `;
    bindResourceButtons(root);
  }

  // === 5. 學習圖卡與社群素材牆 ===
  function renderCards(root) {
    const filtered = DATA.cards.filter((c) => cardFilter === "all" || c.kind === cardFilter);

    const items = filtered
      .map((c) => {
        const subj = subjectMap.get(c.subject);
        const isSocial = c.kind === "social-poster";
        return `<article class="card">
          <div class="card-top">
            <span class="pill" style="background:${subj.tint};color:${subj.accent}">${subj.icon} ${escapeHtml(subj.name)}</span>
            <span class="pill ${isSocial ? "pill-warm" : "pill-honey"}">${isSocial ? "IG 社群 1:1" : "A4 單頁圖卡"} · #${escapeHtml(c.code)}</span>
          </div>
          ${c.pngFile ? `<img class="card-thumb ${isSocial ? "square" : ""}" src="${escapeHtml(c.pngFile)}" alt="${escapeHtml(c.title)}" />` : ""}
          <h3>${escapeHtml(c.title)}</h3>
          <p>${escapeHtml(c.summary)}</p>
          <div class="card-footer">
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              ${c.htmlFile ? `<button type="button" class="btn btn-primary btn-sm" data-open-card-html="${escapeHtml(c.id)}">📄 互動講義 HTML</button>` : ""}
              ${c.pngFile ? `<button type="button" class="btn btn-sm" data-open-card-png="${escapeHtml(c.id)}">🔍 檢視大圖</button>` : ""}
              ${c.pngFile ? `<a class="btn btn-sm" href="${escapeHtml(c.pngFile)}" download>⬇ 下載 PNG</a>` : ""}
              ${c.socialCaption ? `<button type="button" class="btn btn-warm btn-sm" data-copy-caption="${escapeHtml(c.id)}">📋 複製 IG 文案</button>` : ""}
            </div>
          </div>
        </article>`;
      })
      .join("");

    root.innerHTML = `
      <section class="panel">
        <div class="section-header">
          <div>
            <h2>🎨 重點學習圖卡與 IG 社群素材牆</h2>
            <p>延續 <code>edu-study-cards</code> 統一設計系統：提供可列印 A4 講義、300 DPI 手繪視覺筆記與 1:1 社群速查圖卡。</p>
          </div>
        </div>
        <div class="chip-row" style="margin-bottom:16px">
          <button type="button" class="chip ${cardFilter === "all" ? "active" : ""}" data-cf="all">全部素材 (${DATA.cards.length})</button>
          <button type="button" class="chip ${cardFilter === "study-card" ? "active" : ""}" data-cf="study-card">A4 學習圖卡</button>
          <button type="button" class="chip ${cardFilter === "social-poster" ? "active" : ""}" data-cf="social-poster">IG 社群素材</button>
        </div>
        <div class="grid-2">${items}</div>
      </section>
    `;

    root.querySelectorAll("[data-cf]").forEach((btn) => {
      btn.addEventListener("click", () => {
        cardFilter = btn.getAttribute("data-cf");
        renderCards(root);
      });
    });
    root.querySelectorAll("[data-copy-caption]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const card = cardMap.get(btn.getAttribute("data-copy-caption"));
        if (card && card.socialCaption && navigator.clipboard) {
          navigator.clipboard.writeText(card.socialCaption).then(() => showToast("已複製 IG 貼文參考文案！"));
        } else {
          showToast("請手動選取文案或於 HTTPS/本機環境複製。");
        }
      });
    });
    bindResourceButtons(root);
  }

  // === 6. 互動題庫（100% 官方歷屆考題，零 AI 自編題） ===
  function getExamGroupOptions() {
    const knownIds = new Set(EXAM_GROUP_PRESETS.map((g) => g.id));
    const groups = EXAM_GROUP_PRESETS.filter((g) => DATA.quizzes.some((q) => q.examGroup === g.id));
    DATA.quizzes.forEach((q) => {
      if (q.examGroup && !knownIds.has(q.examGroup)) {
        knownIds.add(q.examGroup);
        groups.push({ id: q.examGroup, icon: "📄", label: q.examLabel || q.examGroup });
      }
    });
    return groups;
  }

  function rollMock10(pool) {
    const arr = pool.map((q) => q.id);
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    mock10Ids = arr.slice(0, 10);
  }

  function computeQuizStats(pool) {
    let answered = 0;
    let correct = 0;
    let wrong = 0;
    pool.forEach((q) => {
      const chosen = state.quizAnswers[q.id];
      if (typeof chosen === "number") {
        answered++;
        if (chosen === q.answer) correct++;
        else wrong++;
      }
    });
    const unanswered = pool.length - answered;
    const accuracy = answered ? Math.round((correct / answered) * 100) : 0;
    return { total: pool.length, answered, correct, wrong, unanswered, accuracy };
  }

  function renderQuiz(root) {
    const examGroups = getExamGroupOptions();

    // 考區篩選後的基底池（用於計算各考科精準題數）
    const examPool = DATA.quizzes.filter((q) => quizExamFilter === "all" || q.examGroup === quizExamFilter);

    // 考區 + 考科篩選後的題池（用於計算統計與練習模式）
    const basePool = examPool.filter((q) => quizFilter === "all" || q.subject === quizFilter);
    const stats = computeQuizStats(basePool);
    const globalStats = computeQuizStats(DATA.quizzes);

    let list = basePool;
    if (quizMode === "wrong") {
      list = basePool.filter((q) => typeof state.quizAnswers[q.id] === "number" && state.quizAnswers[q.id] !== q.answer);
    } else if (quizMode === "unanswered") {
      list = basePool.filter((q) => typeof state.quizAnswers[q.id] !== "number");
    } else if (quizMode === "mock10") {
      const baseIdSet = new Set(basePool.map((q) => q.id));
      const validMock = mock10Ids.filter((id) => baseIdSet.has(id));
      if (!validMock.length && basePool.length) {
        rollMock10(basePool);
      } else {
        mock10Ids = validMock;
      }
      const mockSet = new Set(mock10Ids);
      list = mock10Ids.map((id) => basePool.find((q) => q.id === id)).filter((q) => q && mockSet.has(q.id));
    }

    const examChips = [
      `<button type="button" class="chip ${quizExamFilter === "all" ? "active" : ""}" data-qexam="all">🏛️ 全部官方真題 (${DATA.quizzes.length})</button>`,
      ...examGroups.map((g) => {
        const cnt = DATA.quizzes.filter((q) => q.examGroup === g.id).length;
        return `<button type="button" class="chip ${quizExamFilter === g.id ? "active" : ""}" data-qexam="${escapeHtml(g.id)}">${g.icon} ${escapeHtml(g.label)} (${cnt})</button>`;
      })
    ].join("");

    const subjChips = [
      `<button type="button" class="chip ${quizFilter === "all" ? "active" : ""}" data-qf="all">全部六科 (${examPool.length})</button>`,
      ...DATA.subjects
        .filter((s) => examPool.some((q) => q.subject === s.id))
        .map((s) => {
          const cnt = examPool.filter((q) => q.subject === s.id).length;
          return `<button type="button" class="chip ${quizFilter === s.id ? "active" : ""}" data-qf="${escapeHtml(s.id)}">${s.icon} ${escapeHtml(s.shortName)} (${cnt})</button>`;
        })
    ].join("");

    const modeChips = [
      { id: "all", label: `📋 全部顯示 (${basePool.length})` },
      { id: "mock10", label: `🎲 隨機抽 10 題模擬測驗` },
      { id: "wrong", label: `❌ 只看錯題 (${stats.wrong})` },
      { id: "unanswered", label: `◷ 尚未作答 (${stats.unanswered})` }
    ]
      .map((m) => `<button type="button" class="chip ${quizMode === m.id ? "active" : ""}" data-qmode="${m.id}">${m.label}</button>`)
      .join("");

    const statsBarHtml = (st, gSt) => `
      <div class="linked-bar" style="margin:0 0 16px;justify-content:space-between;background:var(--bg-soft)">
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
          <span class="pill">目前題池 ${st.total} 題</span>
          <span class="pill pill-muted">已作答 ${st.answered} 題</span>
          <span class="pill" style="background:#e6f4ea;color:#1e6b3a">✅ 答對 ${st.correct}</span>
          <span class="pill pill-warm">❌ 錯題 ${st.wrong}</span>
          <span class="pill pill-honey">🎯 正確率 ${st.answered ? st.accuracy + "%" : "—"}</span>
        </div>
        <span style="font-size:12px;color:var(--ink-muted)">全站官方題庫累積進度：${gSt.answered} / ${gSt.total} 題</span>
      </div>
    `;

    root.innerHTML = `
      <section class="panel">
        <div class="section-header">
          <div>
            <h2>✍️ 115 學年度國小教甄／教檢官方真題庫</h2>
            <p>100% 收錄 <strong>115 學年度官方歷屆試題共 ${DATA.quizzes.length} 題</strong>（國小教檢＋新北、臺北、桃園、高雄、中區聯盟教育專業科目，已依官方試題疑義釋復與最終標準答案核對，完全排除非教育題與自編題）；答錯即可一鍵回讀對應筆記。</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            ${quizMode === "mock10" ? '<button type="button" class="btn btn-warm btn-sm" id="rerollMockBtn">🔄 重新抽 10 題</button>' : ""}
            <button type="button" class="btn btn-sm" id="resetQuizBtn">↻ 重設作答紀錄</button>
          </div>
        </div>
        <div id="quizStatsBar">${statsBarHtml(stats, globalStats)}</div>
        <div class="filter-bar">
          <div class="chip-row">${examChips}</div>
          <div class="chip-row">${subjChips}</div>
          <div class="chip-row">${modeChips}</div>
        </div>
        <div id="quizList"></div>
      </section>
    `;

    const refreshStatsBar = () => {
      const bar = document.getElementById("quizStatsBar");
      if (bar) {
        const curSt = computeQuizStats(basePool);
        const curGSt = computeQuizStats(DATA.quizzes);
        bar.innerHTML = statsBarHtml(curSt, curGSt);
        const wrongChip = root.querySelector('[data-qmode="wrong"]');
        const unansChip = root.querySelector('[data-qmode="unanswered"]');
        if (wrongChip) wrongChip.textContent = `❌ 只看錯題 (${curSt.wrong})`;
        if (unansChip) unansChip.textContent = `◷ 尚未作答 (${curSt.unanswered})`;
      }
    };

    const rerollBtn = document.getElementById("rerollMockBtn");
    if (rerollBtn) {
      rerollBtn.addEventListener("click", () => {
        rollMock10(basePool);
        showToast("已重新隨機抽出 10 題官方真題！");
        renderQuiz(root);
      });
    }

    document.getElementById("resetQuizBtn").addEventListener("click", () => {
      state.quizAnswers = {};
      saveState();
      showToast("已清除本機作答紀錄");
      renderQuiz(root);
    });
    root.querySelectorAll("[data-qexam]").forEach((btn) => {
      btn.addEventListener("click", () => {
        quizExamFilter = btn.getAttribute("data-qexam");
        mock10Ids = [];
        renderQuiz(root);
      });
    });
    root.querySelectorAll("[data-qf]").forEach((btn) => {
      btn.addEventListener("click", () => {
        quizFilter = btn.getAttribute("data-qf");
        mock10Ids = [];
        renderQuiz(root);
      });
    });
    root.querySelectorAll("[data-qmode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextMode = btn.getAttribute("data-qmode");
        quizMode = nextMode;
        if (nextMode === "mock10") rollMock10(basePool);
        renderQuiz(root);
      });
    });

    const container = document.getElementById("quizList");
    if (!list.length) {
      const emptyMsg =
        quizMode === "wrong"
          ? "太棒了！目前篩選範圍內沒有錯題紀錄 🎉"
          : quizMode === "unanswered"
          ? "您已完成目前篩選範圍內的所有題目 🎉"
          : "目前篩選條件下尚無題目，請切換考區或考科。";
      container.innerHTML = `<div class="card"><p>${emptyMsg}</p></div>`;
      return;
    }
    list.forEach((q, idx) => container.appendChild(buildQuizElement(q, idx + 1, refreshStatsBar)));
  }

  function buildQuizElement(q, num, onAnswered) {
    const subj = subjectMap.get(q.subject);
    const chosen = state.quizAnswers[q.id];
    const answered = typeof chosen === "number";

    const el = document.createElement("article");
    el.className = "quiz-card";
    el.innerHTML = `
      <div class="card-top" style="margin-bottom:8px">
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
          <span class="pill" style="background:${subj.tint};color:${subj.accent}">${subj.icon} ${escapeHtml(subj.name)} · 第 ${num} 題</span>
          <span class="pill pill-warm">🏛️ ${escapeHtml(q.examLabel || "115 官方真題")}</span>
        </div>
        <span style="font-size:11.5px;color:var(--ink-muted)">${escapeHtml(q.examMeta || q.source || "")}</span>
      </div>
      <div class="quiz-q" style="font-weight:700;font-size:15.5px;white-space:pre-line">${escapeHtml(q.question)}</div>
      <div class="quiz-options">
        ${q.options
          .map((opt, i) => {
            let cls = "quiz-opt";
            if (answered) {
              if (i === q.answer) cls += " correct";
              else if (i === chosen) cls += " wrong";
            }
            const label = String.fromCharCode(65 + i);
            return `<button type="button" class="${cls}" data-opt="${i}" ${answered ? "disabled" : ""}>(${label}) ${escapeHtml(opt)}</button>`;
          })
          .join("")}
      </div>
      ${
        answered
          ? `<div class="quiz-exp">
              <strong>${chosen === q.answer ? "✅ 答對了！" : `❌ 正確答案為 (${String.fromCharCode(65 + q.answer)})`}</strong>
              <div style="margin-top:4px;white-space:pre-line">${escapeHtml(q.explanation)}</div>
              ${q.noteId && noteMap.has(q.noteId) ? `<div style="margin-top:8px"><button type="button" class="btn btn-sm" data-open-note="${escapeHtml(q.noteId)}">📖 回讀對應筆記</button></div>` : ""}
            </div>`
          : ""
      }
    `;

    el.querySelectorAll("[data-opt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.quizAnswers[q.id] = Number(btn.getAttribute("data-opt"));
        saveState();
        const updated = buildQuizElement(q, num, onAnswered);
        el.replaceWith(updated);
        if (typeof onAnswered === "function") onAnswered();
      });
    });

    bindResourceButtons(el);
    renderInlineMath(el);
    return el;
  }

  // === 7. 互動遊戲館（Padlet Arcade 外部工具整合與內嵌視覺展示頁） ===
  const gameActiveShot = {};

  function openGameShotModal(gameId, shotIdx = 0) {
    const games = Array.isArray(DATA.games) ? DATA.games : DATA.games ? [DATA.games] : [];
    const g = games.find((x) => x.id === gameId);
    if (!g || !Array.isArray(g.screenshots) || !g.screenshots.length) return;
    const total = g.screenshots.length;
    const idx = ((shotIdx % total) + total) % total;
    const shot = g.screenshots[idx];
    openModal({
      badge: `🎮 ${shot.badge}`,
      title: `${g.title}｜${shot.title}`,
      actionsHtml: `
        <button type="button" class="btn btn-sm" id="shotPrevBtn">‹ 上一張</button>
        <button type="button" class="btn btn-sm" id="shotNextBtn">下一張 ›</button>
        <a class="btn btn-warm btn-sm" href="${escapeHtml(g.url)}" target="_blank" rel="noopener">新分頁開玩 ↗</a>
      `,
      renderBody: (body) => {
        body.innerHTML = `
          <img class="preview-img-full" style="max-width:100%" src="${escapeHtml(shot.file)}" alt="${escapeHtml(shot.title)}" />
          <div class="linked-bar" style="margin:14px 0 0;justify-content:space-between">
            <span><strong>${escapeHtml(shot.badge)}</strong> — ${escapeHtml(shot.caption)}</span>
            <span class="pill pill-muted">${idx + 1} / ${total}</span>
          </div>
        `;
      }
    });
    document.getElementById("shotPrevBtn").addEventListener("click", () => openGameShotModal(gameId, idx - 1));
    document.getElementById("shotNextBtn").addEventListener("click", () => openGameShotModal(gameId, idx + 1));
  }

  function renderGames(root) {
    const games = Array.isArray(DATA.games) ? DATA.games : DATA.games ? [DATA.games] : [];

    const gameCardsHtml = games
      .map((g) => {
        const linkedSlides = (g.recommendedSlides || []).map((id) => slideMap.get(id)).filter(Boolean);
        const shots = Array.isArray(g.screenshots) ? g.screenshots : [];
        const curIdx = typeof gameActiveShot[g.id] === "number" ? gameActiveShot[g.id] : 0;
        const curShot = shots[curIdx] || shots[0];

        const showcaseHtml = shots.length
          ? `<div class="game-showcase" data-showcase="${escapeHtml(g.id)}">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
                <span class="pill pill-honey">🖼️ 遊戲畫面免跳轉展示牆（共 ${shots.length} 張實機截圖）</span>
                <span style="font-size:12px;color:var(--ink-muted)">不用點外部網址即可完整預覽遊戲特色・點擊大圖可放大</span>
              </div>
              <div class="game-stage-wrap" data-stage-zoom="${escapeHtml(g.id)}">
                <img class="game-stage-img" data-stage-img="${escapeHtml(g.id)}" src="${escapeHtml(curShot.file)}" alt="${escapeHtml(curShot.title)}" />
                ${
                  shots.length > 1
                    ? `<button type="button" class="game-stage-nav prev" data-stage-prev="${escapeHtml(g.id)}" aria-label="上一張">‹</button>
                       <button type="button" class="game-stage-nav next" data-stage-next="${escapeHtml(g.id)}" aria-label="下一張">›</button>`
                    : ""
                }
              </div>
              <div class="game-stage-caption">
                <div>
                  <span class="pill" data-stage-badge="${escapeHtml(g.id)}">${escapeHtml(curShot.badge)}</span>
                  <h4 data-stage-title="${escapeHtml(g.id)}">${escapeHtml(curShot.title)}</h4>
                  <p data-stage-cap="${escapeHtml(g.id)}">${escapeHtml(curShot.caption)}</p>
                </div>
                <button type="button" class="btn btn-sm" data-stage-zoom-btn="${escapeHtml(g.id)}">🔍 放大全螢幕檢視</button>
              </div>
              <div class="game-thumb-grid">
                ${shots
                  .map(
                    (s, i) => `
                      <button type="button" class="game-thumb-btn ${i === curIdx ? "active" : ""}" data-pick-shot="${escapeHtml(g.id)}::${i}">
                        <img src="${escapeHtml(s.file)}" alt="${escapeHtml(s.title)}" loading="lazy" />
                        <span>${escapeHtml(s.badge)}</span>
                      </button>
                    `
                  )
                  .join("")}
              </div>
            </div>`
          : "";

        return `<article class="card" style="padding:22px;gap:14px">
          <div class="card-top">
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <span class="pill pill-warm">🕹️ ${escapeHtml(g.platform)}</span>
              <span class="pill">${escapeHtml(g.genre)}</span>
              <span class="pill pill-honey">${escapeHtml(g.subjectLabel || "綜合挑戰")}</span>
            </div>
            <span class="pill pill-muted">免註冊・公開可玩</span>
          </div>
          <h3 style="font-family:'Noto Serif TC',serif;font-size:24px">${escapeHtml(g.title)}</h3>
          <p style="font-size:15px;color:var(--ink-2)">${escapeHtml(g.summary)}</p>
          ${showcaseHtml}
          <div class="tags-row">
            ${(g.features || []).map((f) => `<span class="tag-chip">${escapeHtml(f)}</span>`).join("")}
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:4px">
            <a class="btn btn-warm" href="${escapeHtml(g.url)}" target="_blank" rel="noopener">🎮 新分頁全螢幕開始冒險 ↗</a>
            <button type="button" class="btn btn-primary" data-embed-game="${escapeHtml(g.id)}">🖥️ 站內視窗嵌入試玩</button>
            <button type="button" class="btn" data-goto-quiz="1">✍️ 搭配站內 115 官方真題庫 (${DATA.quizzes.length} 題)</button>
          </div>
          ${
            linkedSlides.length
              ? `<div class="linked-bar" style="margin:6px 0 0">
                  <strong>🎞️ 挑戰前速翻 16:9 教學簡報：</strong>
                  ${linkedSlides.map((s) => `<button type="button" class="btn btn-sm" data-open-slide="${escapeHtml(s.id)}">${escapeHtml(s.title)}</button>`).join("")}
                </div>`
              : ""
          }
        </article>`;
      })
      .join("");

    root.innerHTML = `
      <section class="panel">
        <div class="section-header">
          <div>
            <h2>🎮 教甄互動遊戲館（Padlet Arcade 實機展示 × 整合模組）</h2>
            <p>免點外部網址即可直接於站內預覽《教甄冒險島》主畫面、六大考科地圖、怪物對戰與 115 五大考區挑戰模式；想親自上場也可一鍵全螢幕暢玩！</p>
          </div>
          <span class="pill">已接入 ${games.length} 款互動遊戲</span>
        </div>

        <div style="display:flex;flex-direction:column;gap:18px">
          ${gameCardsHtml}
          <div class="card" style="background:var(--bg-soft)">
            <h3>🧩 模組化外部工具擴充機制</h3>
            <p>本館完全由宣告式設定檔 <code>config/games.json</code> 驅動（含實機展示截圖陣列 <code>screenshots</code>）。未來若新增第 2、第 3 款作品，只需在設定檔補上標題、網址、展示圖與對應主題 ID，執行 <code>scripts/build.ps1</code> 即自動上線，無須重寫網站主架構。</p>
          </div>
        </div>
      </section>
    `;

    const switchShot = (gid, nextIdx) => {
      const g = games.find((x) => x.id === gid);
      if (!g || !Array.isArray(g.screenshots) || !g.screenshots.length) return;
      const total = g.screenshots.length;
      const idx = ((nextIdx % total) + total) % total;
      gameActiveShot[gid] = idx;
      const s = g.screenshots[idx];
      const img = root.querySelector(`[data-stage-img="${CSS.escape(gid)}"]`);
      const badge = root.querySelector(`[data-stage-badge="${CSS.escape(gid)}"]`);
      const title = root.querySelector(`[data-stage-title="${CSS.escape(gid)}"]`);
      const cap = root.querySelector(`[data-stage-cap="${CSS.escape(gid)}"]`);
      if (img) {
        img.src = s.file;
        img.alt = s.title;
      }
      if (badge) badge.textContent = s.badge;
      if (title) title.textContent = s.title;
      if (cap) cap.textContent = s.caption;
      root.querySelectorAll(`[data-pick-shot^="${CSS.escape(gid)}::"]`).forEach((b) => {
        const bi = Number(b.getAttribute("data-pick-shot").split("::")[1]);
        b.classList.toggle("active", bi === idx);
      });
    };

    root.querySelectorAll("[data-pick-shot]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [gid, sidx] = btn.getAttribute("data-pick-shot").split("::");
        switchShot(gid, Number(sidx) || 0);
      });
    });
    root.querySelectorAll("[data-stage-prev]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const gid = btn.getAttribute("data-stage-prev");
        switchShot(gid, (gameActiveShot[gid] || 0) - 1);
      });
    });
    root.querySelectorAll("[data-stage-next]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const gid = btn.getAttribute("data-stage-next");
        switchShot(gid, (gameActiveShot[gid] || 0) + 1);
      });
    });
    root.querySelectorAll("[data-stage-zoom]").forEach((wrap) => {
      wrap.addEventListener("click", () => {
        const gid = wrap.getAttribute("data-stage-zoom");
        openGameShotModal(gid, gameActiveShot[gid] || 0);
      });
    });
    root.querySelectorAll("[data-stage-zoom-btn]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const gid = btn.getAttribute("data-stage-zoom-btn");
        openGameShotModal(gid, gameActiveShot[gid] || 0);
      });
    });

    root.querySelectorAll("[data-embed-game]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const g = games.find((x) => x.id === btn.getAttribute("data-embed-game"));
        if (!g) return;
        openModal({
          badge: `🕹️ ${g.platform}`,
          title: g.title,
          actionsHtml: `<a class="btn btn-warm btn-sm" href="${escapeHtml(g.url)}" target="_blank" rel="noopener">新分頁全螢幕開啟 ↗</a>`,
          renderBody: (body) => {
            body.innerHTML = `
              <div class="linked-bar" style="margin-bottom:12px">
                <span>💡 <strong>提示</strong>：若瀏覽器因第三方安全策略限制站內框線載入，請直接點擊右上角「<strong>新分頁全螢幕開啟 ↗</strong>」以獲得最佳遊戲畫面與操作流暢度。</span>
              </div>
              <iframe class="preview-iframe" src="${escapeHtml(g.url)}" title="${escapeHtml(g.title)}" allow="fullscreen; autoplay" referrerpolicy="no-referrer-when-downgrade"></iframe>
            `;
          }
        });
      });
    });

    root.querySelectorAll("[data-goto-quiz]").forEach((btn) => {
      btn.addEventListener("click", () => navigate("quiz"));
    });
    bindResourceButtons(root);
  }

  // === Modal 與跨資源操作 ===
  function openModal({ badge, title, actionsHtml = "", renderBody }) {
    document.getElementById("modalBadge").textContent = badge;
    document.getElementById("modalTitle").textContent = title;
    document.getElementById("modalActions").innerHTML = actionsHtml;
    const body = document.getElementById("modalBody");
    body.innerHTML = "";
    renderBody(body);
    document.getElementById("modalBackdrop").hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    document.getElementById("modalBackdrop").hidden = true;
    document.getElementById("modalBody").innerHTML = "";
    document.body.style.overflow = "";
  }

  function toggleBookmark(noteId) {
    const idx = state.bookmarks.indexOf(noteId);
    if (idx >= 0) {
      state.bookmarks.splice(idx, 1);
      showToast("已取消收藏");
    } else {
      state.bookmarks.push(noteId);
      showToast("已加入我的收藏 ★");
    }
    saveState();
  }

  function toggleRead(noteId) {
    const idx = state.readNotes.indexOf(noteId);
    if (idx >= 0) {
      state.readNotes.splice(idx, 1);
      showToast("已標記為未讀");
    } else {
      state.readNotes.push(noteId);
      showToast("已標記為已讀 ✓");
    }
    saveState();
  }

  function openNoteModal(noteId) {
    const note = noteMap.get(noteId);
    if (!note) return;
    if (!state.readNotes.includes(noteId)) {
      state.readNotes.push(noteId);
      saveState();
    }
    const subj = subjectMap.get(note.subject);
    const isFav = state.bookmarks.includes(noteId);
    const noteTopics = getTopicsForNote(noteId);
    const linkedSlides = noteTopics.flatMap((t) => t.slideIds).map((id) => slideMap.get(id)).filter(Boolean);
    const linkedCards = noteTopics.flatMap((t) => t.cardIds).map((id) => cardMap.get(id)).filter(Boolean);
    const noteQuizzes = getQuizzesForNote(noteId);

    openModal({
      badge: `${subj.icon} ${subj.name}`,
      title: note.title,
      actionsHtml: `
        <button type="button" class="btn btn-sm" id="modalFavBtn">${isFav ? "★ 已收藏" : "☆ 收藏"}</button>
        <button type="button" class="btn btn-sm" id="modalReadBtn">✓ 已讀</button>
      `,
      renderBody: (body) => {
        if (linkedSlides.length || linkedCards.length) {
          const bar = document.createElement("div");
          bar.className = "linked-bar";
          bar.innerHTML = `<strong>🔗 本主題關聯資源：</strong>
            ${linkedSlides.map((s) => `<button type="button" class="btn btn-sm" data-open-slide="${escapeHtml(s.id)}">🎞️ ${escapeHtml(s.title)}</button>`).join("")}
            ${linkedCards
              .map((c) => {
                let s = "";
                if (c.htmlFile) s += `<button type="button" class="btn btn-sm" data-open-card-html="${escapeHtml(c.id)}">📄 HTML 講義</button> `;
                if (c.pngFile) s += `<button type="button" class="btn btn-warm btn-sm" data-open-card-png="${escapeHtml(c.id)}">🖼️ A4 手繪圖卡</button>`;
                return s;
              })
              .join("")}`;
          bindResourceButtons(bar);
          body.appendChild(bar);
        }

        const metaInfo = document.createElement("p");
        metaInfo.style.cssText = "font-size:12.5px;color:var(--ink-muted);margin-bottom:14px;";
        const pagesStr = note.pages && note.pages.length ? ` ｜ 來源頁碼：p.${note.pages.join(", ")}` : "";
        metaInfo.textContent = `原始來源專案：${note.originRepo} ｜ 分類：${note.category} ｜ 更新日期：${note.updated}${pagesStr}`;
        body.appendChild(metaInfo);

        const mdWrap = document.createElement("div");
        mdWrap.className = "md-body";
        renderMarkdownWithMath(note.content, mdWrap);
        body.appendChild(mdWrap);

        if (noteQuizzes.length) {
          const qHeading = document.createElement("h3");
          qHeading.textContent = `🏛️ 關聯 115 官方歷屆考題（${noteQuizzes.length} 題）`;
          qHeading.style.cssText = "margin:24px 0 10px;color:var(--sage);";
          body.appendChild(qHeading);
          noteQuizzes.forEach((q, idx) => body.appendChild(buildQuizElement(q, idx + 1)));
        }
      }
    });

    document.getElementById("modalFavBtn").addEventListener("click", (e) => {
      toggleBookmark(noteId);
      e.target.textContent = state.bookmarks.includes(noteId) ? "★ 已收藏" : "☆ 收藏";
    });
    document.getElementById("modalReadBtn").addEventListener("click", (e) => {
      toggleRead(noteId);
      e.target.textContent = state.readNotes.includes(noteId) ? "✓ 已讀" : "○ 未讀";
    });
  }

  function openSlideModal(slideId) {
    const slide = slideMap.get(slideId);
    if (!slide) return;
    const subj = subjectMap.get(slide.subject);
    openModal({
      badge: `🎞️ ${subj.name}簡報`,
      title: slide.title,
      actionsHtml: `<a class="btn btn-primary btn-sm" href="${escapeHtml(slide.file)}" target="_blank" rel="noopener">新分頁全螢幕 ↗</a>`,
      renderBody: (body) => {
        body.innerHTML = `<iframe class="preview-iframe" src="${escapeHtml(slide.file)}" title="${escapeHtml(slide.title)}"></iframe>`;
      }
    });
  }

  function openCardHtmlModal(cardId) {
    const card = cardMap.get(cardId);
    if (!card || !card.htmlFile) return;
    openModal({
      badge: `📄 單頁講義 #${card.code}`,
      title: card.title,
      actionsHtml: `<a class="btn btn-primary btn-sm" href="${escapeHtml(card.htmlFile)}" target="_blank" rel="noopener">新分頁開啟／列印 A4 ↗</a>`,
      renderBody: (body) => {
        body.innerHTML = `<iframe class="preview-iframe" src="${escapeHtml(card.htmlFile)}" title="${escapeHtml(card.title)}"></iframe>`;
      }
    });
  }

  function openCardPngModal(cardId) {
    const card = cardMap.get(cardId);
    if (!card || !card.pngFile) return;
    openModal({
      badge: `🖼️ 手繪圖卡 #${card.code}`,
      title: card.title,
      actionsHtml: `<a class="btn btn-warm btn-sm" href="${escapeHtml(card.pngFile)}" download>⬇ 下載高解析 PNG</a>`,
      renderBody: (body) => {
        body.innerHTML = `<img class="preview-img-full" src="${escapeHtml(card.pngFile)}" alt="${escapeHtml(card.title)}" />`;
      }
    });
  }

  function bindResourceButtons(scope) {
    scope.querySelectorAll("[data-open-note]").forEach((btn) => {
      btn.addEventListener("click", () => openNoteModal(btn.getAttribute("data-open-note")));
    });
    scope.querySelectorAll("[data-open-slide]").forEach((btn) => {
      btn.addEventListener("click", () => openSlideModal(btn.getAttribute("data-open-slide")));
    });
    scope.querySelectorAll("[data-open-card-html]").forEach((btn) => {
      btn.addEventListener("click", () => openCardHtmlModal(btn.getAttribute("data-open-card-html")));
    });
    scope.querySelectorAll("[data-open-card-png]").forEach((btn) => {
      btn.addEventListener("click", () => openCardPngModal(btn.getAttribute("data-open-card-png")));
    });
    scope.querySelectorAll("[data-open-topic-quiz]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const topic = DATA.topics.find((t) => t.id === btn.getAttribute("data-open-topic-quiz"));
        if (topic) {
          quizExamFilter = "all";
          quizMode = "all";
          quizFilter = topic.subject;
          navigate("quiz");
        }
      });
    });
  }

  function applyHashRoute() {
    const rawHash = decodeURIComponent((window.location.hash || "").replace(/^#/, ""));
    if (!rawHash) return;
    if (rawHash.startsWith("note=")) {
      const noteId = rawHash.slice(5);
      currentView = "wiki";
      renderChrome();
      renderView();
      if (noteMap.has(noteId)) openNoteModal(noteId);
      return;
    }
    if (DATA.modules.some((m) => m.id === rawHash)) {
      currentView = rawHash;
      renderChrome();
      renderView();
    }
  }

  // Init
  applyTheme();
  renderChrome();
  renderView();
  applyHashRoute();
  window.addEventListener("hashchange", applyHashRoute);

  document.getElementById("brandLink").addEventListener("click", (e) => {
    e.preventDefault();
    navigate("home");
  });
  document.getElementById("themeToggle").addEventListener("click", () => {
    state.theme = state.theme === "dark" ? "light" : "dark";
    saveState();
    applyTheme();
  });
  document.getElementById("modalClose").addEventListener("click", closeModal);
  document.getElementById("modalBackdrop").addEventListener("click", (e) => {
    if (e.target.id === "modalBackdrop") closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !document.getElementById("modalBackdrop").hidden) closeModal();
  });
})();
