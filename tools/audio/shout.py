# Выкрики «тама-я!» и «каги-я!»: Qwen3-TTS VoiceDesign (Apache 2.0), голоса придуманы по описанию, записей людей нет.
# TTS_MODELS=<папка с VoiceDesign> python shout.py <куда писать wav>   — на видеокарте или, если её нет, на процессоре (4 потока, медленно)
import os
import sys

import numpy as np
import soundfile as sf
import torch
from qwen_tts import Qwen3TTSModel

out = sys.argv[1]
os.makedirs(out, exist_ok=True)
gpu = torch.cuda.is_available()
torch.set_num_threads(4)
m = Qwen3TTSModel.from_pretrained(
    os.path.join(os.environ['TTS_MODELS'], 'VoiceDesign'),
    device_map='cuda:0' if gpu else 'cpu',
    dtype=torch.bfloat16 if gpu else torch.float32,
    attn_implementation='sdpa',
)
OLD = 'An old Japanese man, about sixty-five, shouting at the top of his voice across a wide river at a summer fireworks festival. Joyful, hoarse, very long drawn-out vowels, rising then falling pitch.'
MAN = 'A Japanese man in his thirties, loud cheerful festival shout from the crowd, projected voice, very long drawn-out vowels, excited.'
WOMAN = 'A young Japanese woman calling out loudly and happily at a fireworks festival, bright high voice, very long drawn-out vowels.'
BOY = 'A seven-year-old Japanese boy shouting with delight at fireworks, high clear child voice, long drawn-out vowels.'
JOBS = [
    ('tamaya_old', 'たーーまやーーー！', OLD),
    ('kagiya_old', 'かーーぎやーーー！', OLD),
    ('tamaya_man', 'たーまやーー！', MAN),
    ('kagiya_man', 'かーぎやーー！', MAN),
    ('tamaya_woman', 'たーまやーー！', WOMAN),
    ('tamaya_boy', 'たーまやーー！', BOY),
]
for i, (name, text, design) in enumerate(JOBS):
    for take in range(2):
        f = os.path.join(out, f'{name}_{take}.wav')
        if os.path.exists(f):
            continue
        torch.manual_seed(1955 + i * 10 + take)
        w, sr = m.generate_voice_design(text=[text], language=['Japanese'], instruct=[design], max_new_tokens=60)
        sf.write(f, np.asarray(w[0], dtype=np.float32), sr)
        print(name, take, f'{len(w[0]) / sr:.1f} s', flush=True)
