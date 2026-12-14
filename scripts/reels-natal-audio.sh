#!/usr/bin/env bash
# Áudio do reels de Natal: trilha CC BY (Touching Moments One - Pulse, Kevin MacLeod) + ambiente dos clipes do Gemini
# no instante em que aparecem (o 3º clipe entra duas vezes: porta e close). Rodar depois de
# `node scripts/story-video.mjs docs/reels-natal.html`. TRILHA= aponta o mp3
# (incompetech.com/music/royalty-free/mp3-royaltyfree/Touching%20Moments%20One%20-%20Pulse.mp3).
set -euo pipefail
FF=${FFMPEG:-ffmpeg}
IN=${1:-docs/Irisa-reels-natal.mp4}
TRILHA=${TRILHA:-/tmp/claude-0/trilha/Touching Moments One - Pulse.mp3}
TOTAL=34.3
amb() { echo "[$1:a]atrim=$2:$3,asetpts=PTS-STARTPTS,afade=t=in:d=0.5,afade=t=out:st=$(python3 -c "print($3-$2-0.6)"):d=0.6,volume=$4,adelay=$5|$5"; }
"$FF" -y -v error -i "$IN" -i "$TRILHA" \
  -i docs/clipes/natal-1-porta.mp4 -i docs/clipes/natal-2-celular.mp4 -i docs/clipes/natal-3-abraco.mp4 \
  -filter_complex "[1:a]atrim=0:$TOTAL,asetpts=PTS-STARTPTS,afade=t=in:d=1.2,afade=t=out:st=31.3:d=3,volume=0.8[m];
  $(amb 2 0.2 9.8 8dB 0)[a0]; $(amb 3 0.2 9.8 8dB 9600)[a1]; [4:a]asplit=2[h1][h2]; [h1]atrim=0.0:2.7,asetpts=PTS-STARTPTS,afade=t=in:d=0.5,afade=t=out:st=2.1:d=0.6,volume=10dB,adelay=19200|19200[a2]; [h2]atrim=6.3:10.0,asetpts=PTS-STARTPTS,afade=t=in:d=0.5,afade=t=out:st=3.1:d=0.6,volume=10dB,adelay=21900|21900[a3];
  [m][a0][a1][a2][a3]amix=inputs=5:normalize=0:duration=first,loudnorm=I=-16:TP=-1.5:LRA=11[out]" \
  -map 0:v -map "[out]" -c:v copy -c:a aac -b:a 192k -shortest "${IN%.mp4}.tmp.mp4"
mv "${IN%.mp4}.tmp.mp4" "$IN"
echo "áudio pronto em $IN"
