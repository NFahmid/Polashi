// Captures /dev/brag frame by frame through geckodriver (headless Firefox).
// Usage: node scripts/media/capture.mjs <outDir> <fps> <duration> [onlyTimes,comma,separated]
import { mkdirSync, writeFileSync } from "node:fs";

const [outDir, fpsArg, durArg, only] = process.argv.slice(2);
const fps = Number(fpsArg), dur = Number(durArg);
const WD = "http://127.0.0.1:4444";
mkdirSync(outDir, { recursive: true });

async function wd(method, path, body) {
  const r = await fetch(WD + path, { method, headers: { "content-type": "application/json" }, body: body && JSON.stringify(body) });
  const j = await r.json();
  if (j.value && j.value.error) throw new Error(`${path}: ${j.value.error} ${j.value.message}`);
  return j.value;
}

const s = await wd("POST", "/session", {
  capabilities: { alwaysMatch: { browserName: "firefox", "moz:firefoxOptions": { args: ["-headless", "--width=1920", "--height=1080"] } } },
});
const sid = s.sessionId;
const S = (p) => `/session/${sid}${p}`;
try {
  await wd("POST", S("/window/rect"), { width: 1920, height: 1080 });
  await wd("POST", S("/url"), { url: "http://localhost:5173/dev/brag" });
  await wd("POST", S("/execute/async"), { script: "const done=arguments[0]; const w=()=>window.__ready?window.__ready.then(()=>done(1)):setTimeout(w,50); w();", args: [] });
  let vp = await wd("POST", S("/execute/sync"), { script: "return [innerWidth, innerHeight]", args: [] });
  await wd("POST", S("/window/rect"), { width: 1920 + 1920 - vp[0], height: 1080 + 1080 - vp[1] });
  vp = await wd("POST", S("/execute/sync"), { script: "return [innerWidth, innerHeight]", args: [] });
  console.log("viewport", vp);
  const times = only ? only.split(",").map(Number) : Array.from({ length: Math.round(fps * dur) }, (_, i) => i / fps);
  for (const [k, t] of times.entries()) {
    await wd("POST", S("/execute/async"), { script: "const done=arguments[1]; window.__setTime(arguments[0]).then(()=>done(1));", args: [t] });
    const png = await wd("GET", S("/screenshot"));
    const name = only ? `t${t.toFixed(2)}.png` : `f${String(k).padStart(4, "0")}.png`;
    writeFileSync(`${outDir}/${name}`, Buffer.from(png, "base64"));
    if (k % 60 === 0) console.log("frame", k, "t", t.toFixed(2));
  }
} finally {
  await wd("DELETE", S(""));
}
