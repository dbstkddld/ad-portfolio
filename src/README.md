# 포트폴리오 고치는 법

작품 내용은 `src/works.json` 한 곳에서만 고칩니다. `index.html`과 `work/<slug>/index.html`은 자동으로 만들어지니 직접 고치지 마세요.

```
pip install pillow fonttools brotli
python3 src/build.py          # 홈과 작품 페이지, 글꼴 파일을 다시 만듦
bash src/make-media.sh        # 배경 영상과 스크롤 장면 프레임까지 다시 뽑을 때만 (ffmpeg 필요)
bash src/make-media.sh reel   # 그중 하나만 다시 뽑기
```

- 작품을 더하거나 순서를 바꾸면 `make-media.sh`의 하이라이트 순서도 `works.json` 순서와 맞춥니다. 작품 하나가 2초입니다.
- 스크롤하면 제품이 움직이는 장면은 `works.json`의 `scrub`입니다. 프레임은 `media/seq/`에, 렌즈 프레임은 `work/yunseul-50/demo/l/`에 있습니다.
- 작품마다 배경색은 `tone`, 휴대폰에서 첫 화면 영상의 중심은 `hero.focus`로 정합니다.
- `media/thumb/`은 `build.py`가 만드는 작은 그림입니다. 지워도 다시 생깁니다.
- 화면 모양은 `assets/site.css`, 동작은 `assets/site.js`에 있습니다. 부드러운 스크롤은 Lenis(MIT)를 씁니다.
- `for/`의 맞춤본 4종은 이미 낸 지원서에 주소가 적혀 있어서 남겨 둔 것으로, 새 홈으로 넘어갑니다. 안의 `portfolio.pdf`는 지원서 첨부용 PDF와 같은 파일입니다.
- 글꼴은 Wanted Sans(OFL)이고, 사이트에 쓰인 글자만 담습니다. 글자를 고쳤으면 `build.py`를 꼭 다시 돌려야 새 글자가 같은 글꼴로 보입니다.
