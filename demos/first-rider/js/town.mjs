// Seven towns, one field: what the weather does to each of them.
import { TAU, glow, line, disc, wob } from "./draw.mjs";
const GREY = ["", "rgba(150,190,190,.10)", "rgba(30,60,110,.22)", "rgba(150,90,30,.10)", "rgba(70,50,90,.26)", "rgba(170,190,230,.12)", "rgba(20,10,50,.18)"];
export function behind(c, night, t) { // in the sky, before the rides are drawn
  if (night === 6) {
    glow(c, 930, 190, 360, "240,236,200", 0.55); disc(c, 930, 190, 128, "#f3ecc8", 0); for (const [x, y, r] of [[890, 150, 22], [965, 225, 30], [960, 130, 12], [900, 235, 13]]) disc(c, x, y, r, "rgba(190,180,140,.35)", 0);
    const s = (t * 0.17) % 1; if (s < 0.12) { const k = s / 0.12, x = 180 + k * 420, y = 60 + k * 130; line(c, [[x, y], [x - 90, y - 28]], `rgba(255,250,220,${1 - k})`, 3); }
  }
  if (night === 4) { glow(c, 850, 150, 230, "240,170,120", 0.45); disc(c, 850, 150, 60, "#e6b083", 0); for (const [x, y, r] of [[832, 132, 11], [872, 160, 15], [866, 124, 6], [838, 172, 7]]) disc(c, x, y, r, "rgba(150,90,60,.3)", 0); }
  if (night === 5) glow(c, 640, 120, 60 + wob(t, 0.4) * 6, "255,250,230", 1); // one star
}
export function weather(c, night, t) { // over everything
  if (GREY[night]) { c.fillStyle = GREY[night]; c.fillRect(0, 0, 1280, 720); }
  if (night === 1 || night === 4) for (let i = 0; i < 9; i++) { const x = ((i * 233 + t * (14 + (i % 3) * 7)) % 1900) - 300; glow(c, x, (night === 1 ? 640 : 560) + ((i * 47) % 70), 260, night === 1 ? "170,205,205" : "150,135,170", 0.3); }
  if (night === 2) {
    for (let i = 0; i < 130; i++) { const x = ((i * 577.3 + t * 150) % 1400) - 60, y = ((i * i * 41.7 + t * 900) % 820) - 50; line(c, [[x, y], [x - 5, y + 24]], "rgba(180,215,235,.42)", 1.7); }
    for (let i = 0; i < 16; i++) { const k = (t * 1.1 + i * 0.37) % 1; c.beginPath(); c.ellipse((i * 311) % 1280, 600 + ((i * 53) % 110), 4 + k * 20, 1.5 + k * 6, 0, 0, TAU); c.strokeStyle = `rgba(190,220,235,${0.5 * (1 - k)})`; c.lineWidth = 1.8; c.stroke(); }
  }
  if (night === 3) for (let i = 0; i < 26; i++) { const x = ((i * 397 + t * (190 + (i % 5) * 34)) % 1420) - 70, y = 120 + ((i * 89) % 540) + wob(t, 0.5, i) * 38; c.save(); c.translate(x, y); c.rotate(t * 3 + i); c.beginPath(); c.ellipse(0, 0, 8, 3.6, 0, 0, TAU); c.fillStyle = ["#c97a2c", "#a8442f", "#d9a441"][i % 3]; c.fill(); c.strokeStyle = "#1c1412"; c.lineWidth = 1.5; c.stroke(); c.restore(); }
  if (night === 5) for (let i = 0; i < 90; i++) { const x = ((i * 577.3 + wob(t, 0.2, i) * 30 + t * 14) % 1340) - 30, y = ((i * i * 31.7 + t * (38 + (i % 4) * 12)) % 780) - 30; c.beginPath(); c.arc(x, y, 1.8 + (i % 3), 0, TAU); c.fillStyle = "rgba(240,244,255,.8)"; c.fill(); }
}
