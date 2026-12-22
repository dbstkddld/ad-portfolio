#!/usr/bin/env bash
# 홈과 작품 페이지의 배경 영상과 스크롤 프레임을 원본에서 뽑는 스크립트.
#   bash src/make-media.sh              전부
#   bash src/make-media.sh reel tempo   고른 것만
# 결과: media/home/*.mp4 (소리 없는 반복 영상)과 *.webp (첫 장), media/seq/<이름>/*.webp (스크롤 프레임)
set -euo pipefail
cd "$(dirname "$0")/.."
M=media; L=work/yunseul-50/demo/l; O=media/home; S=media/seq
mkdir -p "$O" "$S"
Q=(-an -c:v libx264 -preset medium -pix_fmt yuv420p -movflags +faststart)
first() { ffmpeg -v error -y -i "$O/$1.mp4" -frames:v 1 -c:v libwebp -quality 80 "$O/$1.webp"; }

# cut <이름> <화질> <필터> <파일@시작+길이>...  : 구간을 잘라 이어 붙인다
cut() {
  local name=$1 crf=$2 vf=$3 in=() g="" c="" i=0 s f t d; shift 3
  for s in "$@"; do
    f=${s%@*}; t=${s#*@}; d=${t#*+}; t=${t%+*}
    in+=(-ss "$t" -t "$d" -i "$M/$f.mp4"); g+="[$i:v]$vf,fps=24,setsar=1,format=yuv420p,setpts=PTS-STARTPTS[v$i];"; c+="[v$i]"; i=$((i+1))
  done
  ffmpeg -v error -y "${in[@]}" -filter_complex "$g${c}concat=n=$i:v=1" "${Q[@]}" -crf "$crf" "$O/$name.mp4"
  first "$name"
}
WIDE="scale=1600:900:flags=lanczos"

# 첫 화면 하이라이트: 작품 하나에 2초, 순서는 works.json과 같아야 한다. reel은 가로, reel_v는 휴대폰용 세로
reel() {
  local N="$WIDE,fps=24,setsar=1,format=yuv420p,setpts=PTS-STARTPTS"
  ffmpeg -v error -y "${REEL[@]}" \
    -filter_complex "[0:v]$N[a];[1:v]$N[b];[2:v]$N[c];[3:v]$N[d];[4:v]$N[e];[5:v]$N[f];[6:v]$N[g];[7:v]$N[h];[8:v]$N[i];[a][b][c][d][e][f][g][h][i]concat=n=9:v=1[x]" \
    -map "[x]" "${Q[@]}" -crf 24 "$O/reel.mp4"
  first reel
}
reel_v() {
  local g="" c="" i=0 x
  for x in .5 .5 .45 .42 .5 .78 .5 .8 .62; do
    g+="[$i:v]crop=ih*9/16:ih:min(max(iw*$x-ow/2\,0)\,iw-ow):0,scale=720:1280:flags=lanczos,fps=24,setsar=1,format=yuv420p,setpts=PTS-STARTPTS[v$i];"; c+="[v$i]"; i=$((i+1))
  done
  ffmpeg -v error -y "${REEL[@]}" -filter_complex "$g${c}concat=n=9:v=1[x]" -map "[x]" "${Q[@]}" -crf 26 "$O/reel-v.mp4"
  first reel-v
}
REEL=(-ss 5.6 -t 1 -i $M/kbeauty-serum/drg-tv15.mp4 -ss 5.6 -t 1 -i $M/kbeauty-serum/signiq-tv15.mp4
  -ss 10 -t 2 -i $M/headphone-film/v7.mp4 -ss 2.8 -t 2 -i $M/perfume-film/v5.mp4
  -ss 13 -t 2 -i $M/headphone/nothing-headphone-ad-v1-1080p.mp4 -ss 9.6 -t 2 -i $M/perfume-motion/labomba-motion-v1.mp4
  -ss 1.2 -t 2 -i $M/drink/ttalkak-20s.mp4 -ss 3.6 -t 2 -i $M/app/loop.mp4
  -framerate 24 -start_number 24 -t 2 -i $L/%03d.webp)

# 세럼 두 편은 구성이 같아서 같은 시각을 잘라 나란히 튼다
serum() {
  local a="crop=900:1080" b="scale=720:864:flags=lanczos" f n
  for f in signiq drg; do
    cut "serum-$f" 26 "$a:510:0,$b" "kbeauty-serum/$f-tv15@0+1.1" "kbeauty-serum/$f-tv15@5.6+1.05" "kbeauty-serum/$f-tv15@8.05+1.1" "kbeauty-serum/$f-tv15@10.75+1.2" &
  done; wait
}
tempo()   { cut tempo 27 "$WIDE" headphone-film/v7@0.2+1.3 headphone-film/v7@10+1.3 headphone-film/film-01@9.8+1.3 headphone-film/film-02@10.2+1.3 headphone-film/film-03@1+1.3 headphone-film/film-04@10+1.3 headphone-film/film-05@2+1.3; }
evening() { cut evening 25 "$WIDE" perfume-film/v5@2.8+2.6 perfume-film/v5@6.2+1.6 perfume-film/v5@13+2 perfume-film/v5@24.2+2; }
button()  { cut button 25 "$WIDE" headphone/nothing-headphone-ad-v1-1080p@11+8.9; }
unfold()  { cut unfold 25 "$WIDE" perfume-motion/labomba-motion-v1@9.4+6.4; }
soda()    { cut soda 26 "$WIDE" drink/ttalkak-20s@0.3+3.5 drink/ttalkak-20s@11+2 drink/ttalkak-20s@17+2.4; }
soda_v()  { cut soda-v 29 "scale=720:1280:flags=lanczos" drink/ttalkak-15s-vertical@0+14.8; }
hamster() { cut hamster-v 29 "scale=720:1280:flags=lanczos" app/hamster-vertical-30s@0+29.8; }
lens() {
  ffmpeg -v error -y -framerate 20 -start_number 10 -t 5.8 -i $L/%03d.webp -vf "fps=20,format=yuv420p" "${Q[@]}" -crf 23 "$O/lens.mp4"
  ffmpeg -v error -y -i "$L/060.webp" -c:v libwebp -quality 84 "$O/lens.webp"
}
# 스크롤 프레임: seq <이름> <원본> <시작> <길이> <초당 장수>
seq() {
  rm -rf "${S:?}/$1"; mkdir -p "$S/$1"
  ffmpeg -v error -y -ss "$3" -t "$4" -i "$M/$2.mp4" -vf "fps=$5,scale=1440:810:flags=lanczos" -start_number 0 -c:v libwebp -quality 62 -compression_level 4 "$S/$1/%03d.webp"
}
seq_button() { seq button headphone/nothing-headphone-ad-v1-1080p 8.05 15.9 8; }
seq_unfold() { seq unfold perfume-motion/labomba-motion-v1 1.1 14.8 8; }

[ $# -gt 0 ] || set -- reel reel_v serum tempo evening button unfold soda soda_v hamster lens seq_button seq_unfold
for job in "$@"; do
  while [ "$(jobs -rp | wc -l)" -ge 4 ]; do wait -n; done
  "$job" &
done
wait
