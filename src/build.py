#!/usr/bin/env python3
"""works.json 하나로 홈(index.html)과 작품 페이지(work/<slug>/index.html)를 만든다.

    pip install pillow fonttools brotli
    python3 src/build.py
"""
import html
import json
from pathlib import Path

from fontTools import subset
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
DATA = json.loads((ROOT / "src/works.json").read_text(encoding="utf8"))
SITE, GROUPS, WORKS = DATA["site"], DATA["groups"], DATA["works"]
BY_SLUG = {w["slug"]: w for w in WORKS}
REEL_CUT = 2  # 하이라이트 영상에서 작품 하나의 길이(초). make-media.sh와 같아야 함

e = html.escape


def size(path):
    with Image.open(ROOT / path) as im:
        return im.size


def img(path, alt, base="", lazy=True):
    w, h = size(path)
    return (f'<img src="{base}{path}" alt="{e(alt)}" width="{w}" height="{h}"'
            f'{" loading=lazy" if lazy else ""} decoding="async">')


def label(w):
    """제목이 같은 작품을 구분해야 하는 곳(탭 제목, 이전·다음)에 쓰는 이름."""
    return f'{w["title"]} ({w["suffix"]})' if "suffix" in w else w["title"]


def page(title, desc, path, og, body, base="", cls=""):
    url = SITE["url"] + path
    ow, oh = size(og)
    home = base + "index.html" if base else ""
    works = f'{home}#{cls.removeprefix("case ")}' if base else "#work"
    return f"""<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<meta property="og:type" content="website">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:image" content="{SITE["url"]}{og}">
<meta property="og:image:width" content="{ow}">
<meta property="og:image:height" content="{oh}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%23131211'/%3E%3Cpath d='M12 8.5l12 7.5-12 7.5z' fill='%23fff'/%3E%3C/svg%3E">
<link rel="preload" href="{base}assets/wanted-sans.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{base}assets/site.css">
<script src="{base}assets/site.js" defer></script>
</head>
<body>
<a class="skip" href="#main">본문으로 건너뛰기</a>
<header class="top">
<a class="brand" href="{home or "#top"}">{e(SITE["name"])}</a>
<nav aria-label="주요 메뉴"><a href="{works}">{"전체 작품" if base else "작품"}</a><a href="{home}#sc-contact">연락</a></nav>
</header>
<main id="main">
{body}
</main>
</body>
</html>
"""


# ── 홈 ──────────────────────────────────────────────────────────────

def loop(card, name):
    w, h = size(card["poster"])
    return (f'<div class="media"><video muted loop playsinline preload="none" poster="{card["poster"]}" '
            f'data-src="{card["loop"]}" width="{w}" height="{h}" aria-label="{e(name)} 미리보기"></video></div>')


def card(w, feature=False):
    return f"""<article class="card{" feature" if feature else ""}" id="sc-{w["slug"]}">
{loop(w["card"], label(w))}
<div class="card-text">
<h3><a href="work/{w["slug"]}/index.html">{e(w["title"])}</a></h3>
<p class="meta">{e(w["product"])}<span>{e(w["format"])}</span></p>
<p>{e(w["card"]["text"])}</p>
</div>
</article>"""


def home():
    c = SITE["contact"]
    first = WORKS[0]
    segs = "".join(
        f'<button type="button" data-t="{i * REEL_CUT}" data-href="work/{w["slug"]}/index.html" '
        f'data-title="{e(w["title"])}" data-meta="{e(w["product"])}" '
        f'aria-label="{e(label(w))} 장면으로"><i></i></button>'
        for i, w in enumerate(WORKS))
    out = [f"""<section class="hero wrap" id="top">
<h1>{e(SITE["headline"][0])} <span>{e(SITE["headline"][1])}</span></h1>
<p>{e(SITE["intro"])}</p>
</section>
<section class="reel wrap" aria-label="작품 하이라이트">
<div class="reel-bar">
<a class="reel-now" href="work/{first["slug"]}/index.html"><b>{e(first["title"])}</b><span>{e(first["product"])}</span></a>
<div class="reel-nav">{segs}</div>
<button type="button" class="motion">영상 멈추기</button>
</div>
<div class="media"><video id="reel" muted loop playsinline preload="none" poster="media/home/reel.webp" data-src="media/home/reel.mp4" data-src-small="media/home/reel-sm.mp4" width="1600" height="900" aria-label="작품 8개 하이라이트 영상, 소리 없음"></video></div>
</section>"""]
    for g in GROUPS:
        works = [w for w in WORKS if w["group"] == g["id"]]
        head = f'<h2>{e(g["title"])}</h2><p>{e(g["text"])}</p>'
        if g["id"] == "web":
            w = works[0]
            out.append(f"""<section class="dark" id="sc-{w["slug"]}">
<div class="wrap group-head">{head}</div>
<article class="card wide">
{loop(w["card"], label(w))}
<div class="wrap card-text">
<h3><a href="work/{w["slug"]}/index.html">{e(w["title"])}</a></h3>
<p class="meta">{e(w["product"])}<span>{e(w["format"])}</span></p>
<p>{e(w["card"]["text"])}</p>
</div>
</article>
<p class="wrap demo"><a class="button" href="{w["cta"][0]}">{e(w["cta"][1])}</a></p>
</section>""")
            continue
        anchor = ' id="work"' if g is GROUPS[0] else ""
        note = f'<p class="note">{e(SITE["notice"])}</p>' if g is GROUPS[0] else ""
        cards = "\n".join(card(w, feature=(g["id"] == "ai" and i == 0)) for i, w in enumerate(works))
        out.append(f"""<section class="group wrap"{anchor}>
<div class="group-head">{head}{note}</div>
<div class="cards">
{cards}
</div>
</section>""")
    out.append(f"""<section class="contact" id="sc-contact">
<div class="wrap">
<h2>{e(c["headline"])}</h2>
<p class="mail"><a href="mailto:{c["email"]}">{c["email"]}</a></p>
<p>{e(c["name"])}</p>
</div>
</section>""")
    return page(SITE["name"], SITE["description"], "", "media/og-home.jpg", "\n".join(out))


# ── 작품 페이지 ──────────────────────────────────────────────────────

def film(f, base):
    w, h = f["size"]
    return f"""<figure class="film{" tall" if h > w else ""}">
<video controls playsinline preload="none" poster="{base}{f["poster"]}" src="{base}{f["src"]}" width="{w}" height="{h}" aria-label="{e(f["title"])}"></video>
<figcaption><b>{e(f["title"])}</b>{e(f["note"])}</figcaption>
</figure>"""


def still(path, caption, base, extra=""):
    w, h = size(path)
    return (f'<figure style="--r:{w / h:.3f}"{extra}><a data-zoom href="{base}{path}">{img(path, caption, base)}</a>'
            f"<figcaption>{e(caption)}</figcaption></figure>")


def stills_per_row(stills):
    w, h = size(stills[0][0])
    if h > w:
        return len(stills)
    return {8: 4, 4: 2}.get(len(stills), 3)


def step(s, base):
    body = f'<p>{e(s["text"])}</p>'
    if "link" in s:
        slug, text = s["link"]
        body += f'<p><a class="more" href="{base}work/{slug}/index.html">{e(text)}</a></p>'
    if "films" in s:
        body += '<div class="shots">' + "".join(film(f, base) for f in s["films"]) + "</div>"
    if "images" in s:
        body += '<div class="shots">' + "".join(still(p, c, base) for p, c in s["images"]) + "</div>"
    return f'<section class="row"><h3>{e(s["title"])}</h3><div>{body}</div></section>'


def case(i, w):
    base = "../../"
    head = f"""<h1>{e(w["title"])}</h1>
<p class="meta">{e(w["product"])}<span>{e(w["format"])}</span></p>"""
    films = "\n".join(film(f, base) for f in w["films"])
    cta = f'<p><a class="button" href="{base}{w["cta"][0]}">{e(w["cta"][1])}</a></p>' if "cta" in w else ""
    facts = "".join(f"<div><dt>{e(k)}</dt><dd>{e(v)}</dd></div>" for k, v in w["facts"])
    about = f"""<div class="lead"><p>{e(w["summary"])}</p>{cta}<p class="note">{e(w["notice"])}</p></div>
<dl class="facts">{facts}</dl>"""
    if w["layout"] == "vertical":
        out = [f'<article class="intro vertical wrap"><div class="films">{films}</div><div class="side"><header>{head}</header>{about}</div></article>']
    else:
        out = [f'<article class="intro {w["layout"]} wrap"><header>{head}</header><div class="films">{films}</div><div class="about">{about}</div></article>']
    out.append('<section class="wrap block"><h2>만든 과정</h2>' + "\n".join(step(s, base) for s in w["steps"]) + "</section>")
    if "more" in w:
        n = len(w["more"]["films"])
        out.append(f'<section class="wrap block"><h2>{e(w["more"]["title"])}</h2><div class="films-more n{n}">'
                   + "\n".join(film(f, base) for f in w["more"]["films"]) + "</div></section>")
    if "stills" in w:
        out.append(f'<section class="wrap block"><h2>장면</h2><div class="stills" style="--n:{stills_per_row(w["stills"])}">'
                   + "\n".join(still(p, c, base) for p, c in w["stills"]) + "</div></section>")
    prev, nxt = WORKS[i - 1], WORKS[(i + 1) % len(WORKS)]
    links = "".join(
        f'<a href="{base}work/{o["slug"]}/index.html">{img(o["cover"], "", base)}<span>{t}</span><b>{e(label(o))}</b><small>{e(o["product"])}</small></a>'
        for t, o in (("이전 작품", prev), ("다음 작품", nxt)))
    out.append(f'<nav class="wrap pager" aria-label="다른 작품">{links}</nav>')
    return page(f'{label(w)} — {SITE["name"]}', w["summary"], f'work/{w["slug"]}/', w["cover"],
                "\n".join(out), base, f'case sc-{w["slug"]}')


# ── 글꼴: 사이트에 실제로 쓰인 글자만 담아 작게 만든다 ──────────────────

def font(pages):
    chars = set("".join(pages)) | {chr(c) for c in range(0x20, 0x7F)} | set((ROOT / "assets/site.js").read_text(encoding="utf8"))
    opts = subset.Options(flavor="woff2", layout_features=["*"])
    f = subset.load_font(str(ROOT / "src/WantedSansVariable.woff2"), opts)
    s = subset.Subsetter(opts)
    s.populate(unicodes=[ord(c) for c in chars])
    s.subset(f)
    subset.save_font(f, str(ROOT / "assets/wanted-sans.woff2"), opts)


def main():
    pages = {ROOT / "index.html": home()}
    for i, w in enumerate(WORKS):
        pages[ROOT / "work" / w["slug"] / "index.html"] = case(i, w)
    for path, text in pages.items():
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding="utf8")
    font(pages.values())
    print(f"{len(pages)}쪽 생성")


if __name__ == "__main__":
    main()
