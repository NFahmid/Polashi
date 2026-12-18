import { useState } from "react";

/**
 * A still from the 1757 campaign, brought to life with slow camera moves and
 * weather layers. Images live in public/stills/<id>.webp.
 */
export type SceneId =
  | "intro-court"
  | "chapter1-calcutta"
  | "chapter2-chandernagore"
  | "chapter3-katwa"
  | "chapter4-plassey"
  | "chapter5-murshidabad"
  | "end-nawab"
  | "end-company"
  | "final-guess";

type Move = "in" | "out" | "left" | "right";
type Weather = "rain" | "heavyRain" | "mist" | "smoke" | "flicker" | "dust" | "none";

const SCENES: Record<SceneId, { move: Move; weather: Weather; focus?: string }> = {
  "intro-court": { move: "in", weather: "flicker" },
  "chapter1-calcutta": { move: "right", weather: "mist" },
  "chapter2-chandernagore": { move: "in", weather: "smoke" },
  "chapter3-katwa": { move: "left", weather: "rain" },
  "chapter4-plassey": { move: "in", weather: "heavyRain" },
  "chapter5-murshidabad": { move: "out", weather: "dust" },
  "end-nawab": { move: "in", weather: "mist" },
  "end-company": { move: "out", weather: "smoke" },
  "final-guess": { move: "in", weather: "flicker" },
};

export const CHAPTER_SCENES: SceneId[] = [
  "chapter1-calcutta",
  "chapter2-chandernagore",
  "chapter3-katwa",
  "chapter4-plassey",
  "chapter5-murshidabad",
];

export const sceneUrl = (id: SceneId) => `/stills/${id}.webp`;

/** Warm the browser cache so a scene never pops in late. */
export function preloadScenes() {
  for (const id of Object.keys(SCENES) as SceneId[]) {
    const img = new Image();
    img.src = sceneUrl(id);
  }
}

const MOVE_CLASS: Record<Move, string> = {
  in: "animate-[kb-in_14s_ease-out_forwards]",
  out: "animate-[kb-out_14s_ease-out_forwards]",
  left: "animate-[kb-left_14s_ease-out_forwards]",
  right: "animate-[kb-right_14s_ease-out_forwards]",
};

export default function Scene({ id }: { id: SceneId }) {
  const [ok, setOk] = useState(true);
  if (!ok) return null;
  const { move, weather, focus } = SCENES[id];
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden bg-[#120d09]">
      <img
        src={sceneUrl(id)}
        alt=""
        onError={() => setOk(false)}
        className={`absolute inset-0 h-full w-full animate-[scene-in_1.2s_ease-out_backwards] object-cover ${MOVE_CLASS[move]}`}
        style={{ objectPosition: focus ?? "center" }}
      />
      <Weather kind={weather} />
      {/* Film look: vignette and a dark floor so the words stay readable. */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(10,7,4,0.6)_100%)]" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/5 via-black/10 via-55% to-black/85" />
      <div className="absolute inset-0 opacity-[0.07] mix-blend-overlay [background-image:url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22160%22 height=%22160%22><filter id=%22n%22><feTurbulence baseFrequency=%220.9%22/></filter><rect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23n)%22/></svg>')] animate-[grain_0.4s_steps(2)_infinite]" />
    </div>
  );
}

function Weather({ kind }: { kind: Weather }) {
  switch (kind) {
    case "rain":
    case "heavyRain": {
      const heavy = kind === "heavyRain";
      const n = heavy ? 90 : 45;
      return (
        <div className="absolute inset-0">
          {heavy && <div className="absolute inset-0 bg-[#2a3440]/15" />}
          {Array.from({ length: n }, (_, i) => (
            <span
              key={i}
              className={`absolute top-[-15%] w-px animate-[rain_linear_infinite] ${heavy ? "h-14 bg-white/30" : "h-10 bg-white/20"}`}
              style={{
                left: `${(i * 37) % 110}%`,
                animationDuration: `${(heavy ? 520 : 760) + ((i * 29) % 160)}ms`,
                animationDelay: `${(i * 53) % 700}ms`,
              }}
            />
          ))}
        </div>
      );
    }
    case "mist":
      return (
        <div className="absolute inset-[-20%] animate-[drift_18s_linear_infinite] bg-[radial-gradient(ellipse_at_30%_60%,rgba(220,220,215,0.22),transparent_55%),radial-gradient(ellipse_at_75%_40%,rgba(220,220,215,0.16),transparent_50%)]" />
      );
    case "smoke":
      return (
        <div className="absolute inset-[-20%] animate-[drift_14s_linear_infinite] bg-[radial-gradient(ellipse_at_40%_45%,rgba(120,110,100,0.32),transparent_55%),radial-gradient(ellipse_at_70%_65%,rgba(90,85,80,0.25),transparent_50%)]" />
      );
    case "dust":
      return <div className="absolute inset-0 animate-[drift_20s_linear_infinite] bg-[radial-gradient(ellipse_at_60%_70%,rgba(210,170,110,0.18),transparent_60%)]" />;
    case "flicker":
      return <div className="absolute inset-0 animate-[flicker_2.6s_ease-in-out_infinite] bg-[radial-gradient(ellipse_at_50%_55%,rgba(255,170,80,0.16),transparent_60%)]" />;
    case "none":
      return null;
  }
}
