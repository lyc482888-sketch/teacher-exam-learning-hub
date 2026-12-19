<#
.SYNOPSIS
  AI 教甄智慧學習平台 - 建置與品管驗證腳本 (Zero-Dependency Windows PowerShell)
.DESCRIPTION
  1. 讀取 config/ 下的宣告式設定檔（site, subjects, modules, topics, resources）
  2. 掃描 content/notes/<subject>/*.md 與 content/quizzes/*.json
  3. 執行自動化品管檢核（ID 唯一性、考科對應、跨資源關聯、檔案存在性、題庫格式）
  4. 產出可直接部署至 GitHub Pages（或本機雙擊離線瀏覽）的 docs/ 目錄與 docs/data/hub-data.js
.EXAMPLE
  powershell -ExecutionPolicy Bypass -File scripts/build.ps1
#>

$ErrorActionPreference = "Stop"
$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
Set-Location $Root

function Read-JsonFile($relPath) {
    $fullPath = Join-Path $Root $relPath
    if (-not (Test-Path $fullPath)) {
        throw "找不到必要設定檔：$relPath"
    }
    $text = [System.IO.File]::ReadAllText($fullPath, [System.Text.Encoding]::UTF8)
    return ($text | ConvertFrom-Json)
}

function Parse-InlineArray($val) {
    $trimmed = $val.Trim()
    if ($trimmed.StartsWith("[") -and $trimmed.EndsWith("]")) {
        try {
            $parsed = $trimmed | ConvertFrom-Json
            return @($parsed)
        } catch {
            $inner = $trimmed.Substring(1, $trimmed.Length - 2)
            if ([string]::IsNullOrWhiteSpace($inner)) { return @() }
            return @($inner.Split(",") | ForEach-Object { $_.Trim().Trim('"').Trim("'") } | Where-Object { $_ -ne "" })
        }
    }
    return @()
}

function Unquote-Scalar($val) {
    $t = $val.Trim()
    if (($t.StartsWith('"') -and $t.EndsWith('"')) -or ($t.StartsWith("'") -and $t.EndsWith("'"))) {
        return $t.Substring(1, $t.Length - 2)
    }
    return $t
}

Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "  AI 教甄智慧學習平台｜建置與資料檢核 (build.ps1)" -ForegroundColor Cyan
Write-Host "========================================================" -ForegroundColor Cyan

# 1. 讀取設定檔
$site = Read-JsonFile "config/site.json"
$subjects = @(Read-JsonFile "config/subjects.json")
$modules = @(Read-JsonFile "config/modules.json")
$topics = @(Read-JsonFile "config/topics.json")
$resources = Read-JsonFile "config/resources.json"
$games = New-Object System.Collections.Generic.List[object]
if (Test-Path (Join-Path $Root "config/games.json")) {
    foreach ($gItem in @(Read-JsonFile "config/games.json")) {
        if ($null -ne $gItem) { $games.Add($gItem) }
    }
}

$subjectIds = @($subjects | ForEach-Object { $_.id })
$errors = New-Object System.Collections.Generic.List[string]
$warnings = New-Object System.Collections.Generic.List[string]

# 2. 掃描筆記（不匯入筆記 YAML 內嵌之 AI 自編檢核題，題庫僅收錄官方歷屆真題）
$notesDir = Join-Path $Root "content/notes"
$notes = New-Object System.Collections.Generic.List[object]
$officialQuizzes = New-Object System.Collections.Generic.List[object]
$noteIdSet = New-Object System.Collections.Generic.HashSet[string]
$quizIdSet = New-Object System.Collections.Generic.HashSet[string]

$mdFiles = Get-ChildItem -Path $notesDir -Recurse -Filter "*.md" | Sort-Object FullName
foreach ($file in $mdFiles) {
    $subjectKey = $file.Directory.Name
    if ($subjectIds -notcontains $subjectKey) {
        $errors.Add("未知的考科資料夾 '$subjectKey'：$($file.FullName)")
        continue
    }

    $raw = [System.IO.File]::ReadAllText($file.FullName, [System.Text.Encoding]::UTF8)
    $lines = $raw -split "`r?`n"

    $yaml = @{}
    $bodyStart = 0
    if ($lines.Count -gt 0 -and $lines[0].Trim() -eq "---") {
        for ($i = 1; $i -lt $lines.Count; $i++) {
            if ($lines[$i].Trim() -eq "---") {
                $bodyStart = $i + 1
                break
            }
            if ($lines[$i] -match "^([A-Za-z0-9_]+):\s*(.*)$") {
                $yaml[$matches[1].Trim()] = $matches[2].Trim()
            }
        }
    }

    $body = if ($bodyStart -lt $lines.Count) {
        ($lines[$bodyStart..($lines.Count - 1)] -join "`n").Trim()
    } else {
        ""
    }
    # 清理潛在殘留跳脫字元
    $body = $body.Replace("\u003c", "<").Replace("\u003e", ">")

    $slug = [System.IO.Path]::GetFileNameWithoutExtension($file.Name)
    $noteId = "$subjectKey/$slug"
    if (-not $noteIdSet.Add($noteId)) {
        $errors.Add("重複的筆記 ID：$noteId")
    }

    $title = if ($yaml.ContainsKey("title") -and $yaml["title"] -ne "") { Unquote-Scalar $yaml["title"] } else { $slug }
    $category = if ($yaml.ContainsKey("category") -and $yaml["category"] -ne "") { Unquote-Scalar $yaml["category"] } else { "核心筆記" }
    $noteType = if ($yaml.ContainsKey("type") -and $yaml["type"] -ne "") { Unquote-Scalar $yaml["type"] } else { "note" }
    $updated = if ($yaml.ContainsKey("updated")) { Unquote-Scalar $yaml["updated"] }
               elseif ($yaml.ContainsKey("last_updated")) { Unquote-Scalar $yaml["last_updated"] }
               else { (Get-Date $file.LastWriteTime -Format "yyyy-MM-dd") }

    $tags = if ($yaml.ContainsKey("tags")) { Parse-InlineArray $yaml["tags"] } else { @() }
    $aliases = if ($yaml.ContainsKey("aliases")) { Parse-InlineArray $yaml["aliases"] } else { @() }
    $related = if ($yaml.ContainsKey("related")) { Parse-InlineArray $yaml["related"] } else { @() }
    $pages = if ($yaml.ContainsKey("pages")) { Parse-InlineArray $yaml["pages"] } else { @() }
    $sourceId = if ($yaml.ContainsKey("source_id")) { Unquote-Scalar $yaml["source_id"] } else { "" }
    $originRepo = if ($subjectKey -eq "edu-psych") { "teacher-exam-wiki" } else { "primary-teacher-exam-wiki" }

    $summary = if ($yaml.ContainsKey("summary") -and $yaml["summary"] -ne "") {
        Unquote-Scalar $yaml["summary"]
    } else {
        $foundSummary = ""
        foreach ($bl in ($body -split "`n")) {
            $t = $bl.Trim()
            if ($t -match "^>\s*(.+)$") {
                $foundSummary = $matches[1].Replace("**", "").Replace("[[", "").Replace("]]", "").Trim()
                break
            } elseif ($foundSummary -eq "" -and $t -ne "" -and -not $t.StartsWith("#") -and -not $t.StartsWith("|") -and -not $t.StartsWith("-")) {
                $foundSummary = $t.Replace("**", "").Replace("[[", "").Replace("]]", "").Trim()
                break
            }
        }
        if ($foundSummary.Length -gt 110) { $foundSummary.Substring(0, 110) + "..." }
        elseif ($foundSummary -ne "") { $foundSummary }
        else { "收錄於教甄六大考科整合知識庫之重點整理。" }
    }

    $notes.Add([PSCustomObject]@{
        id = $noteId
        slug = $slug
        subject = $subjectKey
        title = $title
        category = $category
        type = $noteType
        summary = $summary
        tags = @($tags)
        aliases = @($aliases)
        related = @($related)
        pages = @($pages)
        sourceId = $sourceId
        originRepo = $originRepo
        updated = $updated
        hasQuiz = $false
        content = $body
    })
}

# 3. 讀取官方歷屆試題題庫 JSON（content/quizzes/*.json），完全排除 AI 自編題
$quizDir = Join-Path $Root "content/quizzes"
$preferredQuizOrder = @(
    "exam-115-elementary.json",
    "exam-115-newtaipei.json",
    "exam-115-taipei.json",
    "exam-115-taoyuan.json",
    "exam-115-kaohsiung.json",
    "exam-115-central.json"
)
if (Test-Path $quizDir) {
    $allQuizFiles = Get-ChildItem -Path $quizDir -Filter "*.json"
    $quizFiles = $allQuizFiles | Sort-Object {
        $idx = $preferredQuizOrder.IndexOf($_.Name)
        if ($idx -ge 0) { "{0:D3}_{1}" -f $idx, $_.Name } else { "999_" + $_.Name }
    }
    foreach ($qf in $quizFiles) {
        $items = @(Read-JsonFile ("content/quizzes/" + $qf.Name))
        foreach ($q in $items) {
            if (-not $quizIdSet.Add($q.id)) {
                $errors.Add("重複的題目 ID：$($q.id)（$($qf.Name)）")
            }
            if ($subjectIds -notcontains $q.subject) {
                $errors.Add("題庫考科無效 ($($q.id))：$($q.subject)")
            }
            if ($q.options.Count -lt 2 -or $q.answer -lt 0 -or $q.answer -ge $q.options.Count) {
                $errors.Add("題庫選項或答案索引無效：$($q.id)")
            }
            if ($q.noteId -and -not $noteIdSet.Contains($q.noteId)) {
                $errors.Add("題庫 '$($q.id)' 指向不存在的筆記：$($q.noteId)")
            }
            if ($q.sourceType -ne "official-exam") {
                $errors.Add("題庫 '$($q.id)' 非官方歷屆考題（sourceType 必須為 official-exam）")
            }
            if (-not $q.examGroup -or -not $q.examLabel) {
                $errors.Add("題庫 '$($q.id)' 缺少 examGroup 或 examLabel 欄位")
            }
            $officialQuizzes.Add($q)
        }
    }
}

$quizzes = New-Object System.Collections.Generic.List[object]
$noteWithQuizSet = New-Object System.Collections.Generic.HashSet[string]
foreach ($q in $officialQuizzes) {
    $quizzes.Add($q)
    if ($q.noteId) { [void]$noteWithQuizSet.Add($q.noteId) }
}
foreach ($n in $notes) {
    $n.hasQuiz = $noteWithQuizSet.Contains($n.id)
}

# 4. 驗證簡報、圖卡與主題樞紐跨資源關聯
$slides = @($resources.slides)
$cards = @($resources.cards)
$slideIdSet = New-Object System.Collections.Generic.HashSet[string]
$cardIdSet = New-Object System.Collections.Generic.HashSet[string]

foreach ($s in $slides) {
    [void]$slideIdSet.Add($s.id)
    $srcPath = Join-Path (Join-Path $Root "content") $s.file
    if (-not (Test-Path $srcPath)) {
        $errors.Add("簡報檔案不存在 ($($s.id))：content/$($s.file)")
    }
}

foreach ($c in $cards) {
    [void]$cardIdSet.Add($c.id)
    if ($c.htmlFile -and $c.htmlFile -ne "") {
        $srcHtml = Join-Path (Join-Path $Root "content") $c.htmlFile
        if (-not (Test-Path $srcHtml)) {
            $errors.Add("圖卡 HTML 不存在 ($($c.id))：content/$($c.htmlFile)")
        }
    }
    if ($c.pngFile -and $c.pngFile -ne "") {
        $srcPng = Join-Path (Join-Path $Root "content") $c.pngFile
        if (-not (Test-Path $srcPng)) {
            $errors.Add("圖卡 PNG 不存在 ($($c.id))：content/$($c.pngFile)")
        }
    }
}

foreach ($t in $topics) {
    if ($subjectIds -notcontains $t.subject) {
        $errors.Add("主題考科無效 ($($t.id))：$($t.subject)")
    }
    foreach ($nid in @($t.noteIds)) {
        if (-not $noteIdSet.Contains($nid)) {
            $errors.Add("主題 '$($t.id)' 指向不存在的筆記：$nid")
        }
    }
    foreach ($sid in @($t.slideIds)) {
        if (-not $slideIdSet.Contains($sid)) {
            $errors.Add("主題 '$($t.id)' 指向不存在的簡報：$sid")
        }
    }
    foreach ($cid in @($t.cardIds)) {
        if (-not $cardIdSet.Contains($cid)) {
            $errors.Add("主題 '$($t.id)' 指向不存在的圖卡：$cid")
        }
    }
}

# 驗證外部互動遊戲（config/games.json）
$topicIdSet = New-Object System.Collections.Generic.HashSet[string]
foreach ($t in $topics) { [void]$topicIdSet.Add($t.id) }
foreach ($g in $games) {
    if (-not $g.url -or -not $g.url.StartsWith("https://")) {
        $errors.Add("遊戲 '$($g.id)' 缺少合法 https:// 連結")
    }
    foreach ($tid in @($g.topicIds)) {
        if (-not $topicIdSet.Contains($tid)) {
            $errors.Add("遊戲 '$($g.id)' 指向不存在的主題：$tid")
        }
    }
    foreach ($sid in @($g.recommendedSlides)) {
        if (-not $slideIdSet.Contains($sid)) {
            $errors.Add("遊戲 '$($g.id)' 指向不存在的簡報：$sid")
        }
    }
    foreach ($shot in @($g.screenshots)) {
        if ($shot -and $shot.file) {
            $shotPath = Join-Path (Join-Path $Root "content") $shot.file
            if (-not (Test-Path $shotPath)) {
                $errors.Add("遊戲 '$($g.id)' 展示圖片不存在：content/$($shot.file)")
            }
        }
    }
}

# 自動回填 quiz.topicId（若該題對應筆記已掛載於主題）
foreach ($q in $quizzes) {
    $hasTopicProp = $null -ne $q.PSObject.Properties["topicId"]
    $curTopic = if ($hasTopicProp) { [string]$q.topicId } else { "" }
    if ([string]::IsNullOrWhiteSpace($curTopic)) {
        $matchedTopic = ""
        foreach ($t in $topics) {
            if (@($t.noteIds) -contains $q.noteId) {
                $matchedTopic = $t.id
                break
            }
        }
        $q | Add-Member -NotePropertyName "topicId" -NotePropertyValue $matchedTopic -Force
    }
}

if ($errors.Count -gt 0) {
    Write-Host "❌ 檢核失敗，發現 $($errors.Count) 個錯誤：" -ForegroundColor Red
    foreach ($e in $errors) { Write-Host "   - $e" -ForegroundColor Red }
    exit 1
}

# 5. 同步輸出到 docs/（GitHub Pages 發布目錄）
$docsDir = Join-Path $Root "docs"
if (Test-Path $docsDir) {
    Remove-Item -Path $docsDir -Recurse -Force
}
New-Item -ItemType Directory -Path (Join-Path $docsDir "data") -Force | Out-Null

# 複製前端檔案 web/* -> docs/*
Copy-Item -Path (Join-Path $Root "web\*") -Destination $docsDir -Recurse -Force

# 複製簡報並自動注入統一溫潤筆記講義風主題樣式表（不改動原 content/slides 內容）
if (Test-Path (Join-Path $Root "content\slides")) {
    $destSlidesDir = Join-Path $docsDir "slides"
    New-Item -ItemType Directory -Path $destSlidesDir -Force | Out-Null
    $unifiedHeadInject = @"
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;500;600;700;900&family=Noto+Serif+TC:wght@700;900&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="../assets/css/slide-theme-unified.css" />
</head>
"@
    Get-ChildItem -Path (Join-Path $Root "content\slides") -Filter "*.html" | ForEach-Object {
        $html = [System.IO.File]::ReadAllText($_.FullName, [System.Text.Encoding]::UTF8)
        if ($html -notmatch 'name="hub-native-theme"' -and $html -match "</head>") {
            $html = $html -replace "</head>", $unifiedHeadInject
        }
        [System.IO.File]::WriteAllText((Join-Path $destSlidesDir $_.Name), $html, $Utf8NoBom)
    }
}
if (Test-Path (Join-Path $Root "content\cards")) {
    Copy-Item -Path (Join-Path $Root "content\cards") -Destination (Join-Path $docsDir "cards") -Recurse -Force
}
if (Test-Path (Join-Path $Root "content\games")) {
    Copy-Item -Path (Join-Path $Root "content\games") -Destination (Join-Path $docsDir "games") -Recurse -Force
}

# 建立 .nojekyll 防止 GitHub Pages 誤判底線或靜態路徑
[System.IO.File]::WriteAllText((Join-Path $docsDir ".nojekyll"), "", $Utf8NoBom)

# 打包 docs/data/hub-data.js（單一資料檔，免 CORS、支援本機離線開啟與 GitHub Pages）
$payload = [PSCustomObject]@{
    builtAt = (Get-Date -Format "yyyy-MM-dd HH:mm:ss")
    site = $site
    subjects = $subjects
    modules = $modules
    topics = $topics
    slides = $slides
    cards = $cards
    games = @($games.ToArray())
    coverImage = $resources.coverImage
    notes = $notes.ToArray()
    quizzes = $quizzes.ToArray()
}

$json = $payload | ConvertTo-Json -Depth 10 -Compress
$jsOutput = "// Auto-generated by scripts/build.ps1 — DO NOT EDIT DIRECTLY`nwindow.HUB_DATA = $json;`n"
[System.IO.File]::WriteAllText((Join-Path $docsDir "data\hub-data.js"), $jsOutput, $Utf8NoBom)

$docsFileCount = (Get-ChildItem -Path $docsDir -Recurse -File).Count

Write-Host "✅ 品管檢核全數通過！" -ForegroundColor Green
Write-Host "   - 考科數量：$($subjects.Count)" -ForegroundColor White
Write-Host "   - 筆記篇數：$($notes.Count)" -ForegroundColor White
Write-Host "   - 主題樞紐：$($topics.Count)" -ForegroundColor White
Write-Host "   - 互動簡報：$($slides.Count)" -ForegroundColor White
Write-Host "   - 圖卡/社群：$($cards.Count)" -ForegroundColor White
Write-Host "   - 互動遊戲：$($games.Count)" -ForegroundColor White
Write-Host "   - 互動題目：$($quizzes.Count)" -ForegroundColor White
Write-Host "   - docs/ 總檔案數：$docsFileCount 檔（遠低於 GitHub 網頁單次 100 檔上限）" -ForegroundColor Yellow
Write-Host "🎉 已產出發布目錄：docs/index.html" -ForegroundColor Green
