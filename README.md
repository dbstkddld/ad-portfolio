# nadolab.com.de/play 묶음 (2026-12-22)

허브의 `/play/` 폴더에 그대로 올리는 정적 파일이다. 빌드 과정은 없다.

- `play/<이름>/index.html`: 모션 사이트 10개와 게임 `prism-dungeon`
- `play/<이름>/clip.mp4`, `cover.jpg`: 허브 카드에 쓰는 미리보기(소리 없음)
- `play/lib/`: 사이트들이 함께 쓰는 라이브러리. 폴더 이름에 버전이 들어 있어 오래 캐시해도 된다
- `play/prism-dungeon/mobile.html`: 터치 기기에서 게임 대신 보이는 안내 화면
- `items.json`: 허브에 쓰는 제목, 분야, 한 줄 설명

## `/play/` 전용 CSP

    default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob:; media-src 'self' data: blob:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'
