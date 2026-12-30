"""python art/pack_charkha.py <render folder> : crops the still and packs the 36 wheel frames into one 6 x 6 sheet for the site."""
import os, sys
from PIL import Image
src, out = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'art')
im = Image.open(os.path.join(src, 'charkha.webp')).convert('RGBA'); W, H = im.size
im.crop((round(.06 * W), round(.115 * H), round(.905 * W), round(.90 * H))).save(os.path.join(out, 'charkha.webp'), quality=90, method=6)
fr = [Image.open(os.path.join(src, 'spin', f'{i:02d}.png')).convert('RGBA') for i in range(36)]
w = 440; h = round(w * fr[0].height / fr[0].width)
sheet = Image.new('RGBA', (w * 6, h * 6))
for i, f in enumerate(fr): sheet.paste(f.resize((w, h), Image.LANCZOS), (i % 6 * w, i // 6 * h))
sheet.save(os.path.join(out, 'charkha-spin.webp'), quality=58, alpha_quality=60, method=6)
print(fr[0].size, sheet.size)
t = Image.open(os.path.join(src, 'toran.webp')).convert('RGBA'); W, H = t.size
t.crop((0, round(.15 * H), W, round(.87 * H))).resize((1400, round(1400 * .72 * H / W)), Image.LANCZOS).save(os.path.join(out, 'toran.webp'), quality=86, method=6)
print(t.size)
