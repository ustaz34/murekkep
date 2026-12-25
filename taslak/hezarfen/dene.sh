#!/bin/bash
# yeni sürümü birleştirir, kareleri çizer: dene.sh [ad,ad…] [--profil]
cd /tmp/claude-0/s/919849602988/scratchpad/hezarfen && python3 yeni/yap.py > is/uzun.txt; node kare2.mjs yeni cek/yeni/ --yeni "$@" 2>&1 | grep -v "^    at \|^Node\|^$"
