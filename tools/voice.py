"""Rebuild the co-driver's intercom clips with the Kokoro neural voice.

    pip install kokoro-onnx onnx            (Python 3.10 or later)
    python tools/voice.py <model folder> [voice] [speed]

The model folder holds kokoro-v1.0.onnx and voices-v1.0.bin from
https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0.
The voice defaults to bm_george, a British man, at 1.25 times his usual pace.
Nothing here is needed to play the game: the clips are bundled in voice.js.
"""
import base64
import json
from pathlib import Path
import sys

import numpy as np

RATE = 12000  # of the stored clips; the intercom passes nothing above 5.2 kHz
LOUDNESS = 0.13  # RMS of the spoken part of every clip, about -17.7 dBFS
KNEE, CEILING = 0.61, 0.95  # peaks above the knee are rounded off below the ceiling

# Every phrase is recorded twice. Said last in a call, or alone, the pitch
# falls to a full stop. Said with more to come ("left six minus, tightens
# three"), it is recorded in front of a comma, where the voice holds its pitch
# up and runs on, and cut at the comma. Those takes have a comma in their key.
phrases = {
    'jump': 'Caution, jump', 'crest': 'Crest', 'bridge': 'Narrow bridge',
    'tightens': 'Tightens', 'minus': 'Minus', 'plus': 'Plus',
    'short': 'Short', 'long': 'Long', 'dontcut': "Don't cut",
}
# Only ever said alone.
alone = {
    '3': 'Three.', '2': 'Two.', '1': 'One.', 'go': 'Go!',
    'finish': 'Over finish!', 'done': 'Stage complete. Good run!',
}
# Always followed by a corner.
leading = {
    'into': 'Into', '50': 'Fifty', '80': 'Eighty', '100': 'One hundred',
    '120': 'One twenty', '150': 'One fifty', '200': 'Two hundred',
    '250': 'Two fifty', '300': 'Three hundred',
}
numbers = ['one', 'two', 'three', 'four', 'five', 'six']
for i, number in enumerate(numbers, 1):
    phrases['tightens' + str(i)] = 'Tightens ' + number
for direction in ['left', 'right']:
    side = direction.capitalize() + ' '
    for i, number in enumerate(numbers, 1):
        phrases[direction + str(i)] = side + number
        # A corner and its plus or minus are one phrase, as a co-driver says them.
        for modifier in ['minus'] if i == 6 else ['minus', 'plus'] if i > 1 else []:
            phrases[direction + str(i) + modifier] = side + number + ' ' + modifier
    for shape in ['hairpin', 'square']:
        phrases[direction + shape] = side + shape


def load(folder):
    """Kokoro, with the model's own phoneme durations brought out as an output."""
    import onnx
    import onnxruntime
    from kokoro_onnx import Kokoro

    model = str(Path(folder) / 'kokoro-v1.0.onnx')
    kokoro = Kokoro(model, str(Path(folder) / 'voices-v1.0.bin'))
    graph = onnx.load(model)
    # The frames given to each phoneme, which the published model keeps to
    # itself. With them a phrase can be cut out of a sentence to the word.
    graph.graph.node.append(onnx.helper.make_node('Identity', ['/encoder/Cast_output_0'], ['duration']))
    graph.graph.output.append(onnx.helper.make_tensor_value_info('duration', onnx.TensorProto.INT64, None))
    kokoro.sess = onnxruntime.InferenceSession(graph.SerializeToString(), providers=['CPUExecutionProvider'])
    kokoro.has_timings = True
    return kokoro


def say(kokoro, text, voice, speed):
    audio, rate, timings = kokoro.create_timed(
        text, voice=voice, speed=speed, lang='en-gb', trim=False, sentence_pause=0, clause_pause=0)
    assert rate == 2 * RATE and timings, (rate, len(timings))
    return audio, timings


def envelope(audio, rate, frame=0.005):
    size = int(rate * frame)
    count = len(audio) // size
    return np.sqrt((audio[:count * size].reshape(count, size) ** 2).mean(1)), size


def speech(audio, rate):
    """The stretch that holds speech, quiet consonants included."""
    level, size = envelope(audio, rate)
    loud = np.nonzero(level > level.max() * 0.006)[0]
    return max(0, loud[0] - 3) * size, min(len(level), loud[-1] + 7) * size


def running_on(audio, timings, rate):
    """The part of "<phrase>, two." before the comma, ending in its quietest moment."""
    comma = max(i for i, t in enumerate(timings) if t.phoneme == ',')
    level, size = envelope(audio, rate)
    # The comma's own frames, and those of the gap and the "t" closing after it.
    first = int(timings[comma].start * rate) // size
    last = int(timings[comma + 2].end * rate) // size
    cut = first + int(np.argmin(level[first:last + 1]))
    return audio[speech(audio, rate)[0]:(cut + 1) * size]


def mulaw(samples):
    """G.711 mu-law bytes from floats in -1..1."""
    pcm = np.clip(np.round(samples * 32767), -32635, 32635).astype(np.int32)
    size = np.abs(pcm) + 132
    exponent = np.floor(np.log2(size)).astype(np.int32) - 7
    return (~((pcm < 0) << 7 | exponent << 4 | (size >> (exponent + 3)) & 15) & 255).astype(np.uint8)


def finish(audio):
    """Halve the sample rate, bring the clip to the common loudness and encode."""
    taps = np.arange(-63, 64)
    lowpass = 0.45 * np.sinc(0.45 * taps) * np.hamming(len(taps))
    audio = np.convolve(audio, lowpass, 'same')[::2]
    # Loudness is measured where the voice is sounding, so a word that is
    # mostly hiss and stops ("tightens") matches one that is mostly vowel.
    level, _ = envelope(audio, RATE, 0.01)
    loud = level[level > level.max() * 0.1]
    audio = audio * LOUDNESS / np.sqrt((loud ** 2).mean())
    size, room = np.abs(audio), CEILING - KNEE
    audio = np.where(size > KNEE, np.sign(audio) * (KNEE + room * np.tanh((size - KNEE) / room)), audio)
    # Short ramps, so a clip never starts or stops on a click.
    audio[:36] *= np.linspace(0, 1, 36)
    audio[-120:] *= np.linspace(1, 0, 120)
    return audio


def build(kokoro, voice, speed, report=print):
    """Every clip as floats at RATE, by key."""
    clips = {}

    def full(key, text):
        audio, _ = say(kokoro, text, voice, speed)
        start, end = speech(audio, 2 * RATE)
        clips[key] = finish(audio[start:end])
        report(key.ljust(14), text.ljust(26), round(len(clips[key]) / RATE, 2))

    def held(key, text):
        audio, timings = say(kokoro, text + ', two.', voice, speed)
        clips[key + ','] = finish(running_on(audio, timings, 2 * RATE))
        report((key + ',').ljust(14), (text + ',').ljust(26), round(len(clips[key + ',']) / RATE, 2))

    for key, text in alone.items():
        full(key, text)
    for key, text in phrases.items():
        full(key, text + '.')
        held(key, text)
    for key, text in leading.items():
        held(key, text)
    return clips


if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    voice = sys.argv[2] if len(sys.argv) > 2 else 'bm_george'
    speed = float(sys.argv[3]) if len(sys.argv) > 3 else 1.25
    clips = build(load(sys.argv[1]), voice, speed)
    encoded = {key: base64.b64encode(mulaw(audio).tobytes()).decode() for key, audio in clips.items()}
    (Path(__file__).resolve().parents[1] / 'voice.js').write_text(
        '// Generated by tools/voice.py with Kokoro ' + voice + '. Mono mu-law.\n'
        'const voiceRate = ' + str(RATE) + ';\nconst voiceClips = ' + json.dumps(encoded, indent=2) + ';\n')
