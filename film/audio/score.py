import json, math, os, pathlib, random, re
from functools import lru_cache

import numpy as np
import soundfile as sf
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt, sosfiltfilt

here = pathlib.Path(__file__).parent
bank = pathlib.Path(os.environ["VSCO_DIR"])
tl = json.loads((here.parent / "timeline.json").read_text())
L = tl["lines"]
R = 48000
END = tl["duration"]
N = int(END * R)
B = 60 / tl["bpm"]
PI = np.pi
rng = np.random.default_rng(2017)
rnd = random.Random(2017)
mus, fx, send = np.zeros((N, 2)), np.zeros((N, 2)), np.zeros((N, 2))
pump = np.ones(N)


def cue(k, w=None):
    if w is None:
        return L[k]["start"]
    for row in L[k]["words"][w:]:
        if row[1] is not None:
            return row[1]
    return L[k]["end"]


end = lambda k: L[k]["end"]
sec = lambda d: np.arange(int(d * R)) / R
filt = lambda a, f, kind="lowpass", n=2: sosfilt(butter(n, f, kind, fs=R, output="sos"), a, axis=0)
noise = lambda d, l=200, h=12000: filt(rng.standard_normal(int(d * R)), [l, h], "bandpass")
hz = lambda n: 440 * 2 ** ((n - 69) / 12)
osc = lambda x: np.sin(2 * PI * x)
norm = lambda a: a / max(np.max(np.abs(a)), 1e-7)


def edges(n, a=0.002, r=0.04):
    t = np.arange(n) / R
    return np.minimum(t / a, 1) * np.clip((t[-1] - t) / r, 0, 1)


banks = {}
for path in sorted(bank.glob("*.wav")):
    n = path.stem
    m = re.search("_([A-G])([0-9])_", n)
    if not m:
        continue
    k = "soft" if n.startswith("UR1") and "_pp_" in n else "pno" if n.startswith("UR1") else "vln" if "Ens_sus" in n else "vs" if "Ens_Sp" in n else "vc" if n.startswith("sus") else "cs" if n.startswith("spic") else "hp" if n.startswith("KSHarp") else "mar"
    banks.setdefault(k, {})[(int(m[2]) + (2 if k in ("vc", "vln", "vs", "cs", "mar") else 1)) * 12 + "C D EF G A B".index(m[1])] = path


@lru_cache(None)
def raw(path):
    x, s = sf.read(path, always_2d=True)
    x = x.mean(axis=1)
    if s != R:
        x = resample_poly(x, R, s)
    x = filt(x, 38, "highpass")
    on = np.argmax(np.abs(x) > 0.04 * np.max(np.abs(x)))
    return x[max(0, on - 200) :]


@lru_cache(800)
def tone(k, n):
    b = banks[k]
    key = min(b, key=lambda q: abs(q - n))
    v = raw(b[key])
    y = np.interp(np.arange(0, len(v) - 1, 2 ** ((n - key) / 12)), np.arange(len(v)), v)
    return norm(y[: 7 * R])


def put(bus, t, x, vol=0.4, pan=0.0, wet=0.12):
    i = round(t * R)
    if i < 0:
        x, i = x[-i:], 0
    n = min(len(x), N - i)
    if n <= 0:
        return
    a = (x[:n, None] if x.ndim == 1 else x[:n]) * vol * np.array([math.sqrt(1 - pan), math.sqrt(1 + pan)])
    bus[i : i + n] += a
    if wet:
        send[i : i + n] += wet * a


def note(t, k, n, d, v, pan=0.0, wet=0.25):
    if k in banks:
        short, long = k in ("vs", "cs"), k in ("vln", "vc")
        r = 0.12 if short else 0.5 if long else 0.7
        y = tone(k, n)[: int((d + r) * R)].copy()
        y *= edges(len(y), 0.16 if long else 0.002, r)
        t -= 0.08 if long else 0.035 if short else 0
        put(mus, t, filt(y, 3400) if k == "soft" else y, v, pan, wet)
        return
    s = sec(d + {"pad": 0.8, "bell": 0.6, "pluck": 0.2}.get(k, 0.05))
    a = hz(n) * s
    if k == "sub":
        y = (osc(a) + 0.22 * osc(2 * a) + 0.08 * osc(3 * a)) * edges(len(s), 0.012, 0.05) * np.exp(-0.4 * s)
    elif k == "pluck":
        y = (osc(a + 0.55 * np.exp(-14 * s) * osc(2 * a)) + 0.2 * osc(2.003 * a)) * np.exp(-6.8 * s) * edges(len(s), 0.002, 0.1)
    elif k == "bell":
        y = (osc(a) + 0.3 * osc(2.004 * a) * np.exp(-3 * s) + 0.14 * osc(3.017 * a) * np.exp(-8 * s)) * np.exp(-2.2 * s) * edges(len(s), 0.003, 0.3)
    else:
        y = sum(osc(a * (1 + q) * m + p) / m**1.6 for q, p in ((-0.004, 0.12), (0.0036, 0.71), (0.0002, 0.24)) for m in range(1, 6))
        y = filt(y * np.minimum(s / 0.6, 1) * np.clip((s[-1] - s) / 0.8, 0, 1), 2400)
    put(mus, t, norm(y), v, pan, wet)


def chord(t, k, ch, d, v, wet=0.3, strum=0.014):
    for i, n in enumerate(ch):
        note(t + i * strum, k, n, d, v * rnd.uniform(0.86, 1.05), -0.42 + 0.84 * i / max(1, len(ch) - 1), wet)


@lru_cache(None)
def drum(k):
    if k == "kick":
        s = sec(0.5)
        return norm(osc(46 * s + 2.3 * (1 - np.exp(-34 * s))) * np.exp(-8 * s) + noise(0.5, 2200, 8000) * np.exp(-260 * s) * 0.05)
    if k == "snap":
        s = sec(0.3)
        e = sum(np.where(s > q, np.exp(-95 * (s - q)), 0) for q in (0, 0.009, 0.019))
        return norm(noise(0.3, 1100, 9500) * (0.7 * e + 0.35 * np.exp(-19 * s)))
    if k in ("hat", "shake", "open"):
        s = sec(0.3)
        y = noise(0.3, 7000, 16000) * np.exp(-{"hat": 70, "shake": 30, "open": 14}[k] * s)
        return norm(y * (np.minimum(s / 0.025, 1) if k == "shake" else 1))
    if k == "tick":
        s = sec(0.05)
        return norm((noise(0.05, 2300, 7000) * 0.6 + osc(1180 * s)) * np.exp(-120 * s))
    if k == "tok":
        s = sec(0.14)
        return norm((osc(430 * s + 0.6 * (1 - np.exp(-80 * s))) + 0.3 * noise(0.14, 700, 4200)) * np.exp(-42 * s) + 0.5 * osc(120 * s) * np.exp(-30 * s))
    if k == "key":
        s = sec(0.06)
        return norm(noise(0.06, 1500, 9000) * np.exp(-150 * s) + 0.7 * osc(210 * s) * np.exp(-80 * s))
    if k == "pen":
        s = sec(0.09)
        return norm(noise(0.09, 2600, 7600) * np.sin(PI * s / 0.09) ** 0.7)
    f = {"wood": "snare1_click", "big": "bdrum_f_1", "tom": "EthnicLargeMallet_hit_f_1"}[k]
    y = raw(bank / f"{f}.wav")[: 3 * R]
    return norm(y * edges(len(y), 0.0005, 0.05))


def hit(t, k, v=0.3, pan=0.0, wet=None, bus=None):
    put(mus if bus is None else bus, t, drum(k), v, pan, {"kick": 0.01, "big": 0.32, "tom": 0.3, "snap": 0.15, "tok": 0.2}.get(k, 0.07) if wet is None else wet)
    if k == "kick":
        i = max(0, int(t * R))
        d = pump[i : i + int(0.32 * R)]
        d[:] = np.minimum(d, 1 - 0.34 * min(1, v * 1.4) * np.exp(-np.arange(len(d)) / R * 11))


def whoosh(at, d, v, way=1):
    n = int(d * R)
    u = np.arange(n) / n
    e = np.where(u < 0.6, (u / 0.6) ** 2.3, np.exp(-(u - 0.6) * 8.5))
    low, mid, air = (filt(rng.standard_normal(n), b, "bandpass") for b in ([110, 700], [500, 2600], [2400, 8200]))
    y = (norm(low) * 0.55 * (1 - 0.4 * u) + norm(mid) * 0.45 * np.sin(PI * u) + norm(air) * 0.14 * u) * e
    p = np.linspace(-0.7, 0.7, n) * way
    put(fx, at, np.stack([y * np.sqrt(0.5 * (1 - p)), y * np.sqrt(0.5 * (1 + p))], 1) * 1.4, v, 0, 0.16)


def riser(at, d, v):
    n = int(d * R)
    u = np.arange(n) / n
    y = norm(filt(rng.standard_normal(n), [500, 9000], "bandpass")) * u**2.6 * 0.5
    f = 180 * 2 ** (u * 2)
    y += osc(np.cumsum(f) / R) * u**2.2 * 0.22 + osc(np.cumsum(f * 1.5) / R) * u**2.6 * 0.12
    y[-int(0.02 * R) :] *= np.linspace(1, 0, int(0.02 * R))
    put(fx, at, y, v, 0, 0.25)


beat = lambda t: math.ceil(t / B - 1e-6)
at = lambda b: b * B
D, Bm, G, A, Em, Fs = (38, [54, 57, 62, 64]), (35, [54, 57, 62, 66]), (31, [55, 59, 62, 66]), (33, [57, 59, 64, 69]), (28, [55, 59, 64, 66]), (30, [54, 57, 61, 64])
THEME = [(0, 66), (1, 69), (1.5, 74), (3, 73), (4, 71), (5, 69), (5.5, 66), (7, 64)]


def theme(t, k, v, up=0, last=False, echo=0.0):
    for b, n in THEME:
        note(t + b * B, k, n + up, 1.9, v * (1 if b in (0, 4) else 0.86), -0.1 + b * 0.03, 0.42)
        if echo:
            note(t + (b + 0.75) * B, k, n + up, 1.4, v * echo, 0.5, 0.5)
    if last:
        note(t + 8 * B, k, 62 + up, 4, v, 0, 0.5)


def write_sound():
    nib = json.loads((here.parent / "nib.json").read_text())["nib"]
    line = json.loads((here.parent.parent / "public" / "ink" / "line.json").read_text())["words"]
    pairs = [(0, 0), (1, 1), (2, 2), (3, 3), (4, 4), (5, 5), (6, 6), (7, 7), (8, 8), (9, 9), (10, 13), (14, 14), (15, 15), (16, 18), (19, 19), (20, 20), (21, 21), (22, 22)]
    q, x, y = (np.array([r[i] for r in nib]) for i in range(3))
    for k, (a, b) in enumerate(pairs):
        t0 = cue("line", a)
        t1 = L["line"]["words"][b][2] or L["line"]["end"]
        n = int((t1 - t0) * R)
        p = np.linspace(line[k]["t"][0], line[k]["t"][1], n)
        px, py = np.interp(p, q, x), np.interp(p, q, y)
        v = np.abs(np.gradient(px)) + np.abs(np.gradient(py)) * 1.3
        v = sosfiltfilt(butter(2, 26, "lowpass", fs=R, output="sos"), v)
        v = np.clip(v / np.percentile(v, 92), 0, 1.3)
        g = filt(rng.standard_normal(n), [1900, 7200], "bandpass") * 0.8 + filt(rng.standard_normal(n), [300, 900], "bandpass") * 0.35
        put(fx, t0, g * v * edges(n, 0.01, 0.03) * 0.4, 0.17, -0.5 + (px.mean() / 4124), 0.1)
    put(fx, L["line"]["end"] + 0.02, drum("tok"), 0.4, -0.3, 0.3)


write_sound()

b0 = 0
chord(0.0, "soft", [50, 57, 62, 66], 5, 0.26, 0.5, 0.05)
note(2.5, "soft", 69, 4, 0.2, 0.2, 0.5)
note(3.75, "soft", 74, 4, 0.2, 0.3, 0.5)
theme(at(beat(cue("line"))), "soft", 0.31)
theme(at(beat(cue("line")) + 8), "soft", 0.31)
for i, (r, ch) in enumerate([D, Bm, G, A]):
    t = at(beat(cue("line")) + i * 4)
    chord(t, "pad", ch, 4 * B, 0.07, 0.4)
    note(t, "vc", r + 12, 3.8 * B, 0.12, -0.3, 0.4)
    for j, u in enumerate([0, 1, 1.5, 2.5, 3]):
        note(t + u * B, "hp", ch[j % 4] + 12, 1.2, 0.1, 0.4 - j * 0.15, 0.45)

s0, s1 = beat(cue("stars") - 0.7), beat(cue("gap") - 0.6)
for i, b in enumerate(range(s0, s1, 4)):
    r, ch = [D, G, Bm, A][i % 4]
    t = at(b)
    warm = t > cue("app") - 1
    for j, u in enumerate([0, 0.75, 1.5, 2, 2.75, 3.5]):
        note(t + u * B, "mar", ch[[0, 2, 1, 3, 2, 1][j]] + 12, 0.5, 0.26 if j % 3 == 0 else 0.18, -0.35 + 0.14 * j, 0.2)
    for u in (0, 1.5, 2.5):
        note(t + u * B, "cs", r + 12, 0.3, 0.18, -0.25, 0.25)
        note(t + (u + 0.5) * B, "vs", ch[2] + 12, 0.3, 0.1, 0.3, 0.3)
    note(t, "sub", r, 1.4 * B, 0.3, 0, 0.02)
    note(t + 2.5 * B, "sub", r, 1.2 * B, 0.22, 0, 0.02)
    for u in range(4):
        hit(t + u * B, "tick", 0.07, 0.3)
        hit(t + (u + 0.5) * B, "shake", 0.055, -0.3)
    if i > 1 or warm:
        hit(t, "kick", 0.36)
        hit(t + 2.5 * B, "kick", 0.26)
        hit(t + 2 * B, "snap", 0.13, 0.1)
    if warm:
        chord(t, "pad", ch, 4 * B, 0.09, 0.4)
        note(t, "vln", ch[2] + 12, 3.9 * B, 0.11, 0.35, 0.4)
theme(at(s0 + 4), "hp", 0.24, 0, False, 0.3)
theme(at(s0 + 20), "hp", 0.22, 12, False, 0.3)
t = cue("app", 18)
chord(t, "pno", [50, 57, 62, 66, 69, 74], 4, 0.24, 0.5, 0.03)
hit(t, "big", 0.34)
for j, n in enumerate([62, 66, 69, 74, 78, 81]):
    note(t + j * 0.07, "hp", n + 12, 2, 0.15, -0.4 + j * 0.16, 0.5)

g0, g1 = cue("gap") - 0.3, cue("gap", 11)
for i in range(int((g1 - g0) / (B / 2))):
    hit(g0 + i * B / 2, "tick", 0.1 if i % 2 else 0.15, -0.6 + 1.2 * i / 22)
note(g0, "vc", 35, 4.6, 0.2, -0.2, 0.45)
note(g0 + 2.5, "vc", 42, 3, 0.13, 0.2, 0.45)
for j, n in enumerate([66, 64, 62, 59, 57]):
    note(g0 + 0.3 + j * B * 1.5, "soft", n, 2.5, 0.23, -0.1, 0.5)
note(g1 + 0.35, "soft", 54, 4, 0.26, 0, 0.6)
note(g1 + 1.6, "soft", 52, 4, 0.18, 0, 0.6)

a0, a1 = beat(cue("again") - 0.05), beat(cue("stuck"))
for i, b in enumerate(range(a0, a1 - 1, 4)):
    r, ch = [Bm, G, D, A][i % 4]
    t = at(b)
    note(t, "vc", r + 12, 4 * B, 0.17, -0.3, 0.35)
    chord(t, "pad", ch, 4 * B, 0.06 + 0.02 * i, 0.4)
    for u in np.arange(0, 4, 0.5):
        note(t + u * B, "cs", r + 12 + (7 if u in (1.5, 3.5) else 0), 0.26, 0.13 + 0.03 * i, -0.2, 0.2)
        hit(t + u * B, "hat", 0.05 + 0.012 * i, 0.3)
    for u in range(4):
        if i > 0:
            hit(t + u * B, "kick", 0.24 + 0.06 * i)
for k, w in ((5, 0.3), (11, 0.34), (18, 0.4)):
    chord(cue("again", k), "pno", [47, 54, 59, 62] if k == 5 else [43, 55, 59, 62] if k == 11 else [38, 54, 57, 62, 66], 2, w * 0.7, 0.4)
riser(cue("again", 16) - 0.2, cue("stuck") - cue("again", 16) + 0.15, 0.2)
t = cue("stuck", 2)
hit(t, "big", 0.62)
hit(t, "kick", 0.7)
chord(t, "pno", [38, 50, 57, 62, 66, 69], 4, 0.3, 0.5, 0.004)
note(t, "sub", 38, 1.6, 0.5, 0, 0)
theme(at(beat(t + 0.2)), "pno", 0.2, 0, False, 0.35)

n0, n1 = beat(cue("tools") - 0.7), beat(cue("wrong") - 1.25)
stop_a, stop_b = cue("please", 8) - 0.05, cue("hour") - 0.9
quiet = lambda t: stop_a < t < stop_b
for i, b in enumerate(range(n0, n1, 4)):
    r, ch = [Bm, G, D, A, Bm, Em, G, A][i % 8]
    t0 = at(b)
    full = i >= 2
    for u in np.arange(0, 4, 0.25):
        t = t0 + u * B
        if t > at(n1) - 0.05 or quiet(t):
            continue
        if u in ((0, 1.75, 2.5) if i % 2 else (0, 2, 2.75)):
            hit(t, "kick", 0.62 if full else 0.4)
        if u in (1, 3) and full:
            hit(t, "snap", 0.27, 0.08)
        if u % 0.5 == 0.25:
            hit(t, "hat", 0.055, -0.35)
        elif u % 1 == 0.5:
            hit(t, "open", 0.075, 0.3)
        if u in (0, 0.75, 1.5, 2.5, 3.25):
            note(t, "sub", r + (12 if u in (1.5, 3.25) else 0), 0.42 * B * 1.6, 0.42, 0, 0.01)
        step = int(u * 4)
        n = ch[[0, 2, 1, 3, 2, 0, 3, 1, 2, 3, 0, 2, 1, 3, 2, 1][step]] + (12 if step in (3, 6, 10, 13) else 0)
        note(t, "pluck", n, 0.3, (0.125 if step % 2 == 0 else 0.075) * (1 if full else 0.8), math.sin(step * 0.8) * 0.55, 0.28)
    if not quiet(t0):
        chord(t0, "pad", ch, min(4 * B, max(0.3, (stop_a - t0) if t0 < stop_a < t0 + 4 * B else 9)), 0.1, 0.35)
        if i % 4 >= 2:
            note(t0, "vln", ch[3] + 12, 3.9 * B, 0.1, 0.4, 0.4)
for k in (cue("prompts") - 0.2, cue("job") - 0.4, cue("personas") - 0.4):
    theme(at(beat(k)), "bell", 0.12, 12, False, 0.4)
for j in range(7):
    hit(cue("please", 10) - 0.08 + j * 0.075, "wood", 0.3, -0.3 + j * 0.1, 0.2, fx)
note(cue("please", 10) + 0.62, "pno", 38, 2, 0.24, 0, 0.5)

w = cue("wrong")
hit(cue("wrong", 4), "big", 0.4)
chord(cue("wrong", 4), "pno", [35, 41, 47], 2.4, 0.26, 0.5, 0.004)
chord(cue("wrong", 7), "pno", [34, 40, 46], 2.0, 0.2, 0.5, 0.004)
for i in range(int((cue("wrong", 19) - cue("wrong", 8)) / (B / 2))):
    t = cue("wrong", 8) + i * B / 2
    note(t, "vs", [59, 62, 58, 61][i % 4], 0.2, 0.13, 0.25, 0.25)
    if i % 2 == 0:
        note(t, "cs", [35, 34][i // 4 % 2] + 12, 0.24, 0.17, -0.25, 0.2)
note(cue("wrong", 25) + 0.1, "mar", 50, 0.6, 0.3, 0, 0.35)
note(cue("wrong", 25) + 0.42, "mar", 45, 0.8, 0.26, 0, 0.35)

p0, peak = beat(cue("best") - 0.3), cue("now", 2) + 1.95
for i, b in enumerate(range(p0, beat(peak) - 1, 2)):
    r, ch = [D, D, G, G, A, A, A, A][min(i, 7)]
    t = at(b)
    for u in np.arange(0, 2, 0.25):
        if t + u * B < peak - 0.1:
            note(t + u * B, "cs", r + 12 + (12 if u % 1 == 0.75 else 0), 0.2, 0.09 + 0.012 * i, -0.2, 0.2)
            hit(t + u * B, "hat", 0.03 + 0.007 * i, 0.3)
    hit(t, "kick", 0.28 + 0.04 * i)
    chord(t, "pad", ch, 2 * B, 0.05 + 0.008 * i, 0.4)
riser(cue("now", 2) - 0.1, 2.0, 0.3)
for j in range(22):
    u = j / 21
    note(cue("now", 2) + 1.92 * u, "mar", [62, 64, 66, 69, 71, 74][j % 6] + 12 * (j // 6 // 2 + (1 if j > 11 else 0)), 0.2, 0.1 + 0.14 * u, -0.5 + u, 0.25)
hit(peak, "big", 0.7)
hit(peak, "kick", 0.8)
chord(peak, "pno", [38, 50, 57, 62, 66, 69, 74], 5, 0.33, 0.5, 0.003)
note(peak, "sub", 38, 2.4, 0.55, 0, 0)
note(peak, "vln", 78, 2.6, 0.18, 0.3, 0.5)
note(peak, "vc", 50, 2.6, 0.2, -0.3, 0.5)
for i, (r, ch) in enumerate([G, A]):
    t = at(beat(cue("days") - 0.4) + i * 4)
    if t < cue("made") - 0.6:
        chord(t, "soft", ch, 3, 0.22, 0.5, 0.05)
        note(t, "vc", r + 12, 3.6 * B, 0.15, -0.3, 0.4)
        note(t, "vln", ch[2] + 12, 3.6 * B, 0.1, 0.3, 0.4)
riser(cue("made") - 1.7, 1.38, 0.2)

m0 = cue("made") - 0.32
cuts, c = [], m0
for n in (1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 1, 1, 3):
    cuts.append(c)
    c += n * B
for i in range(int(round((c - m0) / B))):
    t = m0 + i * B
    r, ch = [D, Bm, G, A][i // 4 % 4]
    hit(t, "kick", 0.66)
    if i % 2:
        hit(t, "snap", 0.3)
    for u in (0, 0.25, 0.5, 0.75):
        hit(t + u * B, "hat" if u != 0.5 else "open", 0.07, -0.3)
        note(t + u * B, "pluck", ch[int(u * 4)] + 12 + (12 if (i + int(u * 4)) % 3 == 0 else 0), 0.25, 0.12, 0.5 - u, 0.25)
        note(t + u * B, "sub", r + (12 if u == 0.75 else 0), 0.2 * B * 1.3, 0.4, 0, 0)
    note(t, "vs", ch[3] + 12, 0.3, 0.17, 0.3, 0.3)
    note(t + 0.5 * B, "vs", ch[2] + 12, 0.3, 0.12, 0.3, 0.3)
    if i % 4 == 0:
        chord(t, "pad", ch, 4 * B, 0.11, 0.35)
        note(t, "vln", ch[2] + 12, 3.9 * B, 0.15, 0.35, 0.4)
        note(t, "vc", r + 12, 3.9 * B, 0.18, -0.35, 0.3)
theme(m0, "pno", 0.24, 12, False, 0.3)
theme(m0 + 8 * B, "pno", 0.24, 12, False, 0.3)
for k in cuts:
    hit(k, "tom", 0.2, 0, None, fx)

z = cue("still") - 1.2
hit(z, "big", 0.3)
chord(z, "pno", [43, 55, 59, 62, 66], 4, 0.2, 0.55, 0.03)
land = end("wish") + 0.5
start = land - 8 * B
theme(start, "soft", 0.36)
for i, (r, ch) in enumerate([G, A]):
    note(start + i * 4 * B, "vc", r + 12, 4 * B, 0.15, -0.3, 0.45)
    chord(start + i * 4 * B, "pad", ch, 4 * B, 0.07, 0.45)
hit(land, "tok", 0.5, -0.4, 0.4, fx)
hit(land, "big", 0.26)
chord(land, "soft", [38, 50, 57, 62, 66, 69, 74], 6, 0.36, 0.6, 0.045)
note(land, "bell", 86, 3, 0.09, 0.2, 0.6)
note(land, "vc", 38, 5.5, 0.17, -0.2, 0.5)
note(land + 0.1, "vln", 74, 5.2, 0.1, 0.3, 0.5)

moves = [cue("stars") - 1.45, cue("neuron") - 1.25, cue("stage") - 1.2, cue("app") - 1.15, cue("gap") - 1.45, cue("again") - 1.4, cue("prompts") - 1.0, cue("please") - 1.45, cue("hour") - 1.2, cue("job") - 1.25, cue("factory") - 1.2, cue("personas") - 1.05, cue("best") - 1.35, cue("days") - 1.35]
for i, m in enumerate(moves):
    whoosh(m + 0.02, 1.15, 0.13, 1 if i % 2 else -1)
    hit(m + 1.15, "tok", 0.2, 0.0, 0.2, fx)
hit(cue("stars", 10) + 0.42, "tok", 0.26, -0.3, 0.2, fx)
for m in (cue("tools") - 1.45, cue("wrong") - 1.25):
    n = int(0.85 * R)
    u = np.arange(n) / n
    put(fx, m, norm(filt(rng.standard_normal(n), [700, 6000], "bandpass")) * np.sin(PI * u) ** 1.4 * (0.6 + 0.4 * np.sin(2 * PI * 23 * u) ** 2), 0.16, 0, 0.12)
    hit(m + 0.74, "big", 0.3, 0, 0.2, fx)

for w_, text, d in ((4, 47, 0.8), (6, 63, 0.9), (9, 2, 0.2), (11, 5, 0.35)):
    for j in range(min(text, 24) if text > 5 else text):
        hit(cue("tools", w_) + 0.2 + d * j / max(1, min(text, 24) if text > 5 else text), "key", rnd.uniform(0.1, 0.17), rnd.uniform(-0.3, 0.3), 0.05, fx)
for j in range(14):
    hit(cue("job", 1) + 0.1 + 0.6 * j / 14, "key", 0.12, -0.5, 0.05, fx)
for j in range(36):
    hit(cue("please", 2) + 1.5 * j / 36, "pen", rnd.uniform(0.05, 0.09), -0.6 + 1.2 * j / 36, 0.05, fx)
for j, h in enumerate(json.loads((here.parent.parent / "data" / "factory.json").read_text())):
    a = cue("factory", 4)
    d = cue("factory", 11) - a + 0.9
    x = h / 42.1
    u = (x / 4) ** (1 / 3) if x < 0.5 else 1 - ((1 - x) * 2) ** (1 / 3) / 2
    hit(a + d * u, "tok", 0.24, -0.6 + 1.2 * x, 0.25, fx)
hit(cue("personas", 9), "wood", 0.35, 0.4, 0.4, fx)
n = int(0.7 * R)
u = np.arange(n) / n
put(fx, cue("wrong", 20), norm(filt(rng.standard_normal(n), [1500, 6500], "bandpass")) * np.sin(PI * u) ** 0.6, 0.12, 0, 0.1)
for k in range(18):
    n = int(0.12 * R)
    u = np.arange(n) / n
    put(fx, cue("still") + 0.15 + k * 0.105, norm(filt(rng.standard_normal(n), [900, 4200], "bandpass")) * np.sin(PI * u), 0.05, -0.5 + k / 18, 0.08)


def room(x, d=2.6):
    s = sec(d)
    ir = np.stack([filt(rng.standard_normal(len(s)), [220, 7800], "bandpass") * np.exp(-s * 2.5) * np.minimum(s / 0.018, 1) for _ in range(2)], 1)
    ir /= np.sqrt(np.sum(ir**2, axis=0))
    return np.stack([fftconvolve(x[:, c], ir[:, c])[:N] for c in (0, 1)], 1)


def voice():
    out = np.zeros(N)
    for k, l in L.items():
        x, r = sf.read(here / "takes" / f"{k}.wav")
        x = filt(resample_poly(x, R, r), 78, "highpass", 3)
        x = x + 0.12 * filt(x, 5200, "highpass", 1) - 0.12 * filt(filt(x, 240, "highpass"), 460)
        e = np.sqrt(np.maximum(sosfiltfilt(butter(2, 14, "lowpass", fs=R, output="sos"), x * x), 1e-9))
        x = x * 10 ** (-np.maximum(20 * np.log10(e) + 25, 0) * 0.55 / 20)
        x *= 0.11 / np.sqrt(np.mean(x[np.abs(x) > 0.01] ** 2))
        x[: int(0.006 * R)] *= np.linspace(0, 1, int(0.006 * R))
        x[-int(0.03 * R) :] *= np.linspace(1, 0, int(0.03 * R))
        i = int(l["start"] * R)
        out[i : i + len(x)] += x[: N - i]
    return out


v = voice()
s = sec(0.5)
ir = filt(rng.standard_normal(len(s)), [320, 6800], "bandpass") * np.exp(-s * 15)
ir[: int(0.011 * R)] = 0
v = np.tanh((v + fftconvolve(v, ir / np.linalg.norm(ir))[:N] * 0.045) * 1.25) / 1.25
env = np.sqrt(np.maximum(sosfiltfilt(butter(1, 2.2, "lowpass", fs=R, output="sos"), v * v), 0))
duck = 1 - 0.5 * np.clip(env / 0.07, 0, 1)
music = (mus * pump[:, None] + room(send) * 0.3) * duck[:, None] + fx * (0.6 + 0.4 * duck[:, None])
music = filt(music, 28, "highpass")
mix = music * 0.9 + v[:, None] * 1.75
mix[-int(0.8 * R) :] *= np.linspace(1, 0, int(0.8 * R))[:, None] ** 1.5
mix = np.tanh(mix * 1.02) / 1.02
sf.write(here / "premaster.wav", mix / max(1, np.max(np.abs(mix)) / 0.97), R, subtype="PCM_24")
sf.write(here / "bed.wav", np.clip(music * 0.9, -1, 1), R, subtype="PCM_24")
print("peak", round(float(np.max(np.abs(mix))), 3))
