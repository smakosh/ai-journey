#!/bin/sh
set -e
cd "$(dirname "$0")"
M=$(ffmpeg -hide_banner -i premaster.wav -af loudnorm=I=-14:TP=-1.2:LRA=11:print_format=json -f null - 2>&1 | sed -n '/{/,/}/p')
v() { echo "$M" | sed -n "s/.*\"$1\" : \"\([^\"]*\)\".*/\1/p"; }
ffmpeg -v error -y -i premaster.wav -af "loudnorm=I=-14:TP=-1.2:LRA=11:measured_I=$(v input_i):measured_TP=$(v input_tp):measured_LRA=$(v input_lra):measured_thresh=$(v input_thresh):offset=$(v target_offset):linear=true,alimiter=limit=0.87:level=false" -ar 48000 -c:a pcm_s24le ../../public/film/mix.wav
ffmpeg -hide_banner -i ../../public/film/mix.wav -af ebur128=peak=true -f null - 2>&1 | tail -14 | grep -E "I:|LRA:|Peak:"
