#!/usr/bin/env bash
# Áudio do reels de família: trilha CC BY (Touching Moments One - Pulse, Kevin MacLeod) + ambiente dos três clipes
# do Gemini no instante em que aparecem. Rodar depois de `node scripts/story-video.mjs docs/reels-familia.html`.
# TRILHA= aponta o mp3 (incompetech.com/music/royalty-free/mp3-royaltyfree/Touching%20Moments%20One%20-%20Pulse.mp3).
set -euo pipefail
FF=${FFMPEG:-ffmpeg}
IN=${1:-docs/Irisa-reels-familia.mp4}
TRILHA=${TRILHA:-/tmp/claude-0/trilha/Touching Moments One - Pulse.mp3}
TOTAL=36.5
# [entrada, início no clipe, fim no clipe, volume, atraso ms] — mesmos tempos do SC em docs/reels-familia.html
amb() { echo "[$1:a]atrim=$2:$3,asetpts=PTS-STARTPTS,afade=t=in:d=0.5,afade=t=out:st=$(python3 -c "print($3-$2-0.6)"):d=0.6,volume=$4,adelay=$5|$5"; }
"$FF" -y -v error -i "$IN" -i "$TRILHA" \
  -i docs/clipes/familia-1-celular.mp4 -i docs/clipes/familia-2-mesa.mp4 -i docs/clipes/familia-3-porta.mp4 \
  -filter_complex "[1:a]atrim=0:$TOTAL,asetpts=PTS-STARTPTS,afade=t=in:d=1.2,afade=t=out:st=33.5:d=3,volume=0.8[m];
  $(amb 2 0.3 9.7 8dB 0)[a0]; $(amb 3 0.2 9.8 9dB 9200)[a1]; $(amb 4 0.3 9.7 10dB 18600)[a2];
  [m][a0][a1][a2]amix=inputs=4:normalize=0:duration=first,loudnorm=I=-16:TP=-1.5:LRA=11[out]" \
  -map 0:v -map "[out]" -c:v copy -c:a aac -b:a 192k -shortest "${IN%.mp4}.tmp.mp4"
mv "${IN%.mp4}.tmp.mp4" "$IN"
echo "áudio pronto em $IN"
