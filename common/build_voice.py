#!/usr/bin/env python3
"""음성 줄이기: art/voice-master/(원본, 사이트에 안 올림) → shared/voice/(사이트용, 말소리 24kHz 모노 48kbps).
새 음성은 원본을 art/voice-master/ 의 같은 자리에 넣고 실행: python3 common/build_voice.py → python3 common/build_games.py
스테레오(오르골 징글)는 그대로 복사한다. ffmpeg 필요."""
import os, shutil, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); A, B = os.path.join(R, 'art', 'voice-master'), os.path.join(R, 'shared', 'voice')
def one(f):
    a, b = os.path.join(A, f), os.path.join(B, f); os.makedirs(os.path.dirname(b), exist_ok=True)
    ch = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=channels', '-of', 'csv=p=0', a], capture_output=True, text=True, check=True).stdout.strip()
    if ch != '1': shutil.copyfile(a, b); return
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', a, '-map_metadata', '-1', '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', '48k', '-compression_level', '0', b], check=True)
if __name__ == '__main__':
    L = [os.path.relpath(os.path.join(d, f), A) for d, _, fs in os.walk(A) for f in fs if f.endswith('.mp3')]
    with ThreadPoolExecutor(4) as x: list(x.map(one, L))
    print(len(L), '개', sum(os.path.getsize(os.path.join(B, f)) for f in L) // 1024, 'KB')
