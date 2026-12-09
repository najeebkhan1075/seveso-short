# Seveso Disaster picture/sound timeline. DUR is measured voice.wav.
import json
import os
import wave

FPS = 30
_HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(_HERE)
VOICE = os.path.join(ROOT, "voice", "voice.wav")


def _voice_dur():
    with wave.open(VOICE, "rb") as w:
        return w.getnframes() / w.getframerate()


DUR = _voice_dur()                       # 69.558 s (measured)
TOTAL = int(round(DUR * FPS))
fr = lambda f: f / FPS

WORDS = json.load(open(os.path.join(ROOT, "voice", "words.json"), encoding="utf-8"))


def word_start(word, occurrence=0):
    hits = [w for w in WORDS if w["word"] == word]
    return float(hits[occurrence]["start"])


def word_end(word, occurrence=0):
    hits = [w for w in WORDS if w["word"] == word]
    return float(hits[occurrence]["end"])


# sentence starts (exact, from sentences.json)
SENT = {0: 0.0, 1: 4.201, 2: 9.347, 3: 14.277, 4: 15.805, 5: 18.872, 6: 22.965,
        7: 26.815, 8: 30.8, 9: 32.273, 10: 35.421, 11: 39.136, 12: 41.339,
        13: 44.702, 14: 46.338, 15: 49.513, 16: 55.199, 17: 60.129, 18: 64.276}

# Legacy names kept so music.py / sfx.py / mix.py need no structural changes.
HOOK_END = SENT[1]                       # setting: Seveso 1976
SETTING_END = SENT[3]                    # batch stopped early
HOOP = SENT[2]
SLIP = SENT[2]                           # ICMESA plant in Meda
BURST = 39.136                           # Luckily, scientists identified it
BURST_SENT = 41.339                      # Unluckily, settled across 18 km2
BLAST = SENT[11]                         # scientists / lab
WALL = 46.338                            # evacuation begins
GALLONS = SENT[5]                        # no cooling, runaway
WAVE = SENT[16]                          # cleanup / oak park
TEA = 35.421                             # children / clinic
WAKE = SENT[16]                          # workers removed soil
SNAP = 52.003                            # picnic blanket
DIED2 = SENT[17]
LUCKILY = SENT[11]
UNLUCKY = SENT[12]
VAT = SENT[15]                           # picnic-blanket analogy
HOOPS = SENT[15]
STRAIN = 52.003                          # blanket
BALLOON = 55.199                         # cleanup
POP = 56.55                              # contaminated soil
AFTER = SENT[17]                         # Seveso Directive
CENTURY = SENT[18]
THEATRE = SENT[18]                       # oaks today
STILL = SENT[18]
END = DUR

# music dropout: dead stop on the disc burst, silent through the
# cloud, withered leaves and clinic, returning at "Luckily". Respectful.
QUAKE = 24.39                            # safety disc bursts
DROPOUT_START = QUAKE
RETURN = SENT[11]                        # luckily, scientists...
CRASH = SNAP
BOWL_ANALOGY = SENT[15]
LAKE = SENT[18]

SECTIONS = [
    ("hook", 0.0, HOOK_END),
    ("setting", HOOK_END, SETTING_END),
    ("action", SETTING_END, QUAKE),
    ("dropout", QUAKE, RETURN),
    ("return", RETURN, BOWL_ANALOGY),
    ("bowl", BOWL_ANALOGY, AFTER),
    ("consequence", AFTER, LAKE),
    ("callback", LAKE, DUR),
]


def words(path):
    return json.load(open(path, encoding="utf-8"))
