"""Rebuild the soundtrack's sample bank (samples.js). Needs numpy and scipy.

Drums, percussion and keyed instruments are recordings from the Versilian
Community Sample Library (https://github.com/sgossner/VCSL), which is in the
public domain (CC0). The files listed in vcsl.txt are fetched into tools/vcsl
on the first run, then trimmed, tuned, looped and packed here. The two wide
pads and the weight under the kick are rendered. Mono 16-bit PCM, base64.
"""
import base64
import json
from pathlib import Path
import urllib.parse
import urllib.request
import warnings

import numpy as np
from scipy import signal
from scipy.io import wavfile

rng = np.random.default_rng(98)
DRUM, KEYS = 32000, 24000
TAU = 2 * np.pi
HERE = Path(__file__).resolve().parent
SOURCE = 'https://raw.githubusercontent.com/sgossner/VCSL/master/'

(HERE / 'vcsl').mkdir(exist_ok=True)
for line in (HERE / 'vcsl.txt').read_text().splitlines():
    dest = HERE / 'vcsl' / line.split('/')[-1]
    if not dest.exists():
        print('fetching', dest.name)
        dest.write_bytes(urllib.request.urlopen(SOURCE + urllib.parse.quote(line), timeout=60).read())


def clock(seconds, sr):
    return np.arange(int(seconds * sr)) / sr


def filt(x, sr, kind, freq, order=2):
    return signal.sosfilt(signal.butter(order, freq, kind, fs=sr, output='sos'), x)


def peak(x, level=0.9):
    return x * level / np.max(np.abs(x))


def faded(x, sr, seconds, fade):
    """The first `seconds` of x, with the last `fade` seconds tapered out."""
    x = x[: int(seconds * sr)].copy()
    n = min(int(fade * sr), len(x))
    x[-n:] *= np.linspace(1, 0, n) ** 2
    return x


# --- Recordings ------------------------------------------------------------

def load(name, sr):
    """A recording as mono floats at `sr`, starting just before its attack."""
    with warnings.catch_warnings():
        warnings.simplefilter('ignore')
        rate, x = wavfile.read(HERE / 'vcsl' / name)
    x = x.astype(float)
    if x.ndim > 1:
        x = x.mean(1)
    x = signal.resample_poly(x, sr, rate)
    start = np.argmax(np.abs(x) > 0.02 * np.max(np.abs(x)))
    return peak(x[max(0, start - int(sr * 0.002)):])


def hit(name, seconds, fade, high=None, drive=0, sr=DRUM):
    x = load(name, sr)
    if high:
        x = filt(x, sr, 'highpass', high)
    if drive:
        x = np.tanh(drive * peak(x, 1))
    return peak(faded(x, sr, seconds, fade))


def pitch(x, sr):
    """Fundamental of a steady tone, as a MIDI note number."""
    seg = x[int(sr * 0.1): int(sr * 0.7)]
    n = 1 << 18
    spectrum = np.abs(np.fft.rfft(seg * np.hanning(len(seg)), n))
    freq = np.fft.rfftfreq(n, 1 / sr)
    band = (freq > 80) & (freq < 4000)
    top = freq[band][np.argmax(spectrum[band])]
    # The loudest partial may be an overtone: prefer the lowest strong one.
    for k in [4, 3, 2, 1]:
        near = (freq > top / k * 0.97) & (freq < top / k * 1.03) & band
        if near.any() and spectrum[near].max() > 0.15 * spectrum[band].max():
            f0 = freq[near][np.argmax(spectrum[near])]
            return 69 + 12 * np.log2(f0 / 440)


def keyed(name, seconds, fade, sr=KEYS, high=None):
    x = load(name, sr)
    if high:
        x = filt(x, sr, 'highpass', high, 4)
    return dict(x=peak(faded(x, sr, seconds, fade)), sr=sr, base=round(pitch(x, sr), 2))


def looped(name, begin, seconds, blend, sr=KEYS):
    """Cut a whole number of cycles from a held note and crossfade the ends."""
    x = load(name, sr)
    base = pitch(x, sr)
    period = sr / (440 * 2 ** ((base - 69) / 12))
    length = int(round(round(seconds * sr / period) * period))
    a, n = int(begin * sr), int(blend * sr)
    seg = x[a: a + length + n]
    ramp = np.sin(np.linspace(0, np.pi / 2, n))
    body = seg[:length].copy()
    body[:n] = body[:n] * ramp + seg[length:] * np.cos(np.linspace(0, np.pi / 2, n))
    return dict(x=peak(body), sr=sr, base=round(base, 2), loop=True)


def kick():
    """A cajon's thump and slap, with a swept sine underneath for weight."""
    wood = load('Cajon_hit1_fff_rr1.wav', DRUM)[: int(0.34 * DRUM)]
    t = clock(0.34, DRUM)[: len(wood)]
    weight = np.sin(TAU * np.cumsum(46 + 95 * np.exp(-t / 0.022)) / DRUM) * np.exp(-t / 0.11)
    x = np.tanh(1.6 * (0.8 * wood + 0.9 * weight))
    return peak(faded(x, DRUM, 0.34, 0.06))


# --- Rendered pads ---------------------------------------------------------
# Every partial sits on a multiple of 1/length, so the loop point is silent.

def ensemble(length, f0, cents, level, top, sr=KEYS):
    t = clock(length, sr)
    x = np.zeros(len(t))
    for c in cents:
        f = round(f0 * 2 ** (c / 1200) * length) / length
        h = np.arange(1, int(top / f) + 1)
        partials = np.sin(TAU * np.outer(h * f, t) + rng.uniform(0, TAU, (len(h), 1)))
        drift = 1 + 0.25 * np.sin(TAU * rng.integers(1, 4) / length * t + rng.uniform(0, TAU))
        x += (level(h, h * f)[:, None] * partials).sum(0) * drift
    return x


def breath(length, lo, hi, sr=KEYS):
    """Band-limited noise that repeats exactly once per loop."""
    n = int(length * sr)
    spectrum = np.fft.rfft(rng.standard_normal(n))
    f = np.fft.rfftfreq(n, 1 / sr)
    spectrum *= np.exp(-(((f - (lo + hi) / 2) / ((hi - lo) / 2)) ** 2))
    return peak(np.fft.irfft(spectrum, n), 1)


def bump(f, centre, width):
    return np.exp(-(((f - centre) / width) ** 2))


C4 = 261.6256


def warm():
    x = ensemble(3, C4, [-17, -11, -5, 0, 4, 10, 16], lambda h, f: 1 / h / (1 + (f / 1800) ** 2), 5000)
    return peak(x + 0.5 * ensemble(3, C4 / 2, [-4, 5], lambda h, f: 1 / h ** 2, 700))


def air():
    vowel = lambda h, f: (1 + 2 * bump(f, 700, 200) + 1.5 * bump(f, 1150, 250) + 0.8 * bump(f, 2700, 400)) / h ** 1.4
    x = ensemble(3, C4, [-9, -4, 0, 5, 9], vowel, 5000)
    x += 0.25 * ensemble(3, C4 * 2, [-6, 7], lambda h, f: 1 / h ** 2, 5000)
    return peak(peak(x, 1) + 0.05 * breath(3, 2000, 5000))


def drum(x):
    return dict(x=x, sr=DRUM)


bank = {
    'kick': drum(kick()),
    'snare': drum(hit('Snare2_HitSN_v7_rr1_Mid.wav', 0.34, 0.1, high=110, drive=1.5)),
    'ghost': drum(hit('Snare2_HitSN_v3_rr1_Mid.wav', 0.22, 0.08, high=150)),
    'rim': drum(hit('Snare2_stick_v1_rr1_Mid.wav', 0.16, 0.06, high=200)),
    'hat': drum(hit('HiHat_HitC_v3_rr1_Mid.wav', 0.13, 0.06, high=2500)),
    'hat2': drum(hit('HiHat_HitC_v2_rr2_Mid.wav', 0.13, 0.06, high=2500)),
    'open': drum(hit('HiHat_HitO_rr1_Mid.wav', 0.5, 0.2, high=2500)),
    'ride': drum(hit('susCymb1_hit_stick_mp1.wav', 1.2, 0.6, high=900)),
    'shaker': drum(hit('Mid_ShakerHighFaster_Down_rr1.wav', 0.18, 0.03)),
    'tambourine': drum(hit('Tamb1_Hit_v1_rr1_Mid.wav', 0.35, 0.12, high=1500)),
    'sleigh': drum(hit('Sleighbells_Hit_rr1_Mid.wav', 0.45, 0.2, high=1500)),
    'clave': drum(hit('Claves1_Hit_v2_rr1_Mid.wav', 0.2, 0.08)),
    'congaLow': drum(hit('Conga_HitN_v2_rr1_Sum.wav', 0.5, 0.15)),
    'congaHigh': drum(hit('Quinto_HitN_v2_rr1_Sum.wav', 0.5, 0.15)),
    'doum': drum(hit('Darbuka_1_hit_vl2_rr1.wav', 0.5, 0.2)),
    'tek': drum(hit('Darbuka_3_hit_vl2_rr1.wav', 0.25, 0.08)),
    'warm': dict(x=warm(), sr=KEYS, base=60, loop=True),
    'air': dict(x=air(), sr=KEYS, base=60, loop=True),
    'glass': looped('glass3_A#4_Slow_1_Main.wav', 3, 3, 0.5),
    'reed': looped('Hohner-Special20_Soft_G3.wav', 0.5, 1.6, 0.3),
    'whistle': looped('SopRecorder_Sus_F#4_rr1_Main.wav', 0.6, 1.6, 0.3),
    'rhodes': keyed('FMPiano_C5_vl2.wav', 2.5, 0.8),
    'bell': keyed('Vibes_hard_D4_v2_rr1_Main.wav', 2.5, 0.8),
    'glock': keyed('glock_medium_G5_01.wav', 1.8, 0.6, DRUM),
    'pluck': keyed('EWHarp_Normal_C4_v2_RR1.wav', 1.8, 0.5),
    # The neighbouring tines ring in sympathy below the struck one. Filter them
    # out, or they would be transposed along with the note.
    'kalimba': keyed('Mbira6_Normal_MainSpirit_A4_k1_vl3_rr2.wav', 0.9, 0.5, high=680),
}
packed = {}
for name, s in bank.items():
    pcm = np.clip(np.round(s['x'] * 32767), -32768, 32767).astype('<i2')
    packed[name] = dict(rate=s['sr'], **{k: s[k] for k in ('base', 'loop') if k in s},
                        data=base64.b64encode(pcm.tobytes()).decode())
    print(f'{name:11s}{len(pcm) / s["sr"]:5.2f} s' + (f'  note {s["base"]}' if 'base' in s else ''))
target = HERE.parent / 'samples.js'
target.write_text('// Generated by tools/samples.py. Mono 16-bit PCM.\n'
                  '// Recordings: Versilian Community Sample Library, CC0.\n'
                  'const musicSamples = ' + json.dumps(packed, indent=1) + ';\n')
print(f'{target.stat().st_size / 1e6:.2f} MB')
