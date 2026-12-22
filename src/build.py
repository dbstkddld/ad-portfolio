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
BY = {w["slug"]: w for w in WORKS}
REEL_CUT = 2  # 하이라이트 영상에서 작품 하나의 길이(초). make-media.sh와 같아야 함

e = html.escape
PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z"/></svg>'


# ── 그림과 영상 ───────────────────────────────────────────────────────

def size(path):
    with Image.open(ROOT / path) as im:
        return im.size


def thumb(path, width=640):
    """목록·벽에 쓰는 작은 그림. 원본보다 오래됐을 때만 다시 만든다."""
    src = ROOT / path
    out = f'media/thumb/{path.removeprefix("media/").replace("/", "-").removesuffix(".webp")}-{width}.webp'
    dst = ROOT / out
    if not dst.exists() or dst.stat().st_mtime < src.stat().st_mtime:
        dst.parent.mkdir(exist_ok=True)
        with Image.open(src) as im:
            im = im.convert("RGB")
            im.thumbnail((width, width))
            im.save(dst, quality=78)
    return out


def img(path, alt, base="", small=0):
    if small:
        path = thumb(path, small)
    w, h = size(path)
    return f'<img src="{base}{path}" alt="{e(alt)}" width="{w}" height="{h}" loading="lazy" decoding="async">'


def loop(name, label, base="", extra=""):
    """화면에 들어올 때만 내려받아 소리 없이 반복하는 영상."""
    w, h = size(f"media/home/{name}.webp")
    return (f'<video class="loop" muted loop playsinline preload="none" poster="{base}media/home/{name}.webp" '
            f'data-src="{base}media/home/{name}.mp4" width="{w}" height="{h}" aria-label="{e(label)}"{extra}></video>')


def label(w):
    """제목이 같은 작품을 구분해야 하는 곳(탭 제목, 이전·다음)에 쓰는 이름."""
    return f'{w["title"]} ({w["suffix"]})' if "suffix" in w else w["title"]


def meta(w):
    return f'<p class="meta">{e(w["product"])}<span>{e(w["format"])}</span></p>'


def href(w, base=""):
    return f'{base}work/{w["slug"]}/index.html'


# ── 공통 틀 ──────────────────────────────────────────────────────────

def index(base):
    """어느 쪽에서든 여는 전체 작품 목록."""
    items = "".join(
        f'<li><a href="{href(w, base)}">{img(w["cover"], "", base, 640)}<b>{e(label(w))}</b><span>{e(w["product"])}</span></a></li>'
        for w in WORKS)
    return f'<dialog class="index" id="index" aria-label="전체 작품"><ul>{items}</ul><button type="button" class="close">닫기</button></dialog>'


def page(title, desc, path, og, body, base="", tone="#0b0b0d", cls="home"):
    url = SITE["url"] + path
    ow, oh = size(og)
    home = base + "index.html" if base else ""
    return f"""<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<meta name="theme-color" content="{tone}">
<meta property="og:type" content="website">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:image" content="{SITE["url"]}{og}">
<meta property="og:image:width" content="{ow}">
<meta property="og:image:height" content="{oh}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%230b0b0d'/%3E%3Cpath d='M12 8.5l12 7.5-12 7.5z' fill='%23fff'/%3E%3C/svg%3E">
<link rel="preload" href="{base}assets/wanted-sans.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{base}assets/site.css">
<script>document.documentElement.classList.add('js')</script>
<script src="{base}assets/lenis.min.js" defer></script>
<script src="{base}assets/site.js" defer></script>
</head>
<body class="{cls}" style="--tone:{tone}">
<a class="skip" href="#main">본문으로 건너뛰기</a>
<header class="top">
<a class="brand" href="{home or "#top"}">{e(SITE["name"])}</a>
<nav aria-label="주요 메뉴"><button type="button" class="motion">영상 멈추기</button><a class="open-index" href="{home}#work">전체 작품</a><a href="{home}#sc-contact">연락</a></nav>
</header>
<main id="main">
{body}
</main>
{index(base)}
</body>
</html>
"""


def cap(w, base="", h="h3", more=True, extra=""):
    """영상 아래 글 줄: 왼쪽 큰 제목, 오른쪽 설명."""
    link = f'<a class="button" href="{href(w, base)}">작품 보기</a>' if more else ""
    return f"""<div class="cap wrap"><div><{h}>{e(w["title"])}</{h}>{meta(w)}</div><div><p>{e(w["text"])}</p><p class="buttons">{link}{extra}</p></div></div>"""


def split(w, base=""):
    halves = "".join(
        f'<div class="half{" on-light" if f.get("ink") else ""}">{loop(f["video"], f["name"] + " 광고 장면", base)}<p><b>{e(f["name"])}</b>{e(f["line"])}</p></div>'
        for f in w["hero"]["films"])
    return f'<div class="split">{halves}</div>'


def rail(paths, base=""):
    """옆으로 천천히 흐르는 장면 띠. 장식이라 읽기 도구에는 숨긴다."""
    tiles = "".join(img(p, "", base, 640) for p in paths)
    return f'<div class="rail" aria-hidden="true"><div>{tiles}{tiles}</div></div>'


def scrub(w, inner, cls=""):
    """스크롤에 맞춰 프레임을 한 장씩 그리는 고정 화면."""
    s = w["scrub"]
    d = ROOT / s["dir"]
    frames = sorted(p.stem for p in d.glob("*.webp"))
    names = ",".join(frames) if s.get("list") else f'{len(frames)}'
    mid = frames[len(frames) // 2]
    return f"""<div class="scrub {cls}" data-dir="{s["dir"]}/" data-frames="{names}">
<div class="stage"><div class="screen"><canvas aria-label="{e(label(w))}, 스크롤하면 움직이는 장면" role="img"></canvas><img src="{s["dir"]}/{mid}.webp" alt="" loading="lazy"></div>
{inner}
</div></div>"""


# ── 홈 ──────────────────────────────────────────────────────────────

def hero():
    strip = "".join(
        f'<a href="#sc-{w["slug"]}" data-t="{i * REEL_CUT}">{img(w["cover"], "", "", 640)}<i><u></u></i><span>{e(label(w))}</span></a>'
        for i, w in enumerate(WORKS))
    return f"""<section class="hero" id="top" data-cut="{REEL_CUT}">
<video class="loop cued" muted loop playsinline preload="none" poster="media/home/reel.webp" data-src="media/home/reel.mp4" data-src-tall="media/home/reel-v.mp4" data-poster-tall="media/home/reel-v.webp" width="1600" height="900" aria-label="작품 8개 하이라이트 영상, 소리 없음"></video>
<div class="wrap hero-text">
<h1><span>{e(SITE["headline"][0])}</span> <span>{e(SITE["headline"][1])}</span></h1>
<p>{e(SITE["intro"])}</p>
</div>
<nav class="strip cues" aria-label="작품 바로 가기">{strip}</nav>
</section>"""


WALL = [
    ["kbeauty-serum/loop.mp4", "kbeauty-serum/g-d-satin.webp", "headphone/film-track02.webp", "perfume-film/v5-entrance-frame.webp", "drink/P1.webp",
     "yunseul-50/g-helix.webp", "headphone-film/film-05-poster.webp", "perfume-motion/style-s5.webp", "app/sf3_cheeks.webp", "kbeauty-serum/g-s-forest.webp"],
    ["perfume-motion/style-s6.webp", "headphone-film/loop.mp4", "app/sf1_hook.webp", "kbeauty-serum/g-d-hands.webp", "yunseul-50/g-iris.webp",
     "headphone/F3.webp", "drink/loop.mp4", "perfume-film/v5-terrace-frame.webp", "headphone-film/film-02-poster.webp", "kbeauty-serum/g-s-pedestal.webp"],
    ["headphone/loop.mp4", "drink/P2.webp", "perfume-film/v5-spray-frame.webp", "headphone-film/film-04-poster.webp", "kbeauty-serum/g-s-hands.webp",
     "perfume-motion/loop.mp4", "headphone/F1.webp", "yunseul-50/g-glass.webp", "app/sf2_clockout.webp", "headphone-film/film-03-poster.webp"],
]
POSTER = {"kbeauty-serum/loop.mp4": "kbeauty-serum/signiq-poster.webp", "headphone-film/loop.mp4": "headphone-film/v7-roof.webp",
          "drink/loop.mp4": "drink/poster-wide.webp", "headphone/loop.mp4": "headphone/film-poster.webp", "perfume-motion/loop.mp4": "perfume-motion/style-s2.webp"}


def wall():
    def tile(p):
        if p.endswith(".mp4"):
            return (f'<video class="loop" muted loop playsinline preload="none" poster="{thumb("media/" + POSTER[p])}" '
                    f'data-src="media/{p}" width="640" height="360"></video>')
        return img("media/" + p, "", "", 640)
    films = sum(len(w["films"]) + len(w.get("more", {}).get("films", [])) + sum(len(s.get("films", [])) for s in w["steps"]) for w in WORKS)
    rows = "".join(f'<div class="rail"><div>{"".join(map(tile, r)) * 2}</div></div>' for r in WALL)
    return f"""<section class="wall" id="work" data-tone="#0b0b0d">
<div class="wrap statement"><h2>작품 {len(WORKS)}개, 영상 {films}편</h2><p>{e(SITE["statement"])}</p><p class="note">{e(SITE["notice"])}</p></div>
<div class="rows" aria-hidden="true">{rows}</div>
</section>"""


def beats(w):
    items = "".join(f'<li data-at="{at}"><b>{e(a)}</b> {e(b)}</li>' for a, b, at in w["scrub"]["beats"])
    return f'<ol class="beats">{items}</ol>'


def chapter(w):
    slug, kind = w["slug"], w["hero"]["type"]
    if slug == "ttalkak-lime-soda":
        body = f"""<div class="bento wrap"><div>{loop("soda", "딸깍 라임 소다 가로 본편")}</div><div>{loop("soda-v", "딸깍 라임 소다 세로 영상")}</div>
<div>{img("media/drink/P1.webp", "세로 포스터 1")}</div><div>{img("media/drink/brand-sheet.webp", "브랜드 시트")}</div><div>{img("media/drink/P2.webp", "세로 포스터 2")}</div></div>{cap(w)}"""
    elif kind == "phone":
        shots = [p for p, _ in w["stills"]]
        screens = [img(p, "", "", 640) for p in (shots[1], shots[2])] + [loop(w["hero"]["video"], "월급햄스터 세로 본편")] + [img(p, "", "", 640) for p in (shots[3], shots[4])]
        body = f'<div class="phones" style="background:{w["hero"]["ground"]}">{"".join(f"<div>{s}</div>" for s in screens)}</div>{cap(w)}'
    elif slug == "yunseul-50":
        demo = f'<a class="button line" href="{w["cta"][0]}">{e(w["cta"][1])}</a>'
        body = scrub(w, cap(w, extra=demo), "over")
    elif "scrub" in w:
        body = scrub(w, f'<div class="cap wrap"><div><h3>{e(w["title"])}</h3>{meta(w)}<p class="buttons"><a class="button" href="{href(w)}">작품 보기</a></p></div>{beats(w)}</div>')
    elif kind == "split":
        body = split(w) + cap(w)
    elif "cues" in w:
        c = w["cues"]
        items = "".join(f'<span data-t="{i * c["cut"]:.1f}">{img(p, "", "", 640)}<i><u></u></i><b>{e(n)}</b></span>' for i, (n, p) in enumerate(c["items"]))
        body = f'<div class="full" data-cut="{c["cut"]}">{loop(w["hero"]["video"], label(w) + " 장면")}<div class="cues places">{items}</div></div>{cap(w)}'
    else:
        body = f'<div class="full over">{loop(w["hero"]["video"], label(w) + " 장면")}{cap(w)}</div>'
    if w.get("rail"):
        body += rail([p for p, _ in w["stills"]])
    return f'<article class="chapter" id="sc-{slug}" data-tone="{w["tone"]}">{body}</article>'


def home():
    c = SITE["contact"]
    out = [hero(), wall()]
    for g in GROUPS:
        works = [w for w in WORKS if w["group"] == g["id"]]
        out.append(f'<section class="group"><div class="wrap group-head" data-tone="{works[0]["tone"]}"><h2>{e(g["title"])}</h2><p>{e(g["text"])}</p></div>'
                   + "\n".join(map(chapter, works)) + "</section>")
    out.append(f"""<section class="contact" id="sc-contact" data-tone="#0d0c0b">
<video class="loop" muted loop playsinline preload="none" poster="work/yunseul-50/demo/v/sea.jpg" data-src="work/yunseul-50/demo/v/sea.mp4" width="1920" height="1080" aria-hidden="true"></video>
<div class="wrap">
<h2>{e(c["headline"])}</h2>
<p class="mail"><a href="mailto:{c["email"]}">{c["email"]}</a></p>
<p>{e(c["name"])}</p>
<p class="note">배경 바다 영상은 Pexels 스톡이에요.</p>
</div>
</section>""")
    return page(SITE["name"], SITE["description"], "", "media/og-home.jpg", "\n".join(out))


# ── 작품 페이지 ──────────────────────────────────────────────────────

def play(f, base, text):
    return f'<a class="play" data-film href="{base}{f["src"]}" data-title="{e(f["title"])}" data-note="{e(f["note"])}">{PLAY}<span>{e(text)}</span></a>'


def film(f, base):
    w, h = f["size"]
    return f"""<a class="film{" tall" if h > w else ""}" data-film href="{base}{f["src"]}" data-title="{e(f["title"])}" data-note="{e(f["note"])}">
<span class="shot">{img(f["poster"], "", base, 960)}{PLAY}</span><b>{e(f["title"])}</b><small>{e(f["note"])}</small></a>"""


def still(path, caption, base):
    w, h = size(path)
    return (f'<figure style="--r:{w / h:.3f}"><a data-zoom href="{base}{path}">{img(path, caption, base)}</a>'
            f"<figcaption>{e(caption)}</figcaption></figure>")


def step(s, base):
    body = f'<p>{e(s["text"])}</p>'
    if "link" in s:
        slug, text = s["link"]
        body += f'<p><a class="more" href="{href(BY[slug], base)}">{e(text)}</a></p>'
    if "films" in s:
        body += '<div class="shots">' + "".join(film(f, base) for f in s["films"]) + "</div>"
    if "images" in s:
        body += '<div class="shots">' + "".join(still(p, c, base) for p, c in s["images"]) + "</div>"
    return f'<section class="row"><h3>{e(s["title"])}</h3><div>{body}</div></section>'


def case_hero(w, base):
    films, h = w["films"], w["hero"]
    buttons = [play(f, base, f'{f["title"]} 재생' if len(films) > 1 else "영상 재생") for f in films]
    if "cta" in w:
        buttons.insert(0, f'<a class="button" href="{base}{w["cta"][0]}">{e(w["cta"][1])}</a>')
    text = f'<div class="wrap case-title"><h1>{e(w["title"])}</h1>{meta(w)}<p class="buttons">{"".join(buttons)}</p></div>'
    if h["type"] == "split":
        return f'<section class="case-hero with-split">{split(w, base)}{text}</section>'
    if h["type"] == "phone":
        return f'<section class="case-hero with-phone" style="background:{h["ground"]}">{text}<div class="phone">{loop(h["video"], label(w) + " 장면", base)}</div></section>'
    focus = f' style="object-position:{h["focus"]} 50%"' if "focus" in h else ""
    return f'<section class="case-hero">{loop(h["video"], label(w) + " 장면", base, focus)}{text}</section>'


def case(i, w):
    base = "../../"
    facts = "".join(f"<div><dt>{e(k)}</dt><dd>{e(v)}</dd></div>" for k, v in w["facts"])
    figures = "".join(f"<li><b>{e(n)}</b>{e(t)}</li>" for n, t in w["figures"])
    out = [case_hero(w, base), f"""<section class="wrap about">
<div><p class="lead">{e(w["summary"])}</p><p class="note">{e(w["notice"])}</p></div>
<dl class="facts">{facts}</dl>
<ul class="figures">{figures}</ul>
</section>"""]
    if "stills" in w:
        tall = size(w["stills"][0][0])
        out.append(f'<section class="reelstrip"><div class="stage"><h2 class="wrap">장면</h2><div class="track{" tall" if tall[1] > tall[0] else ""}">'
                   + "\n".join(still(p, c, base) for p, c in w["stills"]) + "</div></div></section>")
    out.append('<section class="wrap block"><h2>만든 과정</h2>' + "\n".join(step(s, base) for s in w["steps"]) + "</section>")
    if "more" in w:
        out.append(f'<section class="wrap block"><h2>{e(w["more"]["title"])}</h2><div class="films n{len(w["more"]["films"])}">'
                   + "\n".join(film(f, base) for f in w["more"]["films"]) + "</div></section>")
    n = WORKS[(i + 1) % len(WORKS)]
    nh = n["hero"]
    video = nh["films"][1]["video"] if nh["type"] == "split" else nh["video"]
    out.append(f"""<a class="next{" next-phone" if nh["type"] == "phone" else ""}" href="{href(n, base)}" style="--tone:{n["tone"]}">{loop(video, "", base, ' aria-hidden="true"')}
<span class="wrap"><small>다음 작품</small><b>{e(label(n))}</b><small>{e(n["product"])}</small></span></a>""")
    return page(f'{label(w)} — {SITE["name"]}', w["summary"], f'work/{w["slug"]}/', w["cover"],
                "\n".join(out), base, w["tone"], "case")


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
