from __future__ import annotations

import html
import json
import re
from datetime import date, datetime, timezone
from pathlib import Path

import markdown
import yaml


ROOT = Path(__file__).resolve().parents[1]
CONTENT_DIR = ROOT / "content" / "field-notes-src"
MEDIUM_IMPORT_DIR = ROOT / "content" / "medium-field-notes"
OUTPUT_DIR = ROOT / "field-notes"
INDEX_PATH = ROOT / "data" / "field-notes.json"
SLUG_PATTERN = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
LEADING_PARAGRAPH_PATTERN = re.compile(
    r"^\s*<p>(?P<body>.*?)</p>", re.IGNORECASE | re.DOTALL
)
TOP_DISCLAIMER_TEXT = (
    "Disclaimer: The opinions expressed in my writings are my own and do not "
    "represent the organizations I am affiliated with. I do not use AI to draft, "
    "write, or edit my articles. I do use AI for research assistance, occasional "
    "image generation, and final review."
)
TOP_DISCLAIMER_HTML = (
    '<p class="article-top-disclaimer"><em>Disclaimer: The opinions expressed in my '
    'writings are my own and do not represent the organizations I am affiliated with. '
    'I do not use AI to draft, write, or edit my articles. I do use AI for research '
    'assistance, occasional image generation, and final review.</em></p>'
)


def normalized_fragment_text(fragment: str) -> str:
    plain_text = re.sub(r"<[^>]+>", "", fragment)
    return re.sub(r"\s+", " ", html.unescape(plain_text).replace("\xa0", " ")).strip()


def starts_with_top_disclaimer(article_html: str) -> bool:
    match = LEADING_PARAGRAPH_PATTERN.match(article_html)
    if not match:
        return False
    return normalized_fragment_text(match.group("body")) == TOP_DISCLAIMER_TEXT


def parse_post(path: Path) -> tuple[dict, str]:
    raw = path.read_text(encoding="utf-8")
    if not raw.startswith("---\n"):
        raise ValueError("missing YAML front matter")

    try:
        _, front_matter, body = raw.split("---\n", 2)
    except ValueError as error:
        raise ValueError("front matter must end with ---") from error

    metadata = yaml.safe_load(front_matter) or {}
    missing = [key for key in ("title", "date") if not metadata.get(key)]
    if missing:
        raise ValueError(f"missing required field(s): {', '.join(missing)}")

    slug = metadata.get("slug") or path.stem
    if not SLUG_PATTERN.fullmatch(slug):
        raise ValueError(f"invalid slug: {slug}")

    post_date = metadata["date"]
    if isinstance(post_date, (date, datetime)):
        post_date = post_date.isoformat()[:10]
    else:
        post_date = str(post_date)
        date.fromisoformat(post_date)

    summary = str(metadata.get("summary", "")).strip()
    if not summary:
        plain_body = re.sub(r"[#*_>`\[\]()!-]", " ", body)
        summary = re.sub(r"\s+", " ", plain_body).strip()[:220].rstrip()

    metadata.update(
        {
            "slug": slug,
            "date": post_date,
            "summary": summary,
            "tags": [str(tag) for tag in metadata.get("tags", [])],
            "sample": bool(metadata.get("sample", False)),
            "topDisclaimer": bool(metadata.get("top_disclaimer", False)),
        }
    )
    return metadata, body.strip()


def article_page(metadata: dict, article_html: str) -> str:
    title = html.escape(metadata["title"])
    summary = html.escape(metadata["summary"])
    post_date = html.escape(metadata["date"])
    display_date = html.escape(
        date.fromisoformat(metadata["date"])
        .strftime("%b %d, %Y")
        .replace(" 0", " ")
    )
    tags = "".join(
        f'<span class="tag">{html.escape(tag)}</span>'
        for tag in metadata["tags"]
    )
    source_link = ""
    top_disclaimer = ""
    if metadata.get("topDisclaimer") and not starts_with_top_disclaimer(article_html):
        top_disclaimer = TOP_DISCLAIMER_HTML
    article_content = (
        f"{top_disclaimer}\n                {article_html}"
        if top_disclaimer
        else article_html
    )
    if metadata.get("sourceUrl"):
        source_url = html.escape(metadata["sourceUrl"], quote=True)
        source_label = html.escape(metadata.get("sourceLabel", "Read and Subscribe on Medium"))
        source_label = source_label.replace(
            "Medium", '<span class="medium-wordmark">Medium</span>'
        )
        source_link = (
            f'<a class="article-source-link" href="{source_url}" '
            f'rel="noopener noreferrer">{source_label}</a>'
        )

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="{summary}">
    <title>{title} | My Field Notes | Rohaan Ahmed</title>
    <link rel="stylesheet" href="../styles.css?v=site-nav-v1">
    <link rel="stylesheet" href="../content.css?v=models-v1">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Black+Ops+One&family=Share+Tech+Mono&family=Sora:wght@400;600;700;800&family=Work+Sans:wght@400;500;600&display=swap" rel="stylesheet">
</head>
<body class="content-page article-page">
    <header class="content-navbar" id="navbar">
        <div class="content-nav-inner">
            <a class="content-brand site-brand" href="../index.html" aria-label="Rohaan Ahmed home">RA</a>
            <button class="site-menu-toggle" id="site-menu-toggle" aria-label="Open navigation" aria-expanded="false" aria-controls="site-links"><span></span><span></span></button>
            <nav class="content-nav-links" id="site-links" aria-label="Main navigation">
                <a href="../index.html">Home</a>
                <a href="../news.html">My News</a>
                <a class="active" aria-current="page" href="../field-notes.html">My Field Notes</a>
                <a href="../models.html">My Models</a>
                <a href="../resume.html">My Resume</a>
                <a href="../index.html#contact">Contact</a>
            </nav>
        </div>
    </header>
    <main class="content-main">
        <article class="article-shell">
            <a class="back-link" href="../field-notes.html">&larr; All My Field Notes</a>
            <header class="article-header">
                <div class="content-kicker">My Field Notes</div>
                <h1>{title}</h1>
                <p class="article-summary">{summary}</p>
                {source_link}
                <time datetime="{post_date}">{display_date}</time>
                <div class="article-tags">{tags}</div>
            </header>
            <div class="article-body">
                {article_content}
            </div>
            <footer class="article-attribution">
                <p class="article-author"><strong>Author: Rohaan Ahmed</strong></p>
                <div class="article-disclaimer">
                    <p>The opinions expressed in my writings are my own and do not represent the organizations I am affiliated with.</p>
                    <p class="article-ai-heading"><strong>Use of Generative AI :</strong></p>
                    <ul class="article-ai-list">
                        <li>I <em>do not</em> use AI to draft, write, or edit my articles.</li>
                        <li>I <em>do</em> use AI for research assistance, occasional image generation, and final review.</li>
                    </ul>
                </div>
            </footer>
        </article>
    </main>
    <footer class="footer content-footer">
        <div class="container">
            <p class="footer-text">&copy; <span id="current-year"></span> Rohaan Ahmed. All rights reserved.</p>
        </div>
    </footer>
    <button class="theme-toggle" id="theme-toggle" aria-label="Toggle Tactical Theme" aria-pressed="false">
        <span class="theme-toggle-text">Tactical Theme</span>
    </button>
    <script src="../content.js?v=content-v5"></script>
    <script src="../site-nav.js?v=1" defer></script>
<!-- Cloudflare Web Analytics --><script type='module' src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{"token": "48c08df4490543b981e7a0bb6482f240"}'></script><!-- End Cloudflare Web Analytics -->
</body>
</html>
"""


def post_record(metadata: dict) -> dict:
    record = {
        "title": metadata["title"],
        "date": metadata["date"],
        "summary": metadata["summary"],
        "url": f"field-notes/{metadata['slug']}.html",
        "tags": metadata["tags"],
        "sample": metadata["sample"],
    }
    if metadata.get("source"):
        record["source"] = metadata["source"]
    if metadata.get("sourceUrl"):
        record["sourceUrl"] = metadata["sourceUrl"]
    return record


def load_medium_posts() -> list[tuple[dict, str]]:
    posts = []
    if not MEDIUM_IMPORT_DIR.exists():
        return posts

    for path in sorted(MEDIUM_IMPORT_DIR.glob("*.json")):
        try:
            item = json.loads(path.read_text(encoding="utf-8"))
        except json.JSONDecodeError as error:
            raise ValueError(f"{path.relative_to(ROOT)}: invalid JSON") from error

        missing = [key for key in ("title", "date", "slug", "summary", "articleHtml") if not item.get(key)]
        if missing:
            raise ValueError(f"{path.relative_to(ROOT)}: missing required field(s): {', '.join(missing)}")
        if not SLUG_PATTERN.fullmatch(str(item["slug"])):
            raise ValueError(f"{path.relative_to(ROOT)}: invalid slug: {item['slug']}")

        date.fromisoformat(str(item["date"]))
        metadata = {
            "title": str(item["title"]),
            "date": str(item["date"]),
            "slug": str(item["slug"]),
            "summary": str(item["summary"]),
            "tags": [str(tag) for tag in item.get("tags", [])],
            "sample": False,
            "source": str(item.get("source", "Medium")),
            "sourceUrl": str(item.get("sourceUrl", "")),
            "sourceLabel": "Read and Subscribe on Medium",
            "topDisclaimer": bool(item.get("topDisclaimer", False)),
        }
        posts.append((metadata, str(item["articleHtml"]).strip()))
    return posts


def main() -> int:
    CONTENT_DIR.mkdir(parents=True, exist_ok=True)
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    posts = []

    for path in sorted(CONTENT_DIR.glob("*.md")):
        try:
            metadata, body = parse_post(path)
        except Exception as error:
            raise ValueError(f"{path.relative_to(ROOT)}: {error}") from error

        rendered = markdown.markdown(
            body,
            extensions=["fenced_code", "tables", "sane_lists"],
            output_format="html5",
        )
        output_path = OUTPUT_DIR / f"{metadata['slug']}.html"
        output_path.write_text(article_page(metadata, rendered), encoding="utf-8")
        posts.append(post_record(metadata))

    for metadata, rendered in load_medium_posts():
        output_path = OUTPUT_DIR / f"{metadata['slug']}.html"
        output_path.write_text(article_page(metadata, rendered), encoding="utf-8")
        posts.append(post_record(metadata))

    expected_files = {post["url"].split("/")[-1] for post in posts}
    for old_page in OUTPUT_DIR.glob("*.html"):
        if old_page.name not in expected_files:
            old_page.unlink()

    posts.sort(key=lambda post: (post["date"], post["title"]), reverse=True)
    INDEX_PATH.parent.mkdir(parents=True, exist_ok=True)
    INDEX_PATH.write_text(
        json.dumps(
            {
                "generatedAt": datetime.now(timezone.utc)
                .replace(microsecond=0)
                .isoformat(),
                "posts": posts,
            },
            indent=2,
            ensure_ascii=False,
        )
        + "\n",
        encoding="utf-8",
    )
    print(f"Built {len(posts)} Field Notes post(s).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
