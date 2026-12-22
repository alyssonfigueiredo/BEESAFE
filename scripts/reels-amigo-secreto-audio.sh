#!/usr/bin/env bash
# Áudio do reels do amigo secreto dos irises: só a trilha CC BY (Deck the Halls B (arranjo de Kevin MacLeod)). O som dos clipes do Gemini
# ficou de fora de propósito (mesma regra do reels de Réveillon, 16/12): cada clipe traz música própria e brigava com a trilha. Rodar depois de `node scripts/story-video.mjs docs/reels-amigo-secreto.html`.
# TRILHA= aponta o mp3 (incompetech.com/music/royalty-free/mp3-royaltyfree/Deck the Halls B.mp3).
set -euo pipefail
FF=${FFMPEG:-ffmpeg}
IN=${1:-docs/Irisa-reels-amigo-secreto.mp4}
TRILHA=${TRILHA:-/tmp/claude-0/trilha/Deck the Halls B.mp3}
TOTAL=66.5
amb() { echo "[$1:a]atrim=$2:$3,asetpts=PTS-STARTPTS,afade=t=in:d=0.5,afade=t=out:st=$(python3 -c "print($3-$2-0.6)"):d=0.6,volume=$4,adelay=$5|$5"; }
"$FF" -y -v error -i "$IN" -i "$TRILHA" \
  -filter_complex "[1:a]atrim=0:$TOTAL,asetpts=PTS-STARTPTS,afade=t=in:d=1.2,afade=t=out:st=63.5:d=3,volume=1[m];
  [m]loudnorm=I=-16:TP=-1.5:LRA=11[out]" \
  -map 0:v -map "[out]" -c:v copy -c:a aac -b:a 192k -shortest "${IN%.mp4}.tmp.mp4"
mv "${IN%.mp4}.tmp.mp4" "$IN"
echo "áudio pronto em $IN"
