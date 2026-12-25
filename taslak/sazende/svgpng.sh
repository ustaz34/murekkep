#!/bin/bash
# svgpng.sh dosya.svg çıktı.png en boy
google-chrome --headless=new --no-sandbox --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --user-data-dir=/tmp/claude-0/s/919849602988/scratchpad/sazende/krom --window-size=$3,$4 --screenshot="$2" "file://$1" >/dev/null 2>&1
