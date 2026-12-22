# 포트폴리오 고치는 법

작품 내용은 `src/works.json` 한 곳에서만 고칩니다. `index.html`과 `work/<slug>/index.html`은 자동으로 만들어지니 직접 고치지 마세요.

```
pip install pillow fonttools brotli
python3 src/build.py          # 홈과 작품 페이지, 글꼴 파일을 다시 만듦
bash src/make-media.sh        # 홈 하이라이트 영상까지 다시 뽑을 때만 (ffmpeg 필요)
```

- 작품을 더하거나 순서를 바꾸면 `make-media.sh`의 하이라이트 순서도 `works.json` 순서와 맞춥니다. 작품 하나가 2초입니다.
- 화면 모양은 `assets/site.css`, 동작은 `assets/site.js`에 있습니다.
- `for/`의 맞춤본 4종은 예전 디자인(`assets/home.css`, `assets/home.js`)을 그대로 씁니다.
- 글꼴은 Wanted Sans(OFL)이고, 사이트에 쓰인 글자만 담습니다. 글자를 고쳤으면 `build.py`를 꼭 다시 돌려야 새 글자가 같은 글꼴로 보입니다.
