// Turns a Claude Code stream-json transcript into a short markdown run log:
// which models Nexus Auto routed each turn to, turns, time and cost.
import { readFileSync, existsSync } from "node:fs";

const [file, task, runId] = process.argv.slice(2);
const lines = existsSync(file) ? readFileSync(file, "utf8").split("\n").filter(Boolean) : [];
const models = new Map();
let result = null;
let turns = 0;
for (const line of lines) {
  let ev;
  try { ev = JSON.parse(line); } catch { continue; }
  if (ev.type === "assistant" && ev.message) {
    turns++;
    const m = ev.message.model || "unknown";
    models.set(m, (models.get(m) || 0) + 1);
  }
  if (ev.type === "result") result = ev;
}
const out = [];
out.push(`# Agent run ${runId}`, "", `- Task: \`${task}\``);
out.push(`- Assistant messages: ${turns}`);
if (result) {
  out.push(`- Outcome: ${result.subtype}${result.is_error ? " (error)" : ""}`);
  if (result.num_turns != null) out.push(`- Turns: ${result.num_turns}`);
  if (result.duration_ms != null) out.push(`- Duration: ${(result.duration_ms / 1000).toFixed(0)} s`);
}
out.push("", "## Models chosen by Nexus Auto", "", "| Model | Messages |", "|---|---|");
for (const [m, n] of [...models].sort((a, b) => b[1] - a[1])) out.push(`| ${m} | ${n} |`);
out.push("", "## Agent's final report", "", (result && typeof result.result === "string" ? result.result : "(none)").slice(0, 6000));
console.log(out.join("\n"));
