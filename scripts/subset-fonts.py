#!/usr/bin/env python3
"""Cắt font Apple trong fonts-src/apple/ thành woff2 nhẹ (Latin + tiếng Việt) để web nạp nhanh.
Đường nét glyph và mọi tính năng OpenType (số đều tnum, cv, ss...) giữ nguyên, chỉ bỏ ký tự thừa.
Chạy: python3 scripts/subset-fonts.py   (cần: pip install fonttools brotli)"""
import os, sys
from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = os.path.join(os.path.dirname(__file__), '..')
SRC, OUT = os.path.join(ROOT, 'fonts-src', 'apple'), os.path.join(ROOT, 'public', 'fonts', 'apple')
RANGES = ('U+0000-024F,U+0250-02AF,U+02B0-02FF,U+0300-036F,U+1E00-1EFF,U+2000-206F,U+2070-209F,U+20A0-20CF,'
          'U+2100-214F,U+2150-218F,U+2190-21FF,U+2200-22FF,U+25A0-25FF,U+2600-26FF,U+FB00-FB06,U+FEFF,U+FFFD')
FILES = {'SF-Pro-Text-Regular.otf': 'sf-pro-text.woff2', 'SF-Pro-Display-Regular.otf': 'sf-pro-display.woff2',
         'SF-Mono-Regular.otf': 'sf-mono.woff2', 'NewYork.ttf': 'new-york.woff2'}
os.makedirs(OUT, exist_ok=True)
for src, dst in FILES.items():
    p = os.path.join(SRC, src)
    if not os.path.exists(p):
        sys.exit(f'Thiếu {p}')
    opts = subset.Options()
    opts.flavor = 'woff2'; opts.layout_features = ['*']; opts.name_IDs = ['*']; opts.notdef_outline = True
    opts.glyph_names = False; opts.hinting = False; opts.drop_tables += ['DSIG']
    font = TTFont(p)
    s = subset.Subsetter(opts)
    s.populate(unicodes=subset.parse_unicodes(RANGES))
    s.subset(font)
    out = os.path.join(OUT, dst)
    font.flavor = 'woff2'; font.save(out)
    print(f'{src:28s} {os.path.getsize(p)/1024:7.0f}KB -> {dst:20s} {os.path.getsize(out)/1024:5.0f}KB')
