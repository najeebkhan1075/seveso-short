# Original light march for the Seveso Disaster short (respectful: dead stop through the loss), composed and synthesized here (Bb major, 120 bpm:
# one quarter note = one footfall). Same theme/instruments as the Vasa march (shared band sound), retimed to the
# Beer Flood picture: hook tutti | setting march | snare roll into a DEAD STOP on the burst |
# (silence through the burst, the wave and the deadpan) | warm return | music-box balloon analogy |
# soft march for the consequence | lazy swung callback ending on the Dominion Theatre.
import numpy as np
from dsp import SR, ns, rng, pan, place, fades, dbg, make_ir, convolve_st, integrated, lp, hp
import instruments as I
import timeline as T

N = ns(T.DUR)
Q = 0.5  # quarter note (s)

# theme A: (bar, beat, length in quarters, midi)  - whistle / fife register
THEME = [
    (1, 0, 1, 82), (1, 1, .75, 82), (1, 1.75, .25, 84), (1, 2, 1, 86), (1, 3, 1, 82),
    (2, 0, 1, 77), (2, 1, .5, 79), (2, 1.5, .5, 81), (2, 2, 1, 82), (2, 3.5, .5, 77),
    (3, 0, .75, 79), (3, .75, .25, 81), (3, 1, .5, 82), (3, 1.5, .5, 79), (3, 2, 1, 87), (3, 3, .5, 86), (3, 3.5, .5, 84),
    (4, 0, 2, 84), (4, 3.5, .5, 77),
    (5, 0, 1, 82), (5, 1, .75, 82), (5, 1.75, .25, 84), (5, 2, 1, 86), (5, 3, 1, 89),
    (6, 0, .5, 87), (6, .5, .5, 86), (6, 1, .5, 84), (6, 1.5, .5, 82), (6, 2, 1, 81), (6, 3, .5, 82), (6, 3.5, .5, 84),
    (7, 0, .75, 86), (7, .75, .25, 84), (7, 1, .5, 82), (7, 1.5, .5, 81), (7, 2, 1, 79), (7, 3, 1, 84),
    (8, 0, 1, 82), (8, 1, .5, 77), (8, 1.5, .5, 74), (8, 2, 1, 70),
]
PICKUP3 = [(0, 2.5, .5, 74), (0, 3, .5, 75), (0, 3.5, .5, 77)]
CHB = {1: ["Bb"] * 4, 2: ["F", "F", "Bb", "Bb"], 3: ["Cm", "Cm", "Eb", "Eb"], 4: ["F7"] * 4, 5: ["Bb"] * 4,
       6: ["Eb", "Eb", "F", "F"], 7: ["Gm", "Gm", "Cm", "F7"], 8: ["Bb"] * 4}
CH = {
    "Bb": dict(oom=(34, 41), pah=[53, 58, 62], hi=[58, 62, 65]),
    "F": dict(oom=(41, 36), pah=[53, 57, 60], hi=[57, 60, 65]),
    "F7": dict(oom=(41, 36), pah=[51, 57, 60], hi=[57, 60, 63]),
    "Cm": dict(oom=(36, 43), pah=[55, 60, 63], hi=[60, 63, 67]),
    "Eb": dict(oom=(39, 46), pah=[55, 58, 63], hi=[58, 63, 67]),
    "Gm": dict(oom=(43, 38), pah=[55, 58, 62], hi=[58, 62, 67]),
    "F#o7": dict(oom=(42, 42), pah=[54, 57, 60, 63], hi=[57, 60, 63]),
    "G#o7": dict(oom=(44, 44), pah=[56, 59, 62, 65], hi=[59, 62, 65]),
}
F = I.m2f



def swingb(b):
    fl = np.floor(b)
    fr_ = b - fl
    return fl + (2 / 3 if fr_ in (0.5, 0.75) else (1 / 3 if fr_ == 0.25 else fr_))


def theme(t_bar1, bars=range(1, 9), transpose=0, pickup=False, swing=False, late=0.0):
    ev = []
    for (b, beat, d, m) in THEME + (PICKUP3 if pickup else []):
        if b == 0 and not pickup:
            continue
        if b != 0 and b not in bars:
            continue
        bb = swingb(beat) if swing else beat
        ev.append((t_bar1 + (b - 1) * 4 * Q + bb * Q + late, d * Q, m + transpose))
    return sorted(ev)


class Band:
    def __init__(self):
        self.tr = {}
        self.send = {}
        self.cues = []

    def track(self, name, send):
        if name not in self.tr:
            self.tr[name] = np.zeros((2, N))
            self.send[name] = send
        return self.tr[name]

    def add(self, name, x, t, p=0.0, g=1.0, send=0.15):
        buf = self.track(name, send)
        place(buf, pan(x, p) if np.ndim(x) == 1 else x, t, g)


R = rng(1812)


def _r():
    return rng(int(R.integers(1 << 30)))


def oompah(b, t_bar, chords, vel=0.6, every=True, pah_vel=0.4, bounce=False, pah=True):
    """tuba on the beats (root/fifth alternating) + after-beat horns on the &s; bounce = octave eighths"""
    for beat in range(4):
        c = CH[chords[beat]]
        t = t_bar + beat * Q
        if bounce:
            lo = c["oom"][0] if c["oom"][0] >= 36 else c["oom"][0] + 12
            b.add("tuba", I.brass(F(lo), 0.2, vel, _r(), "tuba", scoop=-30), t, -0.1)
            b.add("tuba", I.brass(F(lo + 12), 0.16, vel * 0.85, _r(), "tuba", scoop=-45), t + Q / 2, -0.1)
        elif every or beat in (0, 2):
            m = c["oom"][beat % 2] if every else c["oom"][0 if beat == 0 else 1]
            b.add("tuba", I.brass(F(m), 0.3, vel * (1.0 if beat in (0, 2) else 0.88), _r(), "tuba"), t, -0.1)
        if pah:
            if every:
                for k, m in enumerate(c["pah"]):
                    b.add("pah", I.brass(F(m), 0.15, pah_vel, _r(), "horn", scoop=-12), t + Q / 2 + 0.004 * k, 0.32 - 0.12 * k)
            elif beat in (1, 3):
                for k, m in enumerate(c["pah"]):
                    b.add("pah", I.brass(F(m), 0.17, pah_vel, _r(), "horn", scoop=-12), t + 0.004 * k, 0.32 - 0.12 * k)


SN = {
    "light": [1, 0, 0, 0, 2, 0, 0, 0, 1, 0, 0, 0, 2, 0, 1, 1],
    "march": [3, 0, 1, 1, 2, 0, 1, 0, 3, 0, 1, 1, 2, 0, 1, 0],
    "drive": [2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 1],
}


def snare_bar(b, t_bar, pat, vel, steps=range(16), cres=0.0):
    for s in steps:
        v = SN[pat][s]
        if not v:
            continue
        t = t_bar + s * Q / 4
        vv = vel * (1 + cres * s / 16) * {1: 0.5, 2: 0.9, 3: 0.95}[v] * R.uniform(0.93, 1.05)
        if v == 3:
            b.add("snare", I.snare(vv * 0.4, _r()), t - 0.026, 0.05)
        b.add("snare", I.snare(vv, _r()), t + R.normal(0, 0.002), 0.05)


def roll(b, t0, t1, v0, v1, accent=None, at=None):
    for t, v in I.snare_roll(t0, t1, v0, v1, _r()):
        b.add("snare", I.snare(v, _r(), dur=0.14, buzz=True), t, 0.05)
    if accent:
        at = t1 if at is None else at
        b.add("snare", I.snare(accent * 0.4, _r()), at - 0.026, 0.05)
        b.add("snare", I.snare(accent, _r()), at, 0.05)


def melody(b, name, notes, vel, transpose=0, fn="glock", p=0.0, gate=0.9):
    for (t, d, m) in notes:
        m = m + transpose
        if fn == "glock":
            x = I.glock(F(m), vel * R.uniform(0.92, 1.05), _r())
        elif fn == "fife":
            x = I.fife(F(m), d * gate, vel * R.uniform(0.94, 1.04), _r())
        elif fn == "vibes":
            x = I.vibes(F(m), vel * R.uniform(0.92, 1.05), _r(), dur=max(1.2, d + 0.8), damp=d + 0.35)
        elif fn == "musicbox":
            x = I.musicbox(F(m), vel * R.uniform(0.92, 1.05), _r())
        b.add(name, x, t, p)


def chorus(b, name, notes, voices, seed, joins=None, falters=None, spread=0.75, vel=1.0, solo_gain=1.0):
    """several soldiers whistling the same tune: own detune, timing, vibrato, breath and place in the column"""
    rr = rng(seed)
    for v in range(voices):
        rv = rng(seed * 101 + v)
        nv = [(t, d, m, vel * rv.uniform(0.85, 1.0)) for (t, d, m) in notes if joins is None or t >= joins[v] - 1e-6]
        if not nv:
            continue
        fal = (falters[v], -rv.uniform(1.2, 3.2)) if falters else None
        t0, y = I.whistle(nv, rv, detune=rv.uniform(-11, 11) if v else 0.0, jit=0.010, lag=rv.uniform(0, 0.022) if v else 0.0,
                          vib_rate=rv.uniform(5.0, 6.6), vib_depth=rv.uniform(10, 22), breath=rv.uniform(0.04, 0.07), falter=fal)
        g = (solo_gain if v == 0 else rv.uniform(0.45, 0.8))
        p = 0.0 if v == 0 else spread * rr.uniform(-1, 1)
        if v:  # the rest of the column is further away: a little duller
            y = lp(y, rv.uniform(5000, 9000), 1)
        b.add(name, y, t0, p, g)



SECTIONS = [
    ("hook", 0.0, T.HOOK_END), ("setting", T.HOOK_END, T.SETTING_END),
    ("action", T.SETTING_END, T.QUAKE), ("dropout", T.QUAKE, T.RETURN),
    ("return", T.RETURN, T.BOWL_ANALOGY), ("bowl", T.BOWL_ANALOGY, T.AFTER),
    ("consequence", T.AFTER, T.LAKE), ("callback", T.LAKE, T.DUR),
]


def build():
    b = Band()
    for name, send in [("whistle", 0.0), ("fife", 0.16), ("glock", 0.22), ("tuba", 0.10), ("pah", 0.18), ("snare", 0.13),
                       ("cymbal", 0.16), ("stab", 0.16), ("timpani", 0.18), ("pad", 0.25), ("vibes", 0.26), ("musicbox", 0.26),
                       ("pluck", 0.18), ("brush", 0.12), ("triangle", 0.25)]:
        b.track(name, send)

    # HOOK 0-4.58: tutti theme A1-A2 under the white cloud
    h = theme(0.0, bars=[1, 2])
    chorus(b, "whistle", h, 7, 11)
    melody(b, "glock", h, 0.5, 12, "glock", -0.35)
    for bar in (1, 2):
        tb = (bar - 1) * 2.0
        oompah(b, tb, CHB[bar], 0.68, True, 0.42)
        snare_bar(b, tb, "march", 0.62, steps=range(16) if bar == 1 else range(8))
    roll(b, 3.4, 4.35, 0.25, 0.62)
    b.add("cymbal", I.cymbal(0.45, _r()), 0.0, 0.0)
    b.cues.append((0.0, "hook: theme A1-A2 tutti, 7 whistlers, tuba/after-beats/snare under the white cloud"))

    # SETTING 4.20-14.28: quiet Seveso, then ICMESA plant
    for s0, bars, full in [(4.3, [1, 2], False), (8.3, [3, 4], True)]:
        notes = theme(s0, bars=bars)
        melody(b, "glock", notes, 0.42 if full else 0.36, 12, "glock", -0.35)
        melody(b, "fife", notes, 0.52 if full else 0.42, 0, "fife", 0.25)
        if full:
            b.add("cymbal", I.cymbal(0.42, _r()), s0, 0.0)
        for j, bar in enumerate(bars):
            tb = s0 + j * 2
            oompah(b, tb, CHB[bar], 0.6 if full else 0.5, full, 0.4 if full else 0.34)
            snare_bar(b, tb, "march" if full else "light", 0.54 if full else 0.36,
                      steps=range(16) if not (full and j == 1) else range(12))
    b.cues.append((4.3, "setting: light march for quiet Seveso, full band at the plant"))

    # ACTION 14.28-24.39: reactor stopped, heat, runaway pressure
    for li, lt in enumerate([14.4, 19.4]):
        lm = theme(lt, bars=range(1, 5))
        lm = [n for n in lm if n[0] < lt + 4.6]
        melody(b, "glock", lm, 0.42, 12, "glock", -0.35)
        melody(b, "fife", lm, 0.48 if li % 2 else 0.38, 0, "fife", 0.25)
        for bar in (1, 2, 3, 4):
            tb = lt + (bar - 1) * 2
            if tb > lt + 3.2:
                break
            oompah(b, tb, CHB[bar], 0.56 if li % 2 else 0.46, li % 2 == 1, 0.38)
            snare_bar(b, tb, "march" if li % 2 else "light", 0.5 if li % 2 else 0.36, steps=range(16))
        if li % 2:
            b.add("cymbal", I.cymbal(0.3, _r()), lt, 0.0)
    b.cues.append((14.4, "action marches: reactor heat and runaway pressure rising"))
    roll(b, 23.45, 24.32, 0.4, 0.95)
    stop = np.ones(N)
    a = ns(24.39)
    stop[a:a + ns(0.012)] = np.linspace(1, 0, ns(0.012))
    stop[a + ns(0.012):ns(39.136)] = 0
    for k in b.tr:
        if k != "whistle":
            b.tr[k] *= stop[None, :]
    # whistle tail also stops through cloud/clinic (respectful silence)
    b.tr["whistle"] *= stop[None, :]
    b.cues.append((24.39, "DEAD STOP on disc burst - music silent through cloud, leaves and clinic, respectful"))

    # RETURN 39.14-49.51: scientists, zones, evacuation, warm pad
    for (ta, tb_, ms) in [(39.25, 42.6, [46, 58, 62, 65]), (42.6, 46.3, [41, 57, 60, 63]), (46.3, 49.45, [46, 58, 62, 65])]:
        b.add("pad", I.pad([F(m) for m in ms], tb_ - ta, 0.55, _r(), att=0.3, rel=0.6), ta, 0.0)
        b.add("tuba", I.brass(F(ms[0] - 12), tb_ - ta - 0.05, 0.32, _r(), "soft", scoop=-8), ta + 0.05, -0.1)
    for tb_, m in zip([39.7, 41.3, 44.8, 47.2], [86, 82, 87, 82]):
        b.add("vibes", I.vibes(F(m), 0.5, _r(), dur=1.4, damp=0.7, trem_depth=0.12), tb_, -0.25)
    b.cues.append((39.25, "warm return: pad + vibes as scientists identify the dioxin"))

    # ANALOGY 49.51-55.20: music-box theme over the picnic blanket
    bk = theme(49.65, bars=[1, 2, 3])
    bk = [n for n in bk if n[0] < 54.9]
    melody(b, "musicbox", bk, 0.55, 12, "musicbox", 0.2)
    melody(b, "glock", bk, 0.3, 12, "glock", -0.35)
    for bar in (1, 2):
        tb = 49.65 + (bar - 1) * 2
        oompah(b, tb, CHB[bar], 0.5, False, 0.32)
        snare_bar(b, tb, "light", 0.32, steps=range(8))
    b.cues.append((49.65, "analogy: music-box theme over the picnic blanket"))

    # CONSEQUENCE 55.20-64.28: cleanup and oak park, then Seveso Directive
    for li, lt in enumerate([55.35, 60.25]):
        m2 = theme(lt, bars=[1, 2, 3])
        m2 = [n for n in m2 if n[0] < lt + 4.1]
        chorus(b, "whistle", m2, 6, 54 + li, spread=0.7, vel=0.8, solo_gain=0.8)
        melody(b, "glock", m2, 0.32, 12, "glock", -0.35)
        b.add("cymbal", I.cymbal(0.24, _r()), lt, 0.0)
        for bar in (1, 2):
            tb = lt + (bar - 1) * 2
            oompah(b, tb, CHB[bar], 0.48, False, 0.32)
            snare_bar(b, tb, "light", 0.32, steps=range(16) if bar == 1 else range(8))
    b.cues.append((55.35, "consequence: soft march + whistlers for cleanup, oak park and the Seveso Directive"))

    # CALLBACK 64.28-end: oak park, relaxed swung version, final chord
    tn = theme(64.4, bars=[1, 2], swing=True, late=0.025)
    tn = [n for n in tn if n[0] < 68.6] + [(68.92, 0.5, 70)]
    melody(b, "vibes", tn, 0.6, 0, "vibes", -0.25)
    walk = [46, 50, 53, 50, 41, 45, 46, 48]
    for k, m in enumerate(walk):
        t = 64.4 + k * Q
        if t > 68.6:
            break
        b.add("pluck", I.pluck(F(m), 0.85, _r(), dur=0.9), t, -0.05)
    for k in range(8):
        t = 64.4 + k * Q
        if t > 68.6:
            break
        b.add("brush", I.brush(0.55 if k % 2 else 0.35, _r(), dur=0.42, swish=True), t - 0.05, 0.1)
        b.add("brush", I.brush(0.35, _r()), t + Q * 2 / 3, 0.15)
    for mm in [58, 62, 65, 70]:
        b.add("vibes", I.vibes(F(mm), 0.32, _r(), dur=0.6, damp=None, trem_depth=0.3), 68.9, 0.2)
    b.add("triangle", I.triangle(0.25, _r(), dur=0.5), 68.9, 0.3)
    b.cues.append((64.4, "callback: oak park today, relaxed swung version, vibes, walking pizzicato bass, brushes"))
    b.cues.append((68.9, "final Bb chord on 'safety must come before silence', rings out to the end"))
    end = np.ones(N)
    a = ns(T.DUR - 0.25)
    end[a:] = np.linspace(1, 0, N - a) ** 1.5
    for k in b.tr:
        b.tr[k] *= end[None, :]
    return b

TARGET = {  # relative balance inside the band (LU, measured on each track's own active span)
    "whistle": 0.0, "fife": -3.0, "glock": -6.0, "tuba": -2.5, "pah": -7.5, "snare": -5.5, "cymbal": -11.0,
    "stab": -3.0, "timpani": -5.0, "pad": -3.5, "vibes": -2.0, "musicbox": -1.5, "pluck": -4.0, "brush": -13.0, "triangle": -15.0,
}


def render(b, ref=-20.0):
    hall = make_ir(1.5, 7, pre=0.018, hf=1.4)
    yard = make_ir(0.9, 8, pre=0.008, hf=1.8, early=[(0.11, 0.5, -0.4), (0.19, 0.35, 0.5)])
    dry = np.zeros((2, N))
    wet_hall = np.zeros((2, N))
    wet_yard = np.zeros((2, N))
    levels = {}
    for k, x in b.tr.items():
        if not np.any(x):
            continue
        L = integrated(x)
        g = dbg(ref + TARGET.get(k, -6) - L)
        levels[k] = (round(L, 1), round(ref + TARGET.get(k, -6), 1))
        x = x * g
        b.tr[k] = x
        dry += x
        if k == "whistle":
            wet_yard += 0.16 * x
        else:
            wet_hall += b.send[k] * x
    out = dry + 0.7 * convolve_st(wet_hall.mean(0), hall) + 0.8 * convolve_st(wet_yard.mean(0), yard)
    out = hp(out, 30, 2)
    return out, levels
