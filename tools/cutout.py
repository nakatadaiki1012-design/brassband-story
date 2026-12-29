# Geminiの絵(緑の背景)から背景を消して、game/art に入れる
# 使い方: python3 tools/cutout.py 絵のファイル 人物_表情   例: python3 tools/cutout.py a.jpg m_twin_smile
import sys, os
import numpy as np
from PIL import Image
def cut(path):
    a = np.asarray(Image.open(path).convert('RGB'), float); bg = np.median(np.concatenate([a[:30].reshape(-1, 3), a[:200, :30].reshape(-1, 3)]), 0)
    k = (a[..., 1] - np.maximum(a[..., 0], a[..., 2])) / (bg[1] - max(bg[0], bg[2])); al = 1 - np.clip((k - .05) / .8, 0, 1)
    k = np.clip(k, 0, 1)[..., None]; c = np.clip((a - bg * k) / np.maximum(1 - k, .08), 0, 255); c[..., 1] = np.minimum(c[..., 1], np.maximum(c[..., 0], c[..., 2]))
    return np.dstack([c, al * 255])
def save(a, name, h=1080):
    im = Image.fromarray(a.round().astype('uint8'), 'RGBA').resize((h * 3 // 4, h), Image.LANCZOS); p = os.path.join(os.path.dirname(__file__), '../game/art', name + '.webp'); im.save(p, quality=86, method=6); return p
if __name__ == '__main__':
    p = save(cut(sys.argv[1]), sys.argv[2]); print(p, os.path.getsize(p) // 1024, 'KB')
