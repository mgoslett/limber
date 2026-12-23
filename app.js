"use strict";
// top/bottom: colours at the clip's edges, so the area around the clip blends in
const EXERCISES = [
  { name: "Cat-cow", clip: "cat-cow-7531372.mp4", secs: 40, bg: "linear-gradient(#b8b3ae 35%, #9ea0a4 65%)",
    cue: "Round your back up, then let it dip. Move with your breath." },
  { name: "Low lunge, arms up", clip: "low-lunge-arms-up-4536527.mp4", secs: 30, sides: true, hold: true, zoom: 1.3, bg: "linear-gradient(#c7beb6 35%, #b8a89d 65%)",
    cue: "Sink your hips forward, reach up and hold." },
  { name: "Bridge", clip: "bridge-6525487.mp4", secs: 40, bg: "linear-gradient(#e6e9e3 35%, #f7f6f4 65%)",
    cue: "Push through your heels, lift your hips, lower slowly. No band needed." },
];
const CLIP_CACHE = "limber-clips";
const SPEED = Number(new URLSearchParams(location.search).get("speed")) || 1; // testing only
const $ = id => document.getElementById(id);

// Each step is either "ready" (get into position) or "work"
const STEPS = EXERCISES.flatMap((ex, i) => (ex.sides ? [1, 2] : [0]).flatMap(side => [
  { ex, side, type: "ready", secs: side === 2 ? 6 : i === 0 ? 5 : 8 },
  { ex, side, type: "work", secs: ex.secs },
]));
const TURNS = STEPS.filter(s => s.type === "work");

/* ---------- clips: saved on the device, played from there ---------- */
const urls = {}, fromDevice = new Set();
async function loadClip(ex) {
  const url = new URL("clips/" + ex.clip, location.href).href;
  let res, cache;
  try { cache = await caches.open(CLIP_CACHE); res = await cache.match(url); } catch {}
  if (!res) {
    res = await fetch(url);
    if (!res.ok) throw new Error(ex.clip + " " + res.status);
    if (cache) { try { await cache.put(url, res.clone()); if (await cache.match(url)) fromDevice.add(ex.clip); } catch {} }
  } else fromDevice.add(ex.clip);
  urls[ex.clip] = URL.createObjectURL(new Blob([await res.arrayBuffer()], { type: "video/mp4" }));
}
// True once the app's own files are stored too, so it can open with no connection
async function appSaved() {
  if (!("serviceWorker" in navigator)) return false;
  const wait = new Promise(r => setTimeout(() => r(false), 5000));
  return Promise.race([navigator.serviceWorker.ready.then(() => true), wait]);
}
let offlineReady = false;
async function prepare() {
  $("start").disabled = true;
  $("start").textContent = "Start";
  $("saved").textContent = "Saving clips to this device…";
  try {
    await Promise.all(EXERCISES.filter(e => !urls[e.clip]).map(loadClip));
    $("start").disabled = false;
    offlineReady = fromDevice.size === EXERCISES.length && await appSaved();
    $("saved").textContent = offlineReady ? "Saved on this device. Works offline." : "Ready, but not saved for offline use.";
  } catch {
    $("saved").textContent = "Some clips didn't load. Check your connection, then try again.";
    $("start").textContent = "Try again";
    $("start").disabled = false;
  }
}

/* ---------- sound ---------- */
let audio;
function unlockSound() {
  try {
    if (navigator.audioSession) navigator.audioSession.type = "transient"; // play over music or a podcast
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
  } catch {}
}
function tone(freq, len = 0.12, vol = 0.25) {
  if (!audio) return;
  if (audio.state !== "running") audio.resume();
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(g).connect(audio.destination);
  o.start(t); o.stop(t + len);
}

/* ---------- keep the screen awake ---------- */
let lock = null, wake = "Not supported";
async function stayAwake() {
  if (!("wakeLock" in navigator)) return;
  try { lock = await navigator.wakeLock.request("screen"); wake = "Yes"; }
  catch { if (wake !== "Yes") wake = "Refused"; }
}
function letSleep() { lock?.release().catch(() => {}); lock = null; }

/* ---------- session ---------- */
const vids = [...document.querySelectorAll("#stage video")];
let step = 0, left = 0, paused = false, running = false, last = 0, lastWhole = 0, skipped = 0, shown = 0;

function show(id) { for (const s of ["home", "session", "done"]) $(s).hidden = s !== id; }

function playClip(s) {
  const key = s.ex.clip + s.side;
  let v = vids[shown];
  if (v.dataset.key !== key) {
    v.pause(); v.classList.remove("on");
    shown = 1 - shown; v = vids[shown];
    v.dataset.key = key;
    v.src = urls[s.ex.clip];
    v.classList.toggle("flip", s.side === 2);
    v.style.setProperty("--z", s.ex.zoom || 1);
    v.classList.add("on");
    $("stage").style.background = s.ex.bg;
  } else if (s.ex.hold) v.currentTime = 0;
  v.loop = !s.ex.hold;
  if (!paused) v.play().catch(() => {});
}
function enter(i) {
  step = i;
  const s = STEPS[i], n = STEPS.slice(i + 1).find(x => x.type === "work" && x !== s);
  left = s.secs; lastWhole = Math.ceil(left);
  const side = s.side ? (s.side === 1 ? "First side" : "Other side") : "";
  $("phase").textContent = s.type === "ready" ? (s.side === 2 ? "Swap sides" : "Get ready") : side || "Go";
  $("name").textContent = s.ex.name;
  $("cue").textContent = s.ex.cue;
  $("next").textContent = s.type === "ready" ? s.ex.secs + " seconds" + (side ? ", " + side.toLowerCase() : "")
    : n ? "Next: " + (n.ex === s.ex ? "other side" : n.ex.name) : "Last one";
  playClip(s); draw();
}
function draw() {
  $("time").textContent = Math.ceil(left);
  const s = STEPS[step], now = TURNS.indexOf(s.type === "work" ? s : STEPS[step + 1]);
  [...$("bars").children].forEach((b, i) =>
    b.style.setProperty("--p", i < now ? 1 : i > now || s.type === "ready" ? 0 : 1 - left / s.secs));
}
function advance() {
  if (step + 1 >= STEPS.length) return finish();
  const s = STEPS[step + 1];
  if (s.type === "work") tone(880, 0.35); else tone(523, 0.45);
  enter(step + 1);
}
function tick(t) {
  if (!running) return;
  if (!paused) {
    left -= Math.min((t - last) / 1000, 1) * SPEED;
    if (left <= 0) advance();
    else {
      const w = Math.ceil(left);
      if (w !== lastWhole) { lastWhole = w; if (w <= 3) tone(660, 0.08, 0.15); }
      draw();
    }
  }
  last = t;
  if (running) requestAnimationFrame(tick);
}
function setPaused(p) {
  paused = p;
  $("pause").textContent = p ? "Resume" : "Pause";
  const v = vids[shown];
  if (p) v.pause(); else if (!v.ended) v.play().catch(() => {});
}
function start() {
  unlockSound(); stayAwake();
  skipped = 0; running = true; setPaused(false);
  $("bars").replaceChildren(...TURNS.map(() => document.createElement("i")));
  show("session"); enter(0); tone(523, 0.3);
  last = performance.now(); requestAnimationFrame(tick);
}
function stop() { running = false; vids.forEach(v => v.pause()); letSleep(); }
function finish() {
  stop();
  tone(523, 0.3); setTimeout(() => tone(784, 0.5), 200);
  $("doneTitle").textContent = skipped ? "Finished" : "All three done";
  const installed = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  $("report").replaceChildren(...Object.entries({
    "Clips saved for offline": `${fromDevice.size} of ${EXERCISES.length}`,
    "Works offline": offlineReady ? "Yes" : "No",
    "Kept the screen awake": wake,
    "Opened from the home screen": installed ? "Yes" : "No",
    "Connection": navigator.onLine ? "Online" : "Offline",
  }).map(([k, v]) => { const d = document.createElement("div"), a = document.createElement("dt"), b = document.createElement("dd"); a.textContent = k; b.textContent = v; d.append(a, b); return d; }));
  show("done");
}
$("start").onclick = () => $("start").textContent === "Try again" ? prepare() : start();
$("pause").onclick = () => { unlockSound(); setPaused(!paused); };
$("skip").onclick = () => { skipped++; const i = STEPS.findIndex((s, k) => k > step && s.type === "ready"); i < 0 ? finish() : enter(i); };
$("back").onclick = () => { // restart this turn, or go to the one before if it has only just begun
  const mine = STEPS[step].type === "ready" ? step : step - 1;
  enter(STEPS[step].type === "ready" ? Math.max(0, mine - 2) : mine);
};
$("quit").onclick = () => { stop(); show("home"); };
$("again").onclick = () => show("home");
document.addEventListener("visibilitychange", () => {
  if (!running) return;
  if (document.hidden) setPaused(true); else stayAwake();
});

$("list").replaceChildren(...EXERCISES.map(e => { const li = document.createElement("li"), s = document.createElement("span");
  s.textContent = e.secs + " seconds" + (e.sides ? " each side" : ""); li.append(e.name, s); return li; }));
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
navigator.storage?.persist?.().catch(() => {});
prepare();
