#!/usr/bin/env bash
# Áudio do reels de Réveillon: só a trilha CC BY (Carefree, Kevin MacLeod). O som dos clipes do Gemini
# ficou de fora de propósito (16/12, retorno do Leandro): cada clipe traz música própria e brigava com a trilha. Rodar depois de `node scripts/story-video.mjs docs/reels-reveillon.html`.
# TRILHA= aponta o mp3 (incompetech.com/music/royalty-free/mp3-royaltyfree/Carefree.mp3).
set -euo pipefail
FF=${FFMPEG:-ffmpeg}
IN=${1:-docs/Irisa-reels-reveillon.mp4}
TRILHA=${TRILHA:-/tmp/claude-0/trilha/Carefree.mp3}
TOTAL=76.77
amb() { echo "[$1:a]atrim=$2:$3,asetpts=PTS-STARTPTS,afade=t=in:d=0.5,afade=t=out:st=$(python3 -c "print($3-$2-0.6)"):d=0.6,volume=$4,adelay=$5|$5"; }
"$FF" -y -v error -i "$IN" -i "$TRILHA" \
  -filter_complex "[1:a]atrim=0:$TOTAL,asetpts=PTS-STARTPTS,afade=t=in:d=1.2,afade=t=out:st=73.77:d=3,volume=1[m];
  [m]loudnorm=I=-16:TP=-1.5:LRA=11[out]" \
  -map 0:v -map "[out]" -c:v copy -c:a aac -b:a 192k -shortest "${IN%.mp4}.tmp.mp4"
mv "${IN%.mp4}.tmp.mp4" "$IN"
echo "áudio pronto em $IN"
