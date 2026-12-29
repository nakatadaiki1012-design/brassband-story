# 「楽器と手だけ」の絵(緑の背景)を取りこむ。手首の根本は、楽器から遠いほどぼかして消す
# 使い方: python3 tools/hold.py 絵のファイル 楽器の記号(f o c g s h t b e u k p)
import sys, os
import numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, os.path.dirname(__file__))
import cutout
def hold(path):
    im = Image.fromarray(cutout.cut(path).round().astype('uint8'), 'RGBA').resize((810, 1080), Image.LANCZOS); a = np.asarray(im).astype(float)
    r, g, b, al = [a[..., i] for i in range(4)]
    skin = (al > 60) & (r > 205) & (g > 165) & (b > 135) & (r - b > 22); inst = (al > 60) & ~skin & ~((r < 90) & (g < 90) & (b < 90) & (np.abs(r - b) > 12))
    m = Image.fromarray((inst * 255).astype('uint8')).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(5))
    R = int(sys.argv[3]) if len(sys.argv) > 3 else 141  # ぼかし始める遠さ。太い楽器は小さめに。0 でぼかしなし
    if R == 0: return im  # 0 ならぼかさない(マレットのように細い物は、ぼかすと棒が消える)
    near = np.asarray(m.filter(ImageFilter.MaxFilter(R)).filter(ImageFilter.GaussianBlur(R * .28))).astype(float) / 255
    a[..., 3] = al * np.clip((near - .25) / .5, 0, 1); return Image.fromarray(a.round().astype('uint8'), 'RGBA')
if __name__ == '__main__':
    p = os.path.join(os.path.dirname(__file__), '../game/art', f'hold_{sys.argv[2]}.webp'); hold(sys.argv[1]).save(p, quality=88, method=6); print(p, os.path.getsize(p) // 1024, 'KB')
