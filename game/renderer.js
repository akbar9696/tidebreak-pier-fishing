// renderer.js — sky, water, pier and the fisherman. Mood first, interface second.

import { TIMES } from "./spots.js";

export const W = 1280, H = 800, HORIZON = 438;
export const ANGLER = { x: 238, deckY: 592 };

function lerp(a, b, t) { return a + (b - a) * t; }
function mixHex(c1, c2, t) {
  const p = c => c.startsWith("rgb") ? c.match(/\d+/g).map(Number) :
    [parseInt(c.slice(1,3),16), parseInt(c.slice(3,5),16), parseInt(c.slice(5,7),16)];
  const [a, b] = [p(c1), p(c2)];
  return `rgb(${a.map((v,i)=>Math.round(lerp(v,b[i],t))).join(",")})`;
}
// Smooth palette between time bands so the day visibly turns.
export function palette(hour) {
  const stops = [[6,0],[9,0],[11,1],[16,1],[18.2,2],[19.6,2],[20.6,3],[22,3]];
  let a = stops[0], b = stops[stops.length-1];
  for (let i = 0; i < stops.length - 1; i++)
    if (hour >= stops[i][0] && hour <= stops[i+1][0]) { a = stops[i]; b = stops[i+1]; break; }
  const t = b[0] === a[0] ? 0 : (hour - a[0]) / (b[0] - a[0]);
  const A = TIMES[a[1]], B = TIMES[b[1]];
  return {
    sky: A.sky.map((c,i) => mixHex(c, B.sky[i], t)),
    water: A.water.map((c,i) => mixHex(c, B.water[i], t)),
    sun: [lerp(A.sun[0],B.sun[0],t), lerp(A.sun[1],B.sun[1],t)],
    sunCol: mixHex(A.sunCol, B.sunCol, t), moon: t > 0.5 ? B.moon : A.moon,
    light: lerp(A.light, B.light, t),
  };
}

export function drawScene(ctx, state, now) {
  const pal = palette(state.hour), spot = state.spotDef;
  // sky
  const sky = ctx.createLinearGradient(0, 0, 0, HORIZON);
  sky.addColorStop(0, pal.sky[0]); sky.addColorStop(0.62, pal.sky[1]); sky.addColorStop(1, pal.sky[2]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, HORIZON + 2);
  // stars at night
  if (pal.light < 0.75) {
    ctx.fillStyle = `rgba(255,255,240,${(0.75 - pal.light) * 2.4})`;
    for (let i = 0; i < 90; i++) {
      const x = (i * 173.3) % W, y = (i * 97.7) % 300;
      ctx.fillRect(x, y, i % 5 === 0 ? 2.4 : 1.4, i % 5 === 0 ? 2.4 : 1.4);
    }
  }
  // sun / moon with halo
  const sx = pal.sun[0] * W, sy = pal.sun[1] * HORIZON;
  const halo = ctx.createRadialGradient(sx, sy, 4, sx, sy, 190);
  halo.addColorStop(0, pal.moon ? "rgba(220,235,255,.5)" : "rgba(255,205,130,.75)");
  halo.addColorStop(1, "rgba(255,205,130,0)");
  ctx.fillStyle = halo; ctx.fillRect(sx - 200, sy - 200, 400, 400);
  ctx.fillStyle = pal.sunCol;
  ctx.beginPath(); ctx.arc(sx, sy, pal.moon ? 30 : 42, 0, 7); ctx.fill();
  if (pal.moon) { ctx.fillStyle = "rgba(180,195,205,.55)";
    for (const [dx,dy,r] of [[-9,-6,7],[10,8,5],[4,-14,4]]) { ctx.beginPath(); ctx.arc(sx+dx, sy+dy, r, 0, 7); ctx.fill(); } }
  // clouds drifting
  ctx.fillStyle = pal.light > 0.9 ? "rgba(255,255,255,.82)" : "rgba(255,220,200,.5)";
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + now * (4 + i)) % (W + 260)) - 130, cy = 52 + (i * 47) % 170, s = 0.7 + (i % 3) * 0.35;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74*s, 19*s, 0, 0, 7); ctx.ellipse(cx+44*s, cy+5*s, 52*s, 15*s, 0, 0, 7);
    ctx.ellipse(cx-48*s, cy+6*s, 46*s, 13*s, 0, 0, 7); ctx.fill();
  }
  // far hills + lighthouse silhouette
  ctx.fillStyle = mixHex(pal.sky[0], "#10222e", 0.55);
  ctx.beginPath(); ctx.moveTo(0, HORIZON);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, HORIZON - 26 - 44 * Math.abs(Math.sin(x * 0.004 + 1.2)) - 18 * Math.sin(x * 0.011));
  ctx.lineTo(W, HORIZON); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(16,34,46,.9)";
  ctx.fillRect(1052, HORIZON - 118, 17, 118); ctx.fillRect(1047, HORIZON - 132, 27, 16);
  if (pal.light < 0.9) { // lighthouse beam after dark
    const beam = ctx.createLinearGradient(1060, HORIZON - 124, 700, HORIZON - 60);
    beam.addColorStop(0, "rgba(255,240,180,.4)"); beam.addColorStop(1, "rgba(255,240,180,0)");
    ctx.fillStyle = beam;
    ctx.beginPath(); ctx.moveTo(1060, HORIZON - 130); ctx.lineTo(680, HORIZON - 96);
    ctx.lineTo(700, HORIZON - 30); ctx.lineTo(1060, HORIZON - 116); ctx.closePath(); ctx.fill();
  }
  // gulls
  ctx.strokeStyle = "rgba(20,40,50,.75)"; ctx.lineWidth = 2.4; ctx.lineCap = "round";
  for (let i = 0; i < 5; i++) {
    const gx = ((i * 311 + now * 17) % (W + 120)) - 60, gy = 96 + (i * 53) % 150 + Math.sin(now * 1.3 + i) * 7;
    const flap = Math.sin(now * 6 + i * 2) * 6;
    ctx.beginPath(); ctx.moveTo(gx - 13, gy + flap); ctx.quadraticCurveTo(gx - 4, gy - 5, gx, gy);
    ctx.quadraticCurveTo(gx + 4, gy - 5, gx + 13, gy + flap); ctx.stroke();
  }
  // water
  const wat = ctx.createLinearGradient(0, HORIZON, 0, H);
  wat.addColorStop(0, pal.water[0]); wat.addColorStop(1, pal.water[1]);
  ctx.fillStyle = wat; ctx.fillRect(0, HORIZON, W, H - HORIZON);
  // sun glitter path
  for (let i = 0; i < 130; i++) {
    const y = HORIZON + 8 + ((i * 61.7) % (H - HORIZON - 16));
    const spread = 26 + (y - HORIZON) * 0.55;
    const x = sx + Math.sin(i * 12.9898) * spread + Math.sin(now * 1.7 + i) * 7;
    const wdt = 8 + ((i * 37) % 30) * (0.4 + (y - HORIZON) / 300);
    ctx.fillStyle = pal.moon ? "rgba(220,238,255,.34)" : `rgba(255,${190 + (i % 40)},120,${0.16 + (i % 5) * 0.07})`;
    ctx.fillRect(x - wdt / 2, y, wdt, 2.6);
  }
  // moving wavelets
  ctx.strokeStyle = "rgba(255,255,255,.16)"; ctx.lineWidth = 2;
  for (let row = 0; row < 9; row++) {
    const y = HORIZON + 26 + row * 38;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 26)
      ctx.lineTo(x, y + Math.sin(x * 0.02 + now * (1.1 + row * 0.13) + row * 2) * 3.2);
    ctx.stroke();
  }
  if (spot.reeds) drawReeds(ctx, now, pal);
  if (spot.mangrove) drawMangrove(ctx, pal);
  drawPier(ctx, pal, now);
  return pal;
}

function drawReeds(ctx, now, pal) {
  for (let i = 0; i < 64; i++) {
    const x = 420 + ((i * 149.3) % 820), base = HORIZON + 66 + ((i * 83.7) % 240);
    const hgt = 90 + (i % 7) * 22, sway = Math.sin(now * 1.2 + i) * 7;
    ctx.strokeStyle = i % 3 ? "rgba(52,96,52,.9)" : "rgba(84,124,58,.9)";
    ctx.lineWidth = 3.4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x, base);
    ctx.quadraticCurveTo(x + sway * 0.4, base - hgt * 0.6, x + sway, base - hgt); ctx.stroke();
    if (i % 4 === 0) { ctx.fillStyle = "#6e4a26";
      ctx.beginPath(); ctx.ellipse(x + sway, base - hgt - 12, 5, 17, sway * 0.02, 0, 7); ctx.fill(); }
  }
}
function drawMangrove(ctx, pal) {
  ctx.fillStyle = "rgba(18,44,34,.92)";
  for (const bx of [880, 1010, 1150]) {
    ctx.beginPath(); ctx.ellipse(bx, HORIZON - 92, 128, 74, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(24,36,28,.95)"; ctx.lineWidth = 9; ctx.lineCap = "round";
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(bx + i * 12, HORIZON - 40);
      ctx.quadraticCurveTo(bx + i * 38, HORIZON + 46, bx + i * 54, HORIZON + 128); ctx.stroke();
    }
  }
  // fireflies in the shade
  ctx.fillStyle = "rgba(255,240,160,.85)";
  for (let i = 0; i < 16; i++) {
    const x = 820 + ((i * 97.3) % 420), y = HORIZON - 60 + ((i * 61.7) % 190);
    if (Math.sin(performance.now() * 0.002 + i * 2.4) > 0.25) { ctx.beginPath(); ctx.arc(x, y, 2.4, 0, 7); ctx.fill(); }
  }
}

function drawPier(ctx, pal, now) {
  const deckY = ANGLER.deckY;
  // piles
  ctx.fillStyle = "#4a3520";
  for (const x of [26, 120, 214, 308, 388]) {
    ctx.fillRect(x, deckY + 6, 17, H - deckY);
    ctx.fillStyle = "rgba(255,255,255,.13)"; ctx.fillRect(x, deckY + 6, 4, H - deckY);
    ctx.fillStyle = "#4a3520";
  }
  // deck planks in perspective
  const deck = ctx.createLinearGradient(0, deckY - 14, 0, deckY + 26);
  deck.addColorStop(0, "#9a6b3e"); deck.addColorStop(1, "#6e4a26");
  ctx.fillStyle = deck;
  ctx.beginPath(); ctx.moveTo(0, deckY + 22); ctx.lineTo(438, deckY + 8);
  ctx.lineTo(452, deckY - 16); ctx.lineTo(0, deckY - 20); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(50,30,12,.55)"; ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const x = i * 52;
    ctx.beginPath(); ctx.moveTo(x, deckY - 19 + i * 0.5); ctx.lineTo(x + 12, deckY + 21 - i * 1.4); ctx.stroke();
  }
  ctx.strokeStyle = "rgba(255,230,190,.25)";
  ctx.beginPath(); ctx.moveTo(0, deckY - 20); ctx.lineTo(452, deckY - 16); ctx.stroke();
  // crate, bucket, lantern
  ctx.fillStyle = "#7a5630"; ctx.fillRect(56, deckY - 62, 58, 44);
  ctx.strokeStyle = "rgba(40,24,8,.6)"; ctx.strokeRect(56, deckY - 62, 58, 44);
  ctx.beginPath(); ctx.moveTo(56, deckY - 62); ctx.lineTo(114, deckY - 18);
  ctx.moveTo(114, deckY - 62); ctx.lineTo(56, deckY - 18); ctx.stroke();
  ctx.fillStyle = "#8c9aa2";
  ctx.beginPath(); ctx.moveTo(128, deckY - 44); ctx.lineTo(166, deckY - 44);
  ctx.lineTo(160, deckY - 16); ctx.lineTo(134, deckY - 16); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#b9cdd6"; ctx.beginPath(); ctx.ellipse(147, deckY - 44, 19, 5, 0, 0, 7); ctx.fill();
  const glow = pal.light < 0.9;
  ctx.fillStyle = "#33424c"; ctx.fillRect(392, deckY - 58, 24, 40);
  ctx.fillStyle = glow ? "#ffd98a" : "#c8d6cc"; ctx.fillRect(396, deckY - 52, 16, 26);
  if (glow) {
    const g = ctx.createRadialGradient(404, deckY - 39, 4, 404, deckY - 39, 92);
    g.addColorStop(0, "rgba(255,205,110,.5)"); g.addColorStop(1, "rgba(255,205,110,0)");
    ctx.fillStyle = g; ctx.fillRect(310, deckY - 132, 188, 188);
  }
  // rope coil
  ctx.strokeStyle = "#c2a878"; ctx.lineWidth = 4;
  for (let r = 8; r <= 20; r += 6) { ctx.beginPath(); ctx.ellipse(342, deckY - 14, r + 8, r * 0.42, 0, 0, 7); ctx.stroke(); }
}

// The fisherman + bent rod. Returns the rod tip so the line can start there.
export function drawAngler(ctx, state, now) {
  const { x, deckY } = ANGLER;
  const lean = state.phase === "fight" ? Math.min(0.22, state.tension * 0.0022) :
               state.phase === "charging" ? -0.14 - state.power * 0.0012 : 0.03;
  const hipY = deckY - 96, shY = deckY - 168;
  ctx.save(); ctx.translate(x, deckY); ctx.rotate(-lean * 0.35); ctx.translate(-x, -deckY);
  // shadow
  ctx.fillStyle = "rgba(0,0,0,.28)";
  ctx.beginPath(); ctx.ellipse(x + 8, deckY - 12, 58, 10, 0, 0, 7); ctx.fill();
  // legs + boots
  ctx.strokeStyle = "#37505e"; ctx.lineWidth = 17; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x - 4, hipY); ctx.lineTo(x - 26, deckY - 22); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 8, hipY); ctx.lineTo(x + 34, deckY - 22); ctx.stroke();
  ctx.fillStyle = "#2c2118";
  ctx.fillRect(x - 44, deckY - 26, 34, 12); ctx.fillRect(x + 24, deckY - 26, 36, 12);
  // coat
  const coat = ctx.createLinearGradient(x, shY, x, hipY + 16);
  coat.addColorStop(0, "#c96f3a"); coat.addColorStop(1, "#9c4f26");
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(x - 30, hipY + 18); ctx.quadraticCurveTo(x - 36, shY + 16, x - 18, shY);
  ctx.lineTo(x + 26, shY + 2); ctx.quadraticCurveTo(x + 40, shY + 46, x + 30, hipY + 18);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#7a3c1c"; ctx.fillRect(x - 30, hipY + 8, 62, 9); // belt
  ctx.fillStyle = "#f2d492"; ctx.fillRect(x + 2, hipY + 8, 12, 9);
  // head, beard, hat
  ctx.fillStyle = "#e0a878"; ctx.beginPath(); ctx.arc(x + 8, shY - 26, 21, 0, 7); ctx.fill();
  ctx.fillStyle = "#e8e2d4";
  ctx.beginPath(); ctx.ellipse(x + 17, shY - 8, 13, 17, 0.25, 0, 7); ctx.fill();
  ctx.fillStyle = "#10222b"; ctx.beginPath(); ctx.arc(x + 20, shY - 30, 2.6, 0, 7); ctx.fill();
  ctx.fillStyle = "#d9b45e";
  ctx.beginPath(); ctx.ellipse(x + 6, shY - 42, 36, 8, -0.06, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + 4, shY - 50, 21, 14, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = "#8a5a2a"; ctx.fillRect(x - 17, shY - 46, 42, 6);
  // arms to the rod grip
  const grip = { x: x + 62, y: shY + 44 };
  ctx.strokeStyle = "#b25f30"; ctx.lineWidth = 14;
  ctx.beginPath(); ctx.moveTo(x + 20, shY + 18); ctx.quadraticCurveTo(x + 48, shY + 34, grip.x, grip.y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 8, shY + 26); ctx.quadraticCurveTo(x + 34, shY + 58, grip.x - 16, grip.y + 16); ctx.stroke();
  ctx.fillStyle = "#e0a878";
  ctx.beginPath(); ctx.arc(grip.x, grip.y, 8, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(grip.x - 16, grip.y + 16, 8, 0, 7); ctx.fill();
  ctx.restore();
  // rod: a quadratic whose bend follows tension / cast charge
  const bendAmt = state.phase === "fight" ? state.tension * 1.5 :
                  state.phase === "charging" ? -state.power * 1.15 : 14;
  // (grip from above is reused: the rod is drawn unrotated from the same hands)
  const tipBase = { x: x + 252, y: shY - 92 };
  const tip = { x: tipBase.x - Math.max(0, bendAmt) * 0.55, y: tipBase.y + bendAmt * 0.85 };
  const ctrl = { x: x + 168, y: shY - 66 + bendAmt * 0.28 };
  ctx.strokeStyle = "#5c3d1e"; ctx.lineWidth = 6; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(grip.x - 34, grip.y + 26);
  ctx.quadraticCurveTo(ctrl.x, ctrl.y, tip.x, tip.y); ctx.stroke();
  ctx.strokeStyle = "#8a6134"; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(grip.x - 34, grip.y + 26);
  ctx.quadraticCurveTo(ctrl.x, ctrl.y, tip.x, tip.y); ctx.stroke();
  // reel
  ctx.fillStyle = "#33424c"; ctx.beginPath(); ctx.arc(grip.x - 4, grip.y + 22, 13, 0, 7); ctx.fill();
  ctx.fillStyle = "#c8d6cc"; ctx.beginPath(); ctx.arc(grip.x - 4, grip.y + 22, 6, 0, 7); ctx.fill();
  return tip;
}

export function splash(ctx, x, y, scale, t) {
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const r = (t * 90 + i * 26) % 86;
    ctx.strokeStyle = `rgba(240,250,248,${0.55 * (1 - r / 86)})`;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, y, r * scale, r * 0.3 * scale, 0, 0, 7); ctx.stroke();
  }
  ctx.fillStyle = "rgba(245,252,250,.9)";
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI - Math.PI, sp = (34 + (i * 37) % 60) * scale;
    const px = x + Math.cos(a) * sp * t * 1.6;
    const py = y + Math.sin(a) * sp * t * 1.6 + 190 * t * t * scale;
    if (py < y + 6) { ctx.beginPath(); ctx.arc(px, py, 2.6 * scale, 0, 7); ctx.fill(); }
  }
  ctx.restore();
}
