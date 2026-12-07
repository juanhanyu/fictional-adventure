"""python sheet.py out.jpg cols tileW img1 [img2 ...]  -> labelled grid contact sheet"""
import sys, os
from PIL import Image, ImageDraw, ImageFont
out, cols, tw = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
paths = sys.argv[4:]
th = int(tw * 9 / 16)
rows = (len(paths) + cols - 1) // cols
sheet = Image.new('RGB', (cols * tw, rows * (th + 22)), (20, 20, 24))
d = ImageDraw.Draw(sheet)
try:
    font = ImageFont.truetype('arial.ttf', 15)
except Exception:
    font = ImageFont.load_default()
for i, p in enumerate(paths):
    im = Image.open(p).convert('RGB').resize((tw, th), Image.LANCZOS)
    x, y = (i % cols) * tw, (i // cols) * (th + 22)
    sheet.paste(im, (x, y + 22))
    d.text((x + 6, y + 3), os.path.basename(os.path.dirname(p)) + '/' + os.path.basename(p), fill=(235, 235, 235), font=font)
sheet.save(out, quality=88)
print(out, sheet.size)
