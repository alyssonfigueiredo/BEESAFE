#!/usr/bin/env bash
# Põe áudio no reel "Qual irise é você?" (docs/Irisa-reels-qual-irise.mp4), que o story-video.mjs grava mudo.
# - Trilha: "Cheery Monday", Kevin MacLeod (incompetech.com), CC BY 4.0 — crédito obrigatório na legenda.
# - Ambiente dos clipes do Gemini só onde não tem fala: Léo (1), Dante (4), Yara (6), Dandara (7).
#   Bento e Rafa falam em inglês (fora); Kai e Ali não têm áudio.
# Tempos = INI + i*DUR do html (INI 4300, DUR 5800); o clipe começa no offset p[7] do html (1,0 s nesses quatro).
# Uso: bash scripts/reels-qual-irise-audio.sh   (FFMPEG=/usr/bin/ffmpeg no cloud)
set -euo pipefail
cd "$(dirname "$0")/.."
FF=${FFMPEG:-ffmpeg}
IN=docs/Irisa-reels-qual-irise.mp4
TRILHA=${TRILHA:-/tmp/claude-0/trilha/Cheery Monday.mp3}
if [ ! -s "$TRILHA" ]; then
  mkdir -p "$(dirname "$TRILHA")"
  curl -sL -o "$TRILHA" "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Cheery%20Monday.mp3"
fi
TOTAL=58.2
amb() { # entrada, início do beat em ms, ganho
  echo "[$1:a]atrim=1.0:6.8,asetpts=PTS-STARTPTS,afade=t=in:d=0.5,afade=t=out:st=5.3:d=0.5,volume=$3,adelay=$2|$2"
}
"$FF" -y -v error -i "$IN" -i "$TRILHA" \
  -i docs/clipes/irise-leo.mp4 -i docs/clipes/irise-dante.mp4 -i docs/clipes/irise-yara.mp4 -i docs/clipes/irise-dandara.mp4 \
  -filter_complex "
  [1:a]atrim=0:$TOTAL,asetpts=PTS-STARTPTS,afade=t=in:d=0.8,afade=t=out:st=55.2:d=3,volume=0.9[m];
  $(amb 2 10100 6dB)[a1]; $(amb 3 27500 12dB)[a4]; $(amb 4 39100 5dB)[a6]; $(amb 5 44900 5dB)[a7];
  [m][a1][a4][a6][a7]amix=inputs=5:normalize=0:duration=first,loudnorm=I=-16:TP=-1.5:LRA=11[out]" \
  -map 0:v -map "[out]" -c:v copy -c:a aac -b:a 192k -shortest "${IN%.mp4}.tmp.mp4"
mv "${IN%.mp4}.tmp.mp4" "$IN"
ffprobe -v error -show_entries stream=codec_type,duration -of csv=p=0 "$IN"
