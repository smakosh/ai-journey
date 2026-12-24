import collections, heapq, json, os
import cv2
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "..", ".data", "notebook-src")
OUT = os.path.join(HERE, "..", "public", "ink")
os.makedirs(OUT, exist_ok=True)
S = 3

im = np.array(Image.open(SRC).convert("RGB"))
h, w = im.shape[:2]
big = cv2.resize(im, (w * S, h * S), interpolation=cv2.INTER_LANCZOS4)
big = cv2.GaussianBlur(big, (0, 0), 1.1)
lab = cv2.cvtColor(big, cv2.COLOR_RGB2LAB).astype(np.float32)
L = lab[:, :, 0]
paper = cv2.morphologyEx(cv2.resize(L, (w, h)), cv2.MORPH_CLOSE, np.ones((31, 31)))
paper = cv2.resize(cv2.GaussianBlur(paper, (0, 0), 14), (w * S, h * S))
D = paper - L
alpha = np.clip((D - 34) / 34, 0, 1)
flat = cv2.morphologyEx(alpha, cv2.MORPH_OPEN, np.ones((1, 15 * S), np.uint8))
thick = cv2.morphologyEx(alpha, cv2.MORPH_OPEN, np.ones((4 * S, 1), np.uint8))
rule = cv2.dilate(((flat > 0.03) & (thick < 0.12)).astype(np.uint8), np.ones((3, 3), np.uint8))
alpha = np.where((rule > 0) & (thick < 0.2) & (cv2.GaussianBlur(D, (0, 0), 3 * S) < 24) & (D < 62), 0, alpha)

WORDS = [
    ("My", 0, 55, 136), ("skills", 0, 146, 282), ("will", 0, 290, 422), ("be", 0, 426, 492), ("about", 0, 500, 642),
    ("solving", 0, 660, 814), ("real", 0, 815, 934), ("life", 0, 936, 1046), ("problems", 0, 1050, 1296),
    ("with", 1, 92, 226), ("js/python", 1, 230, 500), ("by", 1, 514, 590), ("making", 1, 594, 750), ("web/mobile", 1, 762, 1034),
    ("apps", 1, 1038, 1164), ("empowered", 1, 1168, 1440), ("with", 2, 72, 216), ("Ai.", 2, 220, 296),
]
ROWS = [(52, 200), (164, 288), (262, 338)]

seed = (D > 58).astype(np.uint8)
weak = ((D > 38) & (alpha > 0)).astype(np.uint8)
n, lbl, stats, cent = cv2.connectedComponentsWithStats(weak, connectivity=8)
word_of = {}
for i in range(1, n):
    x, y, bw, bh, area = stats[i]
    if area < 34 * S or not seed[lbl == i].any():
        continue
    if bh < 6 * S and bw > 7 * bh:
        continue
    cx, cy = cent[i][0] / S, cent[i][1] / S
    best, score = None, 1e9
    for k, (name, row, x0, x1) in enumerate(WORDS):
        y0, y1 = ROWS[row]
        if x0 - 4 <= cx <= x1 + 4 and y0 <= cy <= y1:
            mid = {0: 118, 1: 218, 2: 306}[row]
            d = abs(cy - mid)
            if d < score:
                best, score = k, d
    if best is not None:
        word_of[i] = best

keep = np.isin(lbl, list(word_of))
keep = cv2.dilate(keep.astype(np.uint8), np.ones((3, 3)))
alpha = np.where(keep > 0, alpha, 0)
owner = np.full(lbl.shape, -1, np.int32)
for i, k in word_of.items():
    owner[lbl == i] = k
grow = cv2.dilate((owner + 1).astype(np.uint8), np.ones((3, 3)))
owner = np.where(owner >= 0, owner, grow.astype(np.int32) - 1)

time = np.zeros(lbl.shape, np.float32)
clock = 0.0
spans = []
for k, (name, row, x0, x1) in enumerate(WORDS):
    parts = [i for i, o in word_of.items() if o == k]
    parts.sort(key=lambda i: stats[i][0] + (30 * S if stats[i][4] < 260 * S else 0))
    start = clock
    for i in parts:
        x, y, bw, bh, area = stats[i]
        x, y = max(0, x - 2), max(0, y - 2)
        bw, bh = bw + 4, bh + 4
        m = (alpha[y : y + bh, x : x + bw] > 0.02) & (owner[y : y + bh, x : x + bw] == k)
        ys, xs = np.nonzero((lbl[y : y + bh, x : x + bw] == i))
        s = np.argmin(xs + 0.25 * ys)
        dist = np.full(m.shape, np.inf, np.float32)
        q = [(0.0, int(ys[s]), int(xs[s]))]
        dist[ys[s], xs[s]] = 0
        while q:
            d, cy, cx = heapq.heappop(q)
            if d > dist[cy, cx]:
                continue
            for dy, dx, c in ((0, 1, 1), (1, 0, 1), (0, -1, 1), (-1, 0, 1), (1, 1, 1.414), (1, -1, 1.414), (-1, 1, 1.414), (-1, -1, 1.414)):
                a, b = cy + dy, cx + dx
                if 0 <= a < m.shape[0] and 0 <= b < m.shape[1] and m[a, b] and d + c < dist[a, b]:
                    dist[a, b] = d + c
                    heapq.heappush(q, (d + c, a, b))
        ok = np.isfinite(dist)
        length = float(dist[ok].max()) if ok.any() else 0
        t = time[y : y + bh, x : x + bw]
        t[ok] = clock + dist[ok]
        clock += length + 6 * S
    spans.append((start, clock))
    clock += 14 * S

total = clock
yy, xx = np.nonzero(alpha > 0.02)
top, bottom, left, right = yy.min(), yy.max(), xx.min(), xx.max()
pad = 6
top, left, bottom, right = max(0, top - pad), max(0, left - pad), min(h * S, bottom + pad), min(w * S, right + pad)
A = (alpha[top:bottom, left:right] * 255).astype(np.uint8)
T = np.clip(time[top:bottom, left:right] / total * 65535, 0, 65535).astype(np.uint16)
rgb = np.stack([T >> 8, T & 255, A], -1).astype(np.uint8)
Image.fromarray(rgb).save(os.path.join(OUT, "line.png"), optimize=True)

words = []
for k, (name, row, x0, x1) in enumerate(WORDS):
    m = (owner == k) & (alpha > 0.1)
    ys, xs = np.nonzero(m)
    bx = [int(v) for v in (max(0, xs.min() - left - 3), max(0, ys.min() - top - 3), xs.max() - left + 4, ys.max() - top + 4)]
    words.append({"word": name, "row": row, "box": bx, "t": [round(float(spans[k][0]) / total, 5), round(float(spans[k][1]) / total, 5)]})
    cut = np.zeros((bx[3] - bx[1], bx[2] - bx[0], 4), np.uint8)
    region = owner[top + bx[1] : top + bx[3], left + bx[0] : left + bx[2]] == k
    cut[:, :, 3] = np.where(region, A[bx[1] : bx[3], bx[0] : bx[2]], 0)
    Image.fromarray(cut).save(os.path.join(OUT, f"w{k:02d}.png"), optimize=True)
order = np.argsort(T, axis=None)
order = order[(A.ravel()[order] > 60)]
ay, ax = np.unravel_index(order, T.shape)
at = T.ravel()[order] / 65535
nib = []
for q in np.linspace(0, 1, 900):
    lo, hi = np.searchsorted(at, [q - 0.0009, q + 0.0009])
    if hi - lo > 4:
        nib.append([round(float(q), 4), round(float(np.median(ax[lo:hi])), 1), round(float(np.median(ay[lo:hi])), 1)])
json.dump({"photo": [w, h], "origin": [round(left / S, 2), round(top / S, 2)], "nib": nib}, open(os.path.join(HERE, "..", "film", "nib.json"), "w"))
json.dump({"width": int(right - left), "height": int(bottom - top), "scale": S, "words": words}, open(os.path.join(OUT, "line.json"), "w"), indent=1)
print(A.shape, total, os.path.getsize(os.path.join(OUT, "line.png")))
prev = np.full((*A.shape, 3), (236, 231, 243), np.float32)
ink = np.array([35, 44, 134], np.float32)
prev = prev * (1 - A[..., None] / 255) + ink * (A[..., None] / 255)
Image.fromarray(prev.astype(np.uint8)).save(os.path.join(HERE, "..", ".data", "sheets", "line.png"))
half = np.where(T[..., None] < 65535 * 0.42, prev, 236)
Image.fromarray(half.astype(np.uint8)).save(os.path.join(HERE, "..", ".data", "sheets", "half.png"))
