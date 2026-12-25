#!/usr/bin/env python3
"""zum.py çıktı.png girdi.png x y en boy ölçek"""
import sys
from PIL import Image
o,g,*n=sys.argv[1:]; x,y,w,h,s=map(int,n)
Image.open(g).convert('L').crop((x,y,x+w,y+h)).resize((w*s,h*s),0).save(o)
