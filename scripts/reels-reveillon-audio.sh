#!/usr/bin/env bash
# Áudio do reels de Réveillon: trilha CC BY (Carefree, Kevin MacLeod) + ambiente dos cinco clipes do Gemini
# no instante em que aparecem. Rodar depois de `node scripts/story-video.mjs docs/reels-reveillon.html`.
# TRILHA= aponta o mp3 (incompetech.com/music/royalty-free/mp3-royaltyfree/Carefree.mp3).
set -euo pipefail
FF=${FFMPEG:-ffmpeg}
IN=${1:-docs/Irisa-reels-reveillon.mp4}
TRILHA=${TRILHA:-/tmp/claude-0/trilha/Carefree.mp3}
TOTAL=56.5
amb() { echo "[$1:a]atrim=$2:$3,asetpts=PTS-STARTPTS,afade=t=in:d=0.5,afade=t=out:st=$(python3 -c "print($3-$2-0.6)"):d=0.6,volume=$4,adelay=$5|$5"; }
"$FF" -y -v error -i "$IN" -i "$TRILHA" \
  -i docs/clipes/reveillon-1-hotel.mp4 -i docs/clipes/reveillon-2-orla.mp4 -i docs/clipes/reveillon-3-luna.mp4 \
  -i docs/clipes/reveillon-4-pulseira.mp4 -i docs/clipes/reveillon-5-fogos.mp4 \
  -filter_complex "[1:a]atrim=0:$TOTAL,asetpts=PTS-STARTPTS,afade=t=in:d=1.2,afade=t=out:st=53.5:d=3,volume=0.75[m];
  $(amb 2 0.2 9.8 6dB 0)[a0]; $(amb 3 0.2 9.8 6dB 9600)[a1]; $(amb 4 0.2 9.8 6dB 19200)[a2]; $(amb 5 0.2 9.8 6dB 28800)[a3]; $(amb 6 0.2 9.8 9dB 38400)[a4];
  [m][a0][a1][a2][a3][a4]amix=inputs=6:normalize=0:duration=first,loudnorm=I=-16:TP=-1.5:LRA=11[out]" \
  -map 0:v -map "[out]" -c:v copy -c:a aac -b:a 192k -shortest "${IN%.mp4}.tmp.mp4"
mv "${IN%.mp4}.tmp.mp4" "$IN"
echo "áudio pronto em $IN"
