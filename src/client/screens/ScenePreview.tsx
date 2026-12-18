import { useState } from "react";
import Scene, { CHAPTER_SCENES, type SceneId } from "../media/Scene";
import { CHAPTER_STORY, GAME_START_LINE, PLACES, TERMS, WIN_TITLE } from "../../shared/theme";

/** Dev only (/dev/scenes): flip through every scene as it appears in the game. */
const LIST: { id: SceneId; eyebrow: string; title: string; line: string }[] = [
  { id: "intro-court", eyebrow: "Polashi · 1757", title: "The game begins", line: GAME_START_LINE },
  ...CHAPTER_SCENES.map((id, i) => ({ id, eyebrow: `${TERMS.round} ${i + 1} of 5`, title: PLACES[i], line: CHAPTER_STORY[i] })),
  { id: "final-guess", eyebrow: "Three chapters to the Nawabs", title: "But it's not over", line: "Mir Jafor has one chance to find Mir Madan." },
  { id: "end-nawab", eyebrow: "Three chapters", title: WIN_TITLE.fleet, line: "" },
  { id: "end-company", eyebrow: "Three chapters", title: WIN_TITLE.mutiny, line: "" },
];

export default function ScenePreview() {
  const [i, setI] = useState(() => Math.max(0, LIST.findIndex((s) => s.id === new URLSearchParams(location.search).get("id"))));
  const s = LIST[i];
  return (
    <div
      key={s.id}
      onClick={() => setI((i + 1) % LIST.length)}
      className="fixed inset-0 flex animate-fade flex-col items-center justify-end bg-[#120d09] px-6 pb-16 text-center text-white"
    >
      <Scene id={s.id} />
      <div className="relative w-full max-w-xl [text-shadow:0_2px_12px_rgba(0,0,0,0.7)]">
        <p className="text-[12px] font-semibold tracking-[0.18em] text-gold uppercase">{s.eyebrow}</p>
        <h2 className="font-display mt-2 text-[40px] leading-[1.05]">{s.title}</h2>
        {s.line && <p className="mt-5 text-[16px] leading-relaxed text-white/75">{s.line}</p>}
      </div>
      <p className="absolute top-3 left-3 text-[12px] text-white/50">
        {s.id} · {i + 1}/{LIST.length} · tap for next
      </p>
    </div>
  );
}
