// Prints the narration takes: groups of lines read in one AI Studio generation.
import { ALL_LINES } from "../../src/client/media/narration";
export const TAKES = [ALL_LINES.slice(0, 13), ALL_LINES.slice(13, 22), ALL_LINES.slice(22)];
if (process.argv[2] === "lines") console.log(JSON.stringify(Object.fromEntries(ALL_LINES.map((l) => [l.id, l.text]))));
else if (process.argv[2] === "ids") console.log(JSON.stringify(TAKES.map((t) => t.map((l) => l.id))));
else TAKES.forEach((t, i) => console.log(`=== take ${i + 1} (${t.length} lines)\n` + t.map((l) => l.say).join("\n<long pause>\n")));
