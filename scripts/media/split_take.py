"""Cut one narration take into its lines.

Usage: python3 -I scripts/media/split_take.py <take.wav> <take number>
Reads media/narration/takes.json for the line ids, cuts at the N-1 longest
pauses, trims, normalises loudness and writes public/voice/<id>.mp3.
"""
import json, re, subprocess, sys

src, k = sys.argv[1], int(sys.argv[2])
ids = json.load(open("media/narration/takes.json"))[k - 1]
line_text = json.load(open("media/narration/lines.json"))
log = subprocess.run(["ffmpeg", "-hide_banner", "-i", src, "-af", "silencedetect=n=-38dB:d=0.25", "-f", "null", "-"],
                     capture_output=True, text=True).stderr
starts = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", log)]
ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", log)]
total = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", src],
                             capture_output=True, text=True).stdout)
gaps = [((s + e) / 2, e - s) for s, e in zip(starts, ends) if s > 0.3 and e < total - 0.3]


def weight(text):
    # Expected speaking time: words, plus the pauses its punctuation asks for.
    return len(text.split()) + 1.6 * text.count("…") + 0.8 * len(re.findall(r"[.!?](\s|$)", text))


w = [weight(line_text[i]) for i in ids]
rate = total / sum(w)
expect = [x * rate for x in w]
# Choose N-1 pauses (in order) so each piece's length best matches its expected length.
# Cost: squared log-ratio of actual to expected, minus a little credit for longer pauses.
import math
n, m = len(ids), len(gaps)
pts = [0.0] + [g[0] for g in gaps] + [total]
INF = float("inf")
best = [[INF] * (m + 2) for _ in range(n + 1)]
prev = [[-1] * (m + 2) for _ in range(n + 1)]
best[0][0] = 0.0
for k in range(1, n + 1):
    for j in range(1, m + 2):
        if (k == n) != (j == m + 1):
            continue
        credit = 0 if j == m + 1 else 0.6 * gaps[j - 1][1]
        for i in range(0, j):
            if best[k - 1][i] == INF:
                continue
            d = pts[j] - pts[i]
            c = best[k - 1][i] + math.log(d / expect[k - 1]) ** 2 - credit
            if c < best[k][j]:
                best[k][j], prev[k][j] = c, i
idx, j = [], m + 1
for k in range(n, 0, -1):
    idx.append(j)
    j = prev[k][j]
idx.reverse()
bounds = [0.0] + [pts[j] for j in idx]
print(f"speaking rate {rate:.2f}s per unit; cut pauses: " + ", ".join(f"{gaps[j - 1][1]:.2f}" for j in idx[:-1]))
for i, id in enumerate(ids):
    a, b = bounds[i], bounds[i + 1]
    out = f"public/voice/{id}.mp3"
    af = (f"atrim={a:.3f}:{b:.3f},asetpts=N/SR/TB,"
          "silenceremove=start_periods=1:start_threshold=-45dB,areverse,"
          "silenceremove=start_periods=1:start_threshold=-45dB,areverse,"
          "loudnorm=I=-16:TP=-1.5:LRA=11,apad=pad_dur=0.15")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", src, "-af", af,
                    "-ac", "1", "-ar", "24000", "-c:a", "libmp3lame", "-b:a", "48k", out], check=True)
    d = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out],
                             capture_output=True, text=True).stdout)
    print(f"{id:18s} {d:5.1f}s  expected {expect[i]:5.1f}s  ratio {d / expect[i]:4.2f}")
