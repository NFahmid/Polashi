# Media pipeline (what works, as of 2026-12-15)

All generation happens in the user's own Google account in the Claude desktop app's built-in browser. No API key.

## Video (Gemini app)
1. gemini.google.com → **Upload & tools** → **Create video**. Aspect ratio defaults to Landscape (16:9).
2. Paste the prompt from `media/prompts/<id>.md` and send. Generation takes about 1 minute.
3. The **Download video** button saves `~/Downloads/gemini_generated_video_<hash>.mp4` (10 s, 1280×720, H.264 + AAC, 7–9 MB). The file appears a few seconds after the click.
4. Copy it to `media/raw/<id>/vN.mp4`, then review:
   - `ffmpeg -i vN.mp4 -vf "fps=0.6,scale=640:-1,tile=3x2" -frames:v 1 vN-sheet.jpg` (6-frame contact sheet)
   - `ffmpeg -i vN.mp4 -af volumedetect -vn -f null -` (sound present and level)
5. Note the verdict in the prompt file.

**Filter:** prompts that say "battle", "war drums" or "frantically" failed with a generic error. Describe the scene (soldiers, cannon, rain, a distant line of redcoats) without combat words.

## Voice (Google AI Studio)
1. aistudio.google.com/generate-speech → **Create new dialog** (model gemini-3.8-flash-tts).
2. Open voice settings, pick a voice (shortlist: **Neno**, deep and velvety; **Riko**, storyteller, deep), type the line, **Run**.
3. **Download** saves `~/Downloads/Generated Audio <date> - <time>.wav` (24 kHz mono). Copy it to `media/raw/<id>/<voice>.wav`.
4. Claude can't hear audio. Pacing is checked with `silencedetect`, and the final pick is by ear on `media/review.html`. The built-in browser has no file upload, so Gemini can't be asked to transcribe a take back.

## Music
The Gemini app's **Upload & tools** menu also has **Create music**. Not tried yet.

## Still to do
- Hosting: R2 bucket `polashi-media` (ask before creating it), served at `/media/*`.
- Compression: 720p H.264 + WebM, poster frame, audio normalised with `loudnorm` (the Calcutta clip is quiet at -33 dB mean).
