#!/usr/bin/env bash
# Áudio do reels da anistia: trilha CC BY (Touching Moments One - Pulse, Kevin MacLeod) + ambiente de cada clipe
# no instante em que ele aparece. Rodar depois de `node scripts/story-video.mjs docs/reels-anistia.html`.
# TRILHA= aponta o mp3 (baixar de incompetech.com/music/royalty-free/mp3-royaltyfree/Touching%20Moments%20One%20-%20Pulse.mp3).
set -euo pipefail
FF=${FFMPEG:-ffmpeg}
IN=${1:-docs/Irisa-reels-anistia.mp4}
TRILHA=${TRILHA:-/tmp/claude-0/trilha/Touching Moments One - Pulse.mp3}
TOTAL=41.5
# [entrada, atraso ms, volume] — mesmos tempos/offsets do SC em docs/reels-anistia.html
amb() { echo "[$1:a]atrim=$2:$3,asetpts=PTS-STARTPTS,afade=t=in:d=0.5,afade=t=out:st=$(python3 -c "print($3-$2-0.5)"):d=0.5,volume=$4,adelay=$5|$5"; }
"$FF" -y -v error -i "$IN" -i "$TRILHA" \
  -i docs/clipes/anistia-1-rua.mp4 -i docs/clipes/anistia-2-censura.mp4 -i docs/clipes/anistia-3-porta.mp4 \
  -i docs/clipes/anistia-4-virada.mp4 -i docs/clipes/anistia-5b-maos-rio.mp4 -i docs/clipes/irise-dante.mp4 \
  -filter_complex "[1:a]atrim=0:$TOTAL,asetpts=PTS-STARTPTS,afade=t=in:d=1.2,afade=t=out:st=38.5:d=3,volume=0.85[m];
  $(amb 2 0.6 6.2 8dB 0)[a0]; $(amb 3 0.4 5.8 8dB 5600)[a1]; $(amb 4 0.6 6.0 8dB 11000)[a2];
  $(amb 5 0.2 7.2 6dB 16400)[a3]; $(amb 6 0.4 5.8 6dB 23400)[a4]; $(amb 7 1.0 6.8 6dB 28800)[a5];
  [m][a0][a1][a2][a3][a4][a5]amix=inputs=7:normalize=0:duration=first,loudnorm=I=-16:TP=-1.5:LRA=11[out]" \
  -map 0:v -map "[out]" -c:v copy -c:a aac -b:a 192k -shortest "${IN%.mp4}.tmp.mp4"
mv "${IN%.mp4}.tmp.mp4" "$IN"
echo "áudio pronto em $IN"
