// Local review page comparing each IQons icon with the Phosphor icon it maps to (or might map to), with
// Accept / Decline buttons whose clicks are saved to coverage/naming-decisions.json.
//
//   npm run naming:visual                              every icon
//   npm run naming:visual -- --category "Navigation"   one category
//   npm run naming:visual -- --consistency             only the naming-consistency proposals (coverage/naming-consistency.json)
//   npm run naming:visual -- --suggested               only icons listed in coverage/naming-suggestions.json (visual matches to IX names)
//   npm run naming:visual -- --pick                    the IX coverage "Other name" list: pick which IQons icon stands in for each Phosphor name (saves to coverage/ix-picks.json; nothing is applied)
//   add --open to launch it in Chrome, --port 4177 to change the port, Ctrl+C to stop
//   add --phosphor <dir>  a node_modules folder containing @phosphor-icons/react (default: auto-detect)
//
// Phosphor artwork is rendered on demand from an installed @phosphor-icons/react and served from memory.
// Nothing from Phosphor is written into this repo; remove the dependency when you no longer need the page.

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, manifest, PHOSPHOR, required, requiredByName, candidates, classify, CONCEPT_NOTES, suggestions, toPascal, otherNameMatches } from "./lib/naming.mjs";

const args = process.argv.slice(2);
const pickMode = args.includes("--pick");
const option = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);
const category = option("--category") ?? null;
const onlySuggested = args.includes("--suggested");
const port = Number(option("--port") ?? 4177);

const HOME = process.env.USERPROFILE ?? process.env.HOME ?? "";
const searchDirs = [option("--phosphor"), join(ROOT, "node_modules"), join(HOME, "ix-clone/node_modules"), join(HOME, "Projects/ix/node_modules")].filter(Boolean);
const nm = searchDirs.find((d) => existsSync(join(d, "@phosphor-icons/react/package.json")));
if (!nm) { console.error(`Could not find @phosphor-icons/react. Looked in:\n  ${searchDirs.join("\n  ")}\nPass --phosphor <node_modules dir>.`); process.exit(1); }

// Use the React that sits next to Phosphor so the server render has a single React instance.
const req = createRequire(join(nm, "noop.js"));
const React = req("react");
const { renderToStaticMarkup } = req("react-dom/server");
const Phosphor = await import(pathToFileURL(join(nm, "@phosphor-icons/react/dist/index.es.js")).href);
const phosphorVersion = JSON.parse(readFileSync(join(nm, "@phosphor-icons/react/package.json"), "utf8")).version;

const DECISIONS_FILE = join(ROOT, "coverage/naming-decisions.json");
const loadDecisions = () => (existsSync(DECISIONS_FILE) ? JSON.parse(readFileSync(DECISIONS_FILE, "utf8")) : { phosphorVersion, decisions: {} });
const saveDecisions = (d) => writeFileSync(DECISIONS_FILE, JSON.stringify({ ...d, phosphorVersion }, null, 2) + "\n");

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const WEIGHTS = ["regular", "fill", "duotone"];

function phosphorSvgs(name) {
  const Cmp = Phosphor[name];
  if (!Cmp) return null;
  return Object.fromEntries(WEIGHTS.map((w) => [w, renderToStaticMarkup(React.createElement(Cmp, { weight: w, size: 40, color: "currentColor" }))]));
}

function iqonsSvgs(icon) {
  const out = {};
  for (const w of WEIGHTS) {
    const files = w === "regular" ? ["outline", "regular"] : [w];
    const file = files.map((v) => join(ROOT, "icons", icon.category, `${icon.id}-${v}.svg`)).find(existsSync);
    out[w] = icon.weights.includes(w) && file ? readFileSync(file, "utf8").replace(/<\?xml[^>]*>/, "").trim() : null;
  }
  return out;
}

const weightHtml = (svgs) =>
  WEIGHTS.map((w) => `<span class="ico w-${w}${svgs?.[w] ? "" : " missing"}">${svgs?.[w] ?? svgs?.regular ?? ""}</span>`).join("");

function phosphorTile(icon, name, note, tone) {
  const svgs = phosphorSvgs(name);
  const ix = requiredByName.get(name);
  return `<div class="tile ph ${tone ?? ""}">
    ${svgs ? weightHtml(svgs) : `<span class="ico none">?</span>`}
    <div class="nm">${esc(name)}</div>
    <div class="meta">${ix ? `IQ uses it ${ix.uses ?? 0}x` : "not used by IQ"}${note ? ` · ${esc(note)}` : ""}</div>
    ${icon ? `<button class="btn accept" data-id="${esc(icon.id)}" data-ph="${esc(name)}" title="Map ${esc(icon.name)} to ${esc(name)}">Accept</button>` : ""}
  </div>`;
}

function iqonsTile(icon) {
  return `<div class="tile iq">
    ${weightHtml(iqonsSvgs(icon))}
    <div class="nm">${esc(icon.name)}</div>
    <div class="meta">${esc(icon.category)} · ${icon.weights.join(", ")}</div>
  </div>`;
}

const byIdAll = new Map(manifest.map((i) => [i.id, i]));

// Consistency review: renames that make one word mean one thing across the library (coverage/naming-consistency.json).
const CONSISTENCY_FILE = join(ROOT, "coverage/naming-consistency.json");
const consistencyGroups = existsSync(CONSISTENCY_FILE) ? JSON.parse(readFileSync(CONSISTENCY_FILE, "utf8")).groups : [];
const consistencyIds = new Set(consistencyGroups.flatMap((g) => g.items.map((i) => i.id)));
const onlyConsistency = args.includes("--consistency");

function optionTile(icon, optionId, best) {
  const name = toPascal(optionId);
  const isPhosphor = PHOSPHOR.has(name);
  const ix = requiredByName.get(name);
  return `<div class="tile ph ${best ? "best" : "alt"}">
    ${weightHtml(iqonsSvgs(icon))}
    <div class="nm">${esc(name)}</div>
    <div class="meta">${isPhosphor ? (ix ? `Phosphor name · IQ uses it ${ix.uses ?? 0}x` : "Phosphor name") : "not a Phosphor name"}</div>
    <button class="btn accept" data-id="${esc(icon.id)}" data-ph="${isPhosphor ? esc(name) : ""}" data-rename="${esc(optionId)}" title="Rename ${esc(icon.name)} to ${esc(name)}">Accept</button>
  </div>`;
}

function siblingStrip(ids) {
  const tiles = ids.map((id) => byIdAll.get(id)).filter(Boolean).map((i) => `<span class="sib" title="${esc(i.name)}"><span class="ico w-regular" style="display:block">${iqonsSvgs(i).regular ?? ""}</span>${esc(i.name.replace(/Icon$/, ""))}</span>`);
  return `<div class="sibs"><span class="sub">Already follows it:</span>${tiles.join("")}</div>`;
}

function consistencyRow(icon, options, group) {
  const left = options.map((o, n) => optionTile(icon, o, n === 0)).join("");
  const text = `${icon.name} ${icon.id} ${options.join(" ")}`.toLowerCase();
  return `<div class="row" data-id="${esc(icon.id)}" data-text="${esc(text)}" data-state="pending">
    <div class="side">${left}</div>
    <div class="arrow">&larr;</div>
    <div class="side">${iqonsTile(icon)}</div>
    <div class="info"><span class="badge consistency">consistency</span><span class="state"></span><div class="actions"><button class="btn decline" data-id="${esc(icon.id)}" title="Keep ${esc(icon.name)}">Keep ${esc(icon.name)}</button></div>${siblingStrip(group.siblings)}<div class="desc">${esc(icon.description ?? "")}</div></div>
  </div>`;
}

function consistencySections() {
  return consistencyGroups
    .map((g, n) => {
      const rows = g.items.map((it) => ({ icon: byIdAll.get(it.id), it })).filter((r) => r.icon && (!category || r.icon.category === category));
      if (!rows.length) return "";
      return `<section id="cons${n}"><h2>${esc(g.title)} <span class="count">${rows.length}</span></h2><p class="blurb">${esc(g.blurb)}</p>${rows.map((r) => consistencyRow(r.icon, r.it.options, g)).join("")}</section>`;
    })
    .join("");
}

// kind "decide": Accept sits on each Phosphor candidate, Decline in the info column.
// kind "same-name"/"mapped": one Accept + Decline for the whole row, covering every Phosphor name shown.
function row(icon, kind, names, extra = "", perTile = kind === "decide") {
  const left = names.map((n, i) => phosphorTile(perTile ? icon : null, n.name, n.note, perTile ? (i === 0 ? "best" : "alt") : "")).join("");
  const all = names.map((n) => n.name).join("|");
  const rowButtons = perTile
    ? `<button class="btn decline" data-id="${esc(icon.id)}" title="Keep ${esc(icon.name)} as its own name, no Phosphor mapping">Decline all</button>`
    : `<button class="btn accept" data-id="${esc(icon.id)}" data-ph="${esc(all)}">Accept</button><button class="btn decline" data-id="${esc(icon.id)}">Decline</button>`;
  const text = `${icon.name} ${icon.id} ${(icon.aliases ?? []).join(" ")} ${names.map((n) => n.name).join(" ")}`.toLowerCase();
  return `<div class="row" data-id="${esc(icon.id)}" data-text="${esc(text)}" data-state="pending">
    <div class="side">${left || `<div class="tile ph empty"><span class="ico none">&mdash;</span><div class="nm">No Phosphor match</div><div class="meta">new glyph: Iqon prefix?</div></div>`}</div>
    <div class="arrow">&rarr;</div>
    <div class="side">${iqonsTile(icon)}</div>
    <div class="info"><span class="badge ${kind}">${kind}</span><span class="state"></span><div class="actions">${rowButtons}</div>${extra}<div class="desc">${esc(icon.description ?? "")}</div></div>
  </div>`;
}

function buildPage() {
  const scoped = manifest.filter((i) => (!category || i.category === category) && (!onlySuggested || suggestions[i.id]) && (!onlyConsistency || consistencyIds.has(i.id)));
  const { exact, mapped, decide, spelling } = onlyConsistency ? { exact: [], mapped: [], decide: [], spelling: [] } : classify(scoped);
  const spellingIds = new Set(spelling.map(([i]) => i.id));

  const decideRows = decide.map((i) =>
    row(i, "decide", candidates(i).map((c, n) => ({ name: c.name, note: n === 0 ? `best guess, ${c.why}` : c.why })),
      spellingIds.has(i.id) ? `<div class="warn">Spelling: Phosphor would say "${esc(i.id.replace(/ise$/, "ize"))}"</div>` : ""));
  // A concept warning means the shared name may be wrong, so offer the rename candidates beside it.
  const exactRows = exact.map((i) => {
    if (!CONCEPT_NOTES[i.name]) return row(i, "same-name", [{ name: i.name }]);
    const alts = candidates(i).filter((c) => c.name !== i.name).map((c) => ({ name: c.name, note: `rename: ${c.why}` }));
    return row(i, "same-name", [{ name: i.name, note: "keep shared name" }, ...alts], `<div class="warn">${esc(CONCEPT_NOTES[i.name])}</div>`, true);
  });
  const mappedRows = mapped.map((i) => row(i, "mapped", i.replaces.map((r) => ({ name: r }))));

  const section = (id, title, blurb, rows) =>
    `<section id="${id}"><h2>${title} <span class="count">${rows.length}</span></h2><p class="blurb">${blurb}</p>${rows.join("") || '<p class="blurb">None.</p>'}</section>`;

  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>IQons vs Phosphor naming</title>
<style>
  :root { --ink:#17181c; --muted:#6b7280; --line:#e5e7eb; --bg:#fafafa; --card:#fff; --accent:#f15d22; --ok:#166534; --no:#b91c1c; }
  * { box-sizing:border-box } body { margin:0; font:14px/1.45 Inter,system-ui,sans-serif; color:var(--ink); background:var(--bg) }
  header { position:sticky; top:0; z-index:5; background:rgba(250,250,250,.94); backdrop-filter:blur(8px); border-bottom:1px solid var(--line); padding:14px 32px; display:flex; gap:20px; align-items:center; flex-wrap:wrap }
  h1 { font-size:16px; margin:0 } .sub { color:var(--muted); font-size:12px }
  .controls { display:flex; gap:8px; align-items:center; margin-left:auto }
  button.chip { height:30px; padding:0 14px; border-radius:999px; border:1px solid var(--line); background:transparent; cursor:pointer; font:inherit; color:var(--muted) }
  button.chip.on { background:var(--ink); color:#fff; border-color:var(--ink) }
  input[type=search] { height:30px; width:200px; border-radius:8px; border:1px solid var(--line); padding:0 10px; font:inherit }
  #summary { font-size:12px; color:var(--muted); white-space:nowrap } #summary b { color:var(--ink) } #saved { font-size:12px; color:var(--ok); min-width:60px }
  main { max-width:1280px; margin:0 auto; padding:8px 32px 80px }
  nav a { color:var(--muted); text-decoration:none; margin-right:14px; font-size:12px }
  h2 { font-size:15px; margin:36px 0 2px } .count { color:var(--muted); font-weight:400; margin-left:4px }
  .blurb { color:var(--muted); margin:0 0 12px; max-width:760px }
  .row { display:grid; grid-template-columns:470px 28px 190px 1fr; gap:14px; align-items:center; background:var(--card); border:1px solid var(--line); border-left:4px solid var(--line); border-radius:12px; padding:10px 14px; margin-bottom:8px }
  .row[data-state=accept] { border-left-color:var(--ok) } .row[data-state=decline] { border-left-color:var(--no) }
  body.hide-decided .row:not([data-state=pending]) { display:none } .row.hide { display:none }
  .side { display:flex; gap:8px } .arrow { color:var(--muted); font-size:18px; text-align:center }
  .tile { display:flex; flex-direction:column; align-items:center; gap:4px; padding:10px 12px; border-radius:10px; border:1px solid var(--line); min-width:150px; background:#fff }
  .tile.ph.best { border-color:#9ca3af } .tile.ph.alt { min-width:130px } .tile.iq { border-color:var(--accent); background:#fff8f4 }
  .tile.empty { border-style:dashed; color:var(--muted) }
  .ico { display:none; height:40px; width:40px; color:var(--ink) } .ico svg { width:40px; height:40px; display:block }
  .ico.none { display:flex; align-items:center; justify-content:center; font-size:22px; color:var(--muted) } .ico.missing { opacity:.4 }
  body[data-w=regular] .w-regular, body[data-w=fill] .w-fill, body[data-w=duotone] .w-duotone { display:block }
  .nm { font-weight:600; font-size:13px; word-break:break-all; text-align:center } .meta { font-size:11px; color:var(--muted); text-align:center }
  .badge { display:inline-block; font-size:11px; font-weight:600; padding:2px 8px; border-radius:999px; background:#eef2ff; color:#3730a3 }
  .badge.decide { background:#fff1e6; color:#b45309 } .badge.same-name { background:#e8f7ee; color:#166534 } .badge.mapped { background:#e0f2fe; color:#075985 }
  .badge.consistency { background:#f3e8ff; color:#6b21a8 } .sibs { display:flex; flex-wrap:wrap; gap:10px; align-items:center; margin-top:8px } .sib { display:inline-flex; flex-direction:column; align-items:center; font-size:10px; color:var(--muted); gap:2px } .sib .ico, .sib .ico svg { width:22px; height:22px }
  .state { margin-left:8px; font-size:12px; font-weight:600 } .row[data-state=accept] .state { color:var(--ok) } .row[data-state=decline] .state { color:var(--no) }
  .actions { margin-top:8px; display:flex; gap:6px }
  .btn { height:28px; padding:0 12px; border-radius:8px; border:1px solid var(--line); background:#fff; font:inherit; font-size:12px; cursor:pointer; color:var(--ink) }
  .tile .btn { margin-top:6px; width:100% } .btn:hover { border-color:#9ca3af }
  .btn.accept.on { background:var(--ok); border-color:var(--ok); color:#fff } .btn.decline.on { background:var(--no); border-color:var(--no); color:#fff }
  .desc { color:var(--muted); font-size:12px; margin-top:6px } .warn { margin-top:4px; font-size:12px; color:var(--no) }
</style></head><body data-w="regular">
<header><div><h1>IQons vs Phosphor ${phosphorVersion}: naming${category ? ` · ${esc(category)}` : ""}${onlySuggested ? " · visual matches" : ""}${onlyConsistency ? " · consistency" : ""}</h1><div class="sub">${scoped.length} icons · Phosphor on the left, IQons on the right · choices save to coverage/naming-decisions.json</div></div>
<div class="controls"><span id="summary"></span><span id="saved"></span>
<label class="sub"><input type="checkbox" id="pending"> Hide decided</label>
<input type="search" id="q" placeholder="Filter by name…">
${WEIGHTS.map((w) => `<button class="chip${w === "regular" ? " on" : ""}" data-w="${w}">${w === "regular" ? "Outline" : w === "fill" ? "Fill" : "Duo-tone"}</button>`).join("")}</div></header>
<main>
<nav>${consistencyGroups.map((g, n) => `<a href="#cons${n}">${esc(g.title.split(":")[0])}</a>`).join("")}<a href="#decide">Needs a decision (${decide.length})</a><a href="#same">Same name (${exact.length})</a><a href="#mapped">Mapped (${mapped.length})</a></nav>
${consistencySections()}
${onlyConsistency ? "" : section("decide", "Needs a decision", "Not Phosphor names and no <code>replaces</code>. <b>Accept</b> a Phosphor candidate to map the IQons icon to it (dark border = best guess), or <b>Decline all</b> to keep it as its own name.", decideRows)}
${onlyConsistency ? "" : section("same", "Shares a Phosphor name", "IQ's existing imports resolve to the IQons icon automatically. <b>Accept</b> if it is the same concept, <b>Decline</b> if not.", exactRows)}
${onlyConsistency ? "" : section("mapped", "Already mapped with <code>replaces</code>", "IQons icon stands in for the Phosphor name shown.", mappedRows)}
</main>
<script>
  let state = {};
  const rows = [...document.querySelectorAll(".row")];
  const savedEl = document.getElementById("saved");
  function render() {
    let a = 0, d = 0;
    for (const r of rows) {
      const s = state[r.dataset.id];
      r.dataset.state = s ? s.decision : "pending";
      r.querySelector(".state").textContent = s ? (s.decision === "accept" ? "Accepted" : "Declined") : "";
      if (s?.decision === "accept") a++; else if (s) d++;
      r.querySelectorAll(".btn.accept").forEach((b) => b.classList.toggle("on", s?.decision === "accept" && (b.dataset.rename ? b.dataset.rename === s.renameTo : b.dataset.ph === s.phosphor.join("|"))));
      r.querySelectorAll(".btn.decline").forEach((b) => b.classList.toggle("on", s?.decision === "decline"));
    }
    document.getElementById("summary").innerHTML = "<b>" + a + "</b> accepted · <b>" + d + "</b> declined · <b>" + (rows.length - a - d) + "</b> pending";
  }
  async function choose(id, decision, phosphor, renameTo) {
    const cur = state[id];
    const same = cur && cur.decision === decision && (decision === "decline" || (cur.phosphor.join("|") === phosphor.join("|") && (cur.renameTo ?? "") === (renameTo ?? "")));
    const res = await fetch("/api/decision", { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify(same ? { id, decision: null } : { id, decision, phosphor, renameTo }) });
    if (!res.ok) { savedEl.style.color = "#b91c1c"; savedEl.textContent = "Save failed"; return; }
    const saved = await res.json();
    if (saved.record) state[id] = saved.record; else delete state[id];
    savedEl.style.color = ""; savedEl.textContent = "Saved"; setTimeout(() => (savedEl.textContent = ""), 1200);
    render();
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".btn");
    if (!b) return;
    if (b.classList.contains("accept")) choose(b.dataset.id, "accept", b.dataset.ph ? b.dataset.ph.split("|") : [], b.dataset.rename);
    else choose(b.dataset.id, "decline", []);
  });
  document.querySelectorAll("button.chip").forEach((c) => c.onclick = () => {
    document.body.dataset.w = c.dataset.w; document.querySelectorAll("button.chip").forEach((x) => x.classList.toggle("on", x === c));
  });
  document.getElementById("pending").onchange = (e) => document.body.classList.toggle("hide-decided", e.target.checked);
  document.getElementById("q").oninput = (e) => {
    const q = e.target.value.trim().toLowerCase();
    rows.forEach((r) => r.classList.toggle("hide", !!q && !r.dataset.text.includes(q)));
  };
  fetch("/api/decisions").then((r) => r.json()).then((d) => { state = d.decisions; render(); });
</script></body></html>`;
}

// IX pick review: one row per Phosphor name IX imports that has no exact IQons icon but has look-alike candidates.
// Choices save to coverage/ix-picks.json and are not applied to any icon.
const PICKS_FILE = join(ROOT, "coverage/ix-picks.json");
const loadPicks = () => (existsSync(PICKS_FILE) ? JSON.parse(readFileSync(PICKS_FILE, "utf8")) : { phosphorVersion, picks: {} });
const savePicks = (p) => writeFileSync(PICKS_FILE, JSON.stringify({ ...p, phosphorVersion }, null, 2) + "\n");
const MAX_CANDIDATES = 4;
const pickRows = pickMode
  ? required
      .filter((r) => r.scope === "product")
      .map((r) => ({ req: r, matches: otherNameMatches(r) }))
      .filter((r) => r.matches.length)
      .sort((a, b) => (b.req.uses ?? 0) - (a.req.uses ?? 0))
  : [];
const pickRowByName = new Map(pickRows.map((r) => [r.req.name, r]));

function pickRow({ req, matches }) {
  const phosphor = req.phosphor ?? req.name.replace(/Icon$/, "");
  const svgs = phosphorSvgs(req.name);
  const left = `<div class="tile ph">
    ${svgs ? weightHtml(svgs) : `<span class="ico none">?</span>`}
    <div class="nm">${esc(req.name)}</div>
    <div class="meta">IQ uses it ${req.uses ?? 0}x</div>
  </div>`;
  const options = matches.slice(0, MAX_CANDIDATES).map(({ icon, via }, n) => `<div class="tile iq opt${n === 0 ? " first" : ""}" data-icon="${esc(icon.id)}">
    ${weightHtml(iqonsSvgs(icon))}
    <div class="nm">${esc(icon.name)}</div>
    <div class="meta">${esc(icon.category)} · matched by ${via}</div>
    <button class="btn accept" data-name="${esc(req.name)}" data-icon="${esc(icon.id)}" data-via="${via}" title="Use ${esc(icon.name)} for ${esc(req.name)}">Use this</button>
  </div>`).join("");
  const more = matches.length > MAX_CANDIDATES ? `<div class="sub">+${matches.length - MAX_CANDIDATES} weaker matches not shown</div>` : "";
  const text = `${req.name} ${phosphor} ${matches.map((m) => m.icon.name + " " + m.icon.id).join(" ")}`.toLowerCase();
  return `<div class="row prow" data-id="${esc(req.name)}" data-text="${esc(text)}" data-state="pending">
    <div class="side">${left}</div>
    <div class="arrow">&rarr;</div>
    <div class="side opts">${options}</div>
    <div class="info"><span class="state"></span><div class="actions"><button class="btn decline" data-name="${esc(req.name)}" title="None of these is the same icon">None of these</button></div>
      <div class="other"><input list="allicons" class="otherin" data-name="${esc(req.name)}" placeholder="Other icon id…"><button class="btn setother" data-name="${esc(req.name)}">Use</button></div>${more}</div>
  </div>`;
}

function buildPickPage() {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>IX: pick the icon to use</title>
<style>
  :root { --ink:#17181c; --muted:#6b7280; --line:#e5e7eb; --bg:#fafafa; --card:#fff; --accent:#f15d22; --ok:#166534; --no:#b91c1c; }
  * { box-sizing:border-box } body { margin:0; font:14px/1.45 Inter,system-ui,sans-serif; color:var(--ink); background:var(--bg) }
  header { position:sticky; top:0; z-index:5; background:rgba(250,250,250,.94); backdrop-filter:blur(8px); border-bottom:1px solid var(--line); padding:14px 32px; display:flex; gap:20px; align-items:center; flex-wrap:wrap }
  h1 { font-size:16px; margin:0 } .sub { color:var(--muted); font-size:12px }
  .controls { display:flex; gap:8px; align-items:center; margin-left:auto }
  button.chip { height:30px; padding:0 14px; border-radius:999px; border:1px solid var(--line); background:transparent; cursor:pointer; font:inherit; color:var(--muted) }
  button.chip.on { background:var(--ink); color:#fff; border-color:var(--ink) }
  input[type=search] { height:30px; width:200px; border-radius:8px; border:1px solid var(--line); padding:0 10px; font:inherit }
  #summary { font-size:12px; color:var(--muted); white-space:nowrap } #summary b { color:var(--ink) } #saved { font-size:12px; color:var(--ok); min-width:60px }
  main { max-width:1280px; margin:0 auto; padding:8px 32px 80px }
  .blurb { color:var(--muted); margin:16px 0; max-width:820px }
  .row { display:grid; grid-template-columns:170px 28px minmax(0,1fr) 210px; gap:14px; align-items:center; background:var(--card); border:1px solid var(--line); border-left:4px solid var(--line); border-radius:12px; padding:10px 14px; margin-bottom:8px }
  .row[data-state=use] { border-left-color:var(--ok) } .row[data-state=none] { border-left-color:var(--no) }
  body.hide-decided .row:not([data-state=pending]) { display:none } .row.hide { display:none }
  .side { display:flex; gap:8px; flex-wrap:wrap } .arrow { color:var(--muted); font-size:18px; text-align:center }
  .tile { display:flex; flex-direction:column; align-items:center; gap:4px; padding:10px 12px; border-radius:10px; border:1px solid var(--line); min-width:150px; background:#fff }
  .tile.iq { border-color:#d1d5db } .tile.iq.first { border-color:var(--accent); background:#fff8f4 } .tile.iq.chosen { outline:2px solid var(--ok); outline-offset:1px }
  .ico { display:none; height:40px; width:40px; color:var(--ink) } .ico svg { width:40px; height:40px; display:block }
  .ico.none { display:flex; align-items:center; justify-content:center; font-size:22px; color:var(--muted) } .ico.missing { opacity:.4 }
  body[data-w=regular] .w-regular, body[data-w=fill] .w-fill, body[data-w=duotone] .w-duotone { display:block }
  .nm { font-weight:600; font-size:13px; word-break:break-all; text-align:center } .meta { font-size:11px; color:var(--muted); text-align:center }
  .state { font-size:12px; font-weight:600 } .row[data-state=use] .state { color:var(--ok) } .row[data-state=none] .state { color:var(--no) }
  .actions { margin-top:8px; display:flex; gap:6px } .other { margin-top:8px; display:flex; gap:6px } .otherin { height:28px; width:130px; border:1px solid var(--line); border-radius:8px; padding:0 8px; font:inherit; font-size:12px }
  .btn { height:28px; padding:0 12px; border-radius:8px; border:1px solid var(--line); background:#fff; font:inherit; font-size:12px; cursor:pointer; color:var(--ink) }
  .tile .btn { margin-top:6px; width:100% } .btn:hover { border-color:#9ca3af }
  .btn.accept.on { background:var(--ok); border-color:var(--ok); color:#fff } .btn.decline.on { background:var(--no); border-color:var(--no); color:#fff }
</style></head><body data-w="regular">
<header><div><h1>IX Phosphor names with no exact IQons icon: pick the one to use</h1><div class="sub">${pickRows.length} names · Phosphor on the left, IQons candidates on the right · choices save to coverage/ix-picks.json and are not applied</div></div>
<div class="controls"><span id="summary"></span><span id="saved"></span>
<label class="sub"><input type="checkbox" id="pending"> Hide decided</label>
<input type="search" id="q" placeholder="Filter by name…">
${WEIGHTS.map((w) => `<button class="chip${w === "regular" ? " on" : ""}" data-w="${w}">${w === "regular" ? "Outline" : w === "fill" ? "Fill" : "Duo-tone"}</button>`).join("")}</div></header>
<main>
<p class="blurb">Each row is a Phosphor icon IX imports. Pick the IQons icon IX should use instead (orange border = the closest match by id, then alias, then keyword), choose <b>None of these</b> if nothing fits, or type another icon id. Most-used names come first. Click a chosen button again to clear it.</p>
${pickRows.map(pickRow).join("")}
<datalist id="allicons">${manifest.map((i) => `<option value="${esc(i.id)}">${esc(i.name)}</option>`).join("")}</datalist>
</main>
<script>
  let state = {};
  const rows = [...document.querySelectorAll(".row")];
  const savedEl = document.getElementById("saved");
  function render() {
    let u = 0, n = 0;
    for (const r of rows) {
      const s = state[r.dataset.id];
      r.dataset.state = s ? s.decision : "pending";
      const known = [...r.querySelectorAll(".opt")].some((t) => s && t.dataset.icon === s.id);
      r.querySelector(".state").textContent = !s ? "" : s.decision === "none" ? "None of these" : known ? "Using " + s.iqons : "Using " + s.iqons + " (other)";
      if (s?.decision === "use") u++; else if (s) n++;
      r.querySelectorAll(".opt").forEach((t) => { const on = s?.decision === "use" && s.id === t.dataset.icon; t.classList.toggle("chosen", on); t.querySelector(".btn").classList.toggle("on", on); });
      r.querySelector(".btn.decline").classList.toggle("on", s?.decision === "none");
    }
    document.getElementById("summary").innerHTML = "<b>" + u + "</b> chosen · <b>" + n + "</b> none · <b>" + (rows.length - u - n) + "</b> pending";
  }
  async function save(name, body) {
    const res = await fetch("/api/pick", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, ...body }) });
    if (!res.ok) { savedEl.style.color = "#b91c1c"; savedEl.textContent = (await res.json().catch(() => ({}))).error || "Save failed"; return; }
    const saved = await res.json();
    if (saved.record) state[name] = saved.record; else delete state[name];
    savedEl.style.color = ""; savedEl.textContent = "Saved"; setTimeout(() => (savedEl.textContent = ""), 1200);
    render();
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".btn");
    if (!b) return;
    const name = b.dataset.name, cur = state[name];
    if (b.classList.contains("decline")) return save(name, cur?.decision === "none" ? { clear: true } : { none: true });
    if (b.classList.contains("setother")) {
      const id = b.parentElement.querySelector(".otherin").value.trim();
      return id ? save(name, { icon: id, via: "other" }) : undefined;
    }
    save(name, cur?.decision === "use" && cur.id === b.dataset.icon ? { clear: true } : { icon: b.dataset.icon, via: b.dataset.via });
  });
  document.querySelectorAll("button.chip").forEach((c) => c.onclick = () => {
    document.body.dataset.w = c.dataset.w; document.querySelectorAll("button.chip").forEach((x) => x.classList.toggle("on", x === c));
  });
  document.getElementById("pending").onchange = (e) => document.body.classList.toggle("hide-decided", e.target.checked);
  document.getElementById("q").oninput = (e) => {
    const q = e.target.value.trim().toLowerCase();
    rows.forEach((r) => r.classList.toggle("hide", !!q && !r.dataset.text.includes(q)));
  };
  fetch("/api/picks").then((r) => r.json()).then((d) => { state = d.picks; render(); });
</script></body></html>`;
}

const byId = new Map(manifest.map((i) => [i.id, i]));
const json = (res, code, body) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(body)); };

const server = createServer((req, res) => {
  const host = req.headers.host ?? "";
  if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host)) { res.writeHead(403).end(); return; }
  const { pathname } = new URL(req.url, "http://localhost");

  if (req.method === "GET" && pathname === "/") {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    res.end(pickMode ? buildPickPage() : buildPage());
  } else if (pickMode && req.method === "GET" && pathname === "/api/picks") {
    json(res, 200, loadPicks());
  } else if (pickMode && req.method === "POST" && pathname === "/api/pick") {
    let body = "";
    req.on("data", (c) => { body += c; if (body.length > 10_000) req.destroy(); });
    req.on("end", () => {
      let msg;
      try { msg = JSON.parse(body); } catch { return json(res, 400, { error: "bad json" }); }
      const row = pickRowByName.get(msg.name);
      if (!row) return json(res, 400, { error: "unknown Phosphor name" });
      const store = loadPicks();
      if (msg.clear === true) {
        delete store.picks[msg.name];
        savePicks(store);
        return json(res, 200, { record: null });
      }
      const base = { phosphor: msg.name, uses: row.req.uses ?? 0 };
      let record;
      if (msg.none === true) record = { decision: "none", ...base };
      else {
        const icon = byId.get(msg.icon);
        if (!icon) return json(res, 400, { error: `no IQons icon with id "${String(msg.icon).slice(0, 60)}"` });
        const shown = row.matches.find((m) => m.icon.id === icon.id);
        record = { decision: "use", id: icon.id, iqons: icon.name, category: icon.category, via: shown?.via ?? "other", ...base };
      }
      store.picks[msg.name] = record;
      savePicks(store);
      json(res, 200, { record });
    });
  } else if (req.method === "GET" && pathname === "/api/decisions") {
    json(res, 200, loadDecisions());
  } else if (req.method === "POST" && pathname === "/api/decision") {
    let body = "";
    req.on("data", (c) => { body += c; if (body.length > 10_000) req.destroy(); });
    req.on("end", () => {
      let msg;
      try { msg = JSON.parse(body); } catch { return json(res, 400, { error: "bad json" }); }
      const icon = byId.get(msg.id);
      if (!icon) return json(res, 400, { error: "unknown icon" });
      const store = loadDecisions();
      if (msg.decision === null) {
        delete store.decisions[icon.id];
        saveDecisions(store);
        return json(res, 200, { record: null });
      }
      if (msg.decision !== "accept" && msg.decision !== "decline") return json(res, 400, { error: "bad decision" });
      const phosphor = msg.decision === "accept" ? (Array.isArray(msg.phosphor) ? msg.phosphor : []) : [];
      const renameTo = msg.decision === "accept" && typeof msg.renameTo === "string" ? msg.renameTo : undefined;
      if (renameTo !== undefined && (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(renameTo) || (byId.has(renameTo) && renameTo !== icon.id) || !consistencyIds.has(icon.id))) return json(res, 400, { error: "bad rename" });
      if (msg.decision === "accept" && ((!phosphor.length && renameTo === undefined) || !phosphor.every((n) => PHOSPHOR.has(n)))) return json(res, 400, { error: "unknown Phosphor name" });
      const kind = classify([icon]);
      const record = {
        decision: msg.decision,
        phosphor,
        iqons: icon.name,
        category: icon.category,
        kind: renameTo !== undefined ? "consistency" : kind.exact.length ? "same-name" : kind.mapped.length ? "mapped" : "decide",
        ...(renameTo !== undefined ? { renameTo } : {}),
      };
      store.decisions[icon.id] = record;
      saveDecisions(store);
      json(res, 200, { record });
    });
  } else {
    res.writeHead(404).end();
  }
});

server.on("error", (e) => {
  console.error(e.code === "EADDRINUSE" ? `Port ${port} is already in use (is the review page already running?). Try --port.` : e.message);
  process.exit(1);
});
server.listen(port, "127.0.0.1", () => {
  const url = `http://localhost:${port}/`;
  console.log(`${pickMode ? "IX pick review" : "Naming review"} running at ${url}\nChoices save to ${pickMode ? "coverage/ix-picks.json" : "coverage/naming-decisions.json"}. Ctrl+C to stop.`);
  if (args.includes("--open")) spawn("cmd", ["/c", "start", "", "chrome", url], { detached: true, stdio: "ignore" }).unref();
});
