import { create, step, restart, keyboardBank, DT, DUSK, GATE, target, distance } from "./sim.js";
import { renderer } from "./render.js";
import { controlLayout } from "./layout.js";
import { heightCue } from "./pointer.js";
const $ = (q) => document.querySelector(q);
const s = create();
const draw = renderer($("canvas"), s);
const touch = matchMedia("(pointer:coarse)").matches;
let mode = "title",
  stick = null,
  keyBank = 0,
  bank = 0,
  pitch = 0,
  toast = "",
  until = 0;
const keys = new Set();
function duskHint() {
  if (!s.carrying) return "Fly through a golden tree to collect a seed";
  if (target(s).y - s.y >= GATE)
    return "Circle below the ring for lift, then line up again";
  return "Follow the pointer and cross the golden ring";
}
function screen(next) {
  mode = next;
  const [title, hint, action] = {
    title: [
      "SKY<strong>SEED</strong>",
      "Carry seeds through golden rings before dusk",
      "Take flight",
    ],
    pause: ["PAUSED", "Catch mint currents to gain altitude", "Resume"],
    win: ["IN BLOOM", "All five islands are alive again", "Fly again"],
    dusk: ["DUSK", mode === "dusk" ? duskHint() : "", "Fly again"],
    crash: [
      "CLOUD FALL",
      "Dive less steeply and seek mint currents",
      "Fly again",
    ],
    flight: ["", "", ""],
  }[mode];
  $("h1").innerHTML = title;
  $("p").textContent = hint;
  $("footer").innerHTML = action
    ? "<strong>" +
      (touch
        ? "TAP"
        : mode === "title"
        ? "ANY KEY"
        : mode === "pause"
        ? "P"
        : "R") +
      "  ·  " +
      action.toUpperCase() +
      "</strong>" +
      (mode === "title"
        ? touch
          ? "Drag to bank and pitch"
          : "← → Bank　 ↑ ↓ Pitch　 WASD　 P Pause　 R Retry"
        : "")
    : "";
  $("#pause").textContent = mode === "pause" ? "▶" : "Ⅱ";
}
function reset() {
  restart(s);
  keyBank = 0;
  until = 0;
  screen("flight");
}
function pause() {
  if (mode === "flight") screen("pause");
  else if (mode === "pause" || mode === "title") screen("flight");
}
function start() {
  if (mode === "title" || mode === "pause") screen("flight");
  else if (mode !== "flight") reset();
}
addEventListener("keydown", (e) => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === "r") reset();
  else if (k === "p") pause();
  else if (mode === "title") start();
  keys.add(k);
});
addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
$("#restart").onpointerdown = reset;
$("#pause").onpointerdown = pause;
$("canvas").onpointerdown = start;
function layout() {
  for (const [id, { x, y, size }] of Object.entries(
    controlLayout(innerWidth, innerHeight)
  )) {
    Object.assign($("#" + id).style, {
      left: x + "px",
      top: y + "px",
      width: size + "px",
      height: size + "px",
    });
  }
}
layout();
addEventListener("resize", layout);
const pad = $("#stick");
function move(e) {
  if (stick !== e.pointerId) return;
  const { x, y, width } = pad.getBoundingClientRect();
  const dx = e.clientX - x - width / 2,
    dy = e.clientY - y - width / 2;
  const scale = Math.max(width * 0.3, Math.hypot(dx, dy));
  bank = dx / scale;
  pitch = -dy / scale;
  $("#stick span").style.transform =
    "translate(" + bank * width * 0.3 + "px," + -pitch * width * 0.3 + "px)";
}
pad.onpointerdown = (e) => {
  start();
  stick = e.pointerId;
  pad.setPointerCapture(stick);
  move(e);
};
pad.onpointermove = move;
function release() {
  stick = null;
  bank = pitch = 0;
  $("#stick span").style.transform = "";
}
pad.onlostpointercapture = release;
addEventListener("blur", () => {
  keys.clear();
  keyBank = 0;
  release();
  if (mode === "flight") pause();
});
function flightNotice(p) {
  if (mode !== "flight" || !p) return "";
  if (s.lift) return "↑  Thermal lift";
  const low = p.y - s.y >= GATE;
  if (s.ridge)
    return low ? "↑  Ridge lift · Keep circling" : "↑  Ridge lift · Line up again";
  if (s.carrying && low && s.speed < 12) return "Circle below the ring for lift";
  return s.ticks < until ? toast : "";
}
function hud(p, v) {
  const sec = Math.ceil(DUSK - s.ticks * DT);
  $("#alt").textContent = Math.round(s.y) + " m";
  $("em").style.width = s.y / 1.25 + "%";
  $("#speed").textContent = Math.round(s.speed) + " m/s";
  $("#seeds").textContent = Number(s.carrying);
  $("#count").textContent = s.revived + " / 5";
  $("#time").textContent =
    Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
  $("#notice").textContent = flightNotice(p);
  const tag = $("#pointer");
  if (!p || mode !== "flight") {
    tag.textContent = "";
    return;
  }
  const angle = Math.atan2(p.x - s.x, p.z - s.z) - s.heading;
  const offset = Math.sin(angle);
  const side = offset > 0 ? 1 : -1;
  const edge = v.behind || Math.abs(v.x) > 0.8;
  // Use bearing for the steering cue. Perspective amplifies small errors
  // on narrow screens and makes a late pilot overcorrect on every turn.
  const x = edge ? side : offset;
  const y = edge ? 0.45 : 0.5 - v.y * 0.5 - 0.13;
  tag.textContent =
    (edge && side < 0 ? "◀  " : "") +
    (s.carrying ? "Ring" : "Tree") +
    "  " +
    Math.round(distance(s, p)) +
    "m" +
    heightCue(s.carrying, p.y - s.y) +
    (edge && side > 0 ? "  ▶" : "");
  const margin = tag.offsetWidth / 2 + 9;
  tag.style.left =
    Math.max(
      margin,
      Math.min(innerWidth - margin, innerWidth * (0.5 + 0.5 * x))
    ) + "px";
  tag.style.top =
    Math.max(87, Math.min(innerHeight * 0.76, innerHeight * y)) + "px";
}
const held = (a, b) => Number(keys.has(a) || keys.has(b));
let last = performance.now(),
  acc = 0;
function frame(now) {
  acc += Math.min(0.25, (now - last) / 1000);
  last = now;
  while (acc >= DT) {
    acc -= DT;
    if (mode === "win") step(s);
    if (mode !== "flight") continue;
    const seed = s.carrying;
    const direction = held("arrowright", "d") - held("arrowleft", "a");
    keyBank = keyboardBank(keyBank, direction);
    step(
      s,
      bank + keyBank,
      pitch + held("arrowup", "w") - held("arrowdown", "s")
    );
    if (seed !== s.carrying) {
      toast = seed ? "Island revived  ·  New thermal" : "Seed collected";
      until = s.ticks + 130;
    }
    if (s.phase !== "flight") screen(s.phase);
  }
  const p = target(s);
  hud(p, draw(s, p, mode === "title" ? now / 1000 : s.ticks * DT));
  requestAnimationFrame(frame);
}
screen("title");
window.skyseed = () => ({
  mode,
  x: s.x,
  z: s.z,
  y: s.y,
  ticks: s.ticks,
  revived: s.revived,
  lift: s.lift,
});
requestAnimationFrame(frame);
