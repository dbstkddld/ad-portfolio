#!/usr/bin/env bash
# 홈 화면용 영상 3개를 원본에서 다시 뽑는 스크립트. 저장소 루트에서 실행: bash src/make-media.sh
#   media/home/reel.mp4   작품 8개를 2초씩 이어 붙인 하이라이트 (16초). 순서는 works.json의 작품 순서와 같아야 함
#   media/home/serum.mp4  K-뷰티 세럼 큰 화면용 반복 영상
#   media/home/lens.mp4   윤슬 50 렌즈 분해 장면 (데모의 렌더 프레임에서)
set -euo pipefail
cd "$(dirname "$0")/.."
M=media; L=work/yunseul-50/demo/l; O=media/home
mkdir -p "$O"
N="scale=1600:900:flags=lanczos,fps=24,setsar=1,format=yuv420p,setpts=PTS-STARTPTS"
Q=(-an -c:v libx264 -preset slow -pix_fmt yuv420p -movflags +faststart)

reel() {
  ffmpeg -v error -y \
    -ss 5.6 -t 1 -i $M/kbeauty-serum/drg-tv15.mp4 -ss 5.6 -t 1 -i $M/kbeauty-serum/signiq-tv15.mp4 \
    -ss 10 -t 2 -i $M/headphone-film/v7.mp4 -ss 2.8 -t 2 -i $M/perfume-film/v5.mp4 \
    -ss 13 -t 2 -i $M/headphone/nothing-headphone-ad-v1-1080p.mp4 -ss 9.6 -t 2 -i $M/perfume-motion/labomba-motion-v1.mp4 \
    -ss 1.2 -t 2 -i $M/drink/ttalkak-20s.mp4 -ss 3.6 -t 2 -i $M/app/loop.mp4 \
    -framerate 24 -start_number 24 -t 2 -i $L/%03d.webp \
    -filter_complex "[0:v]$N[a];[1:v]$N[b];[2:v]$N[c];[3:v]$N[d];[4:v]$N[e];[5:v]$N[f];[6:v]$N[g];[7:v]$N[h];[8:v]$N[i];[a][b][c][d][e][f][g][h][i]concat=n=9:v=1,split[x][y];[y]scale=960:540:flags=lanczos[z]" \
    -map "[x]" "${Q[@]}" -crf 25 "$O/reel.mp4" -map "[z]" "${Q[@]}" -crf 26 "$O/reel-sm.mp4"
  ffmpeg -v error -y -i "$O/reel.mp4" -frames:v 1 -c:v libwebp -quality 82 "$O/reel.webp"
}
serum() {
  local S="scale=1280:720:flags=lanczos,fps=24,setsar=1,format=yuv420p,setpts=PTS-STARTPTS"
  ffmpeg -v error -y -ss 4.1 -t 1.3 -i $M/kbeauty-serum/signiq-tv15.mp4 -ss 9.3 -t 1.1 -i $M/kbeauty-serum/signiq-tv15.mp4 \
    -ss 4.3 -t 1.15 -i $M/kbeauty-serum/drg-tv15.mp4 -ss 9.3 -t 1.2 -i $M/kbeauty-serum/drg-tv15.mp4 \
    -filter_complex "[0:v]$S[a];[1:v]$S[b];[2:v]$S[c];[3:v]$S[d];[a][b][c][d]concat=n=4:v=1" "${Q[@]}" -crf 24 "$O/serum.mp4"
  ffmpeg -v error -y -i "$O/serum.mp4" -frames:v 1 -c:v libwebp -quality 82 "$O/serum.webp"
}
lens() {
  ffmpeg -v error -y -framerate 20 -start_number 10 -t 5.8 -i $L/%03d.webp -vf "fps=20,format=yuv420p" "${Q[@]}" -crf 23 "$O/lens.mp4"
  ffmpeg -v error -y -i "$L/060.webp" -c:v libwebp -quality 84 "$O/lens.webp"
}
# 하나만 다시 뽑으려면: bash src/make-media.sh serum
for job in "${@:-reel serum lens}"; do for j in $job; do $j & done; done
wait
ls -la "$O"
