// main.js — Tidebreak Pier: one day, one line.
// Charge a cast, read the bobber, hook the plunge, then fight with tension and drag.

import { SPECIES, pickSpecies, rollWeight, fishValue, drawFish } from "./species.js";
import { SPOTS, BAITS, RODS, LINES, timeBand, dailyOrder } from "./spots.js";
import { planBite, startFight, stepFight, tensionWord } from "./fight.js";
import { W, H, HORIZON, drawScene, drawAngler, splash } from "./renderer.js";
import { drawTopHud, drawHaulLog, drawSpotTabs, drawShop, drawLogbook, drawCatchCard,
         drawDayEnd, panel, text, shopRows, SPOT_TABS, SHOP_BTN, LOG_BTN } from "./shop-log.js";
import { wakeAudio, sfx } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

// Seeded RNG so a day can be replayed (and screenshots are honest renders).
let seed = 20261213;
function rng() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }

const s = {
  phase: "idle",            // idle | charging | casting | waiting | fight | caught | shop | logbook | dayend
  hour: 6.4, band: 0, spot: 0, spotDef: SPOTS[0], wind: 3,
  coins: 40, baitIndex: 0, rodIndex: 0, lineIndex: 0, ownsLure: false,
  baitStock: { worm: 12, shrimp: 6, glow: 2 },
  log: [], caughtCount: 0, caughtKg: 0, haulValue: 0,
  order: dailyOrder(rng), records: {}, bestDay: +(localStorage.getItem("tidebreak-best") || 0),
  power: 0, powerDir: 1, castT: 0, bobber: null, target: null, depth: 1,
  fish: null, bite: null, biteClock: 0, takeAt: -1, dip: 0, shadow: null,
  fight: null, tension: 12, reeling: false, leapT: -1, lastCatch: null,
  message: "Hold SPACE to charge your first cast.", messageUntil: 0,
  dayScore: 0, particles: [], ripples: [], prevPhase: "idle",
};
function say(msg, secs = 3.2) { s.message = msg; s.messageUntil = performance.now() / 1000 + secs; }
function gear() { return { power: RODS[s.rodIndex].power, tension: RODS[s.rodIndex].tension,
  strength: LINES[s.lineIndex].strength }; }
function bait() { return BAITS[s.baitIndex]; }
function spendBait() { const b = bait(); if (!b.reusable) s.baitStock[b.id] = Math.max(0, s.baitStock[b.id] - 1); }
function baitReady() { const b = bait(); return b.reusable ? s.ownsLure : s.baitStock[b.id] > 0; }

// ---------- the cast ----------
function beginCharge() {
  if (!baitReady()) { say(`No ${bait().name} left — press S for Mara's shop.`); sfx.denied(); return; }
  s.phase = "charging"; s.power = 0; s.powerDir = 1;
}
function releaseCast() {
  const reach = (0.25 + s.power / 100 * 0.75) * gear().power;
  const tx = Math.min(905, 455 + reach * 470 + s.wind * 7);
  const ty = 548 + reach * 118;
  s.depth = Math.max(0, Math.min(2, Math.round(reach * 2.4) + s.spotDef.depthBias));
  s.target = { x: tx, y: ty };
  s.castT = 0; s.phase = "casting"; sfx.cast();
  s.wind = Math.round((rng() * 12 - 6) * 10) / 10;
}
function landBobber() {
  s.bobber = { ...s.target };
  s.phase = "waiting"; s.biteClock = 0; s.takeAt = -1;
  s.fish = pickSpecies(s.spot, s.band, s.depth, bait().id, rng);
  s.bite = planBite(s.fish, rng);
  s.shadow = { x: s.bobber.x + 190, y: s.bobber.y + 34 };
  s.ripples.push({ x: s.bobber.x, y: s.bobber.y, t: 0, big: 1 });
  sfx.splash(0.8);
  say(`${["Shallow","Mid-water","Deep"][s.depth]} at ${s.spotDef.name}. Watch the bobber…`, 2.6);
}

// ---------- reading the bite ----------
function pressAction() {
  wakeAudio();
  if (s.phase === "idle") beginCharge();
  else if (s.phase === "waiting") {
    if (s.takeAt >= 0) hookFish();
    else { // struck at a nibble: the fish was only tasting
      spendBait(); s.phase = "idle"; s.bobber = null; s.shadow = null;
      say("Too soon! That was only a nibble — bait gone."); sfx.splash(0.6);
    }
  }
  else if (s.phase === "fight") s.reeling = true;
  else if (s.phase === "caught") { s.phase = "idle"; }
}
function releaseAction() {
  if (s.phase === "charging") releaseCast();
  if (s.phase === "fight") s.reeling = false;
}
function hookFish() {
  const kg = rollWeight(s.fish, rng);
  s.fight = startFight(s.fish, kg, gear());
  s.phase = "fight"; s.tension = s.fight.tension; s.reeling = false;
  s.ripples.push({ x: s.bobber.x, y: s.bobber.y, t: 0, big: 1.8 });
  sfx.hook(); sfx.splash(1.4);
  say("HOOKED! Hold to reel — release when it runs!", 3);
}
function endFight(outcome) {
  const f = s.fight; spendBait();
  if (outcome === "landed") {
    const value = fishValue(f.species, f.kg);
    const c = { species: f.species, kg: f.kg, value, at: performance.now() / 1000,
                rare: value >= 120 || f.kg > f.species.kg[1] * 0.72 };
    s.log.push(c); s.lastCatch = c;
    s.caughtCount++; s.caughtKg += f.kg; s.haulValue += value;
    const rec = s.records[f.species.id] || { count: 0, best: 0 };
    rec.count++; rec.best = Math.max(rec.best, f.kg); s.records[f.species.id] = rec;
    if (!s.order.done && s.order.species === f.species.id) {
      s.order.got++;
      if (s.order.got >= s.order.need) { s.order.done = true; s.coins += s.order.bonus; sfx.coin(); }
    }
    burst(478, 560, c.rare ? 46 : 26);
    sfx.catchJingle(c.rare); s.phase = "caught"; s.caughtAt = performance.now() / 1000;
    say(s.order.done && s.order.species === f.species.id ? "Order filled! Bonus paid." : "In the bucket!", 2.6);
  } else if (outcome === "snapped") {
    s.phase = "idle"; sfx.snap();
    say("SNAP! The line gave — ease off when the meter is red.", 3.6);
  } else {
    s.phase = "idle"; say("It shook the hook and is gone…", 3.2);
  }
  s.fight = null; s.bobber = null; s.shadow = null; s.tension = 12; s.leapT = -1;
}
function burst(x, y, n) {
  for (let i = 0; i < n; i++)
    s.particles.push({ x, y, vx: (rng() - 0.5) * 260, vy: -rng() * 300 - 60, t: 0, life: 0.7 + rng() * 0.6 });
}

// ---------- shop / spots / bait ----------
function buyRow(r) {
  if (r.disabled) return;
  if (r.kind === "sell") {
    if (!s.haulValue) return;
    s.coins += s.haulValue; s.haulValue = 0; s.log = []; s.caughtCount = 0; s.caughtKg = 0;
    sfx.coin(); say("Sold! Mara counts out the coins."); return;
  }
  if (s.coins < r.price) { sfx.denied(); say("Not enough coins for that yet."); return; }
  s.coins -= r.price; sfx.coin();
  if (r.kind === "bait") {
    if (r.id === "lure") { s.ownsLure = true; s.baitIndex = 2; }
    else s.baitStock[r.id] += 5;
  }
  if (r.kind === "rod") s.rodIndex = r.index;
  if (r.kind === "line") s.lineIndex = r.index;
}
function setSpot(i) {
  if (s.phase !== "idle" || i === s.spot) return;
  s.spot = i; s.spotDef = SPOTS[i]; s.hour += 0.25;
  say(`${s.spotDef.name} — ${s.spotDef.hint}`, 4);
}
function cycleBait(dir) {
  for (let k = 0; k < BAITS.length; k++) {
    s.baitIndex = (s.baitIndex + dir + BAITS.length) % BAITS.length;
    if (baitReady()) break;
  }
  say(`Bait: ${bait().name} — ${bait().blurb}`, 2.4);
}
function toggleOverlay(name) {
  if (s.phase === name) s.phase = s.prevPhase === name ? "idle" : s.prevPhase;
  else if (["idle","caught"].includes(s.phase)) { s.prevPhase = s.phase; s.phase = name; }
}

// ---------- input ----------
let pointerHeld = false;
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
const inRect = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
canvas.addEventListener("pointerdown", e => {
  const p = canvasPos(e); wakeAudio();
  if (s.phase === "shop") {
    const row = shopRows(s).find(r => inRect(p, r));
    if (row) { buyRow(row); return; }
    toggleOverlay("shop"); return;
  }
  if (s.phase === "logbook") { toggleOverlay("logbook"); return; }
  const tab = SPOT_TABS.find(r => inRect(p, r));
  if (tab) { setSpot(tab.spot); return; }
  if (inRect(p, SHOP_BTN)) { toggleOverlay("shop"); return; }
  if (inRect(p, LOG_BTN)) { toggleOverlay("logbook"); return; }
  pointerHeld = true; pressAction();
});
addEventListener("pointerup", () => { if (pointerHeld) { pointerHeld = false; releaseAction(); } });
addEventListener("keydown", e => {
  if (e.repeat) return;
  wakeAudio();
  if (e.code === "Space") { e.preventDefault(); pressAction(); }
  else if (e.key >= "1" && e.key <= "4") setSpot(+e.key - 1);
  else if (e.key === "q" || e.key === "Q") cycleBait(-1);
  else if (e.key === "e" || e.key === "E") cycleBait(1);
  else if (e.key === "s" || e.key === "S") toggleOverlay("shop");
  else if (e.key === "l" || e.key === "L") toggleOverlay("logbook");
  else if (e.key === "Enter" && s.phase === "dayend") newDay();
});
addEventListener("keyup", e => { if (e.code === "Space") releaseAction(); });

function newDay() {
  Object.assign(s, { phase:"idle", hour:6.4, log:[], caughtCount:0, caughtKg:0, haulValue:0,
    order: dailyOrder(rng), bobber:null, fight:null, lastCatch:null });
  s.baitStock.worm += 6;
  say("A new dawn on Tidebreak Pier. Hold SPACE to cast.");
}

// ---------- update ----------
let last = performance.now() / 1000;
function update(now) {
  const dt = Math.min(0.05, now - last); last = now;
  if (!["shop","logbook","dayend"].includes(s.phase)) {
    s.hour += dt / 46; // the whole day in about twelve minutes
    if (s.hour >= 22) {
      s.hour = 22; s.phase = "dayend";
      s.dayScore = s.haulValue + (s.order.done ? s.order.bonus : 0) + s.caughtCount * 5;
      if (s.dayScore > s.bestDay) { s.bestDay = s.dayScore; localStorage.setItem("tidebreak-best", s.bestDay); }
    }
  }
  s.band = timeBand(s.hour);
  if (s.phase === "charging") {
    s.power += s.powerDir * dt * 105;
    if (s.power >= 100) { s.power = 100; s.powerDir = -1; }
    if (s.power <= 0) { s.power = 0; s.powerDir = 1; }
  }
  if (s.phase === "casting") {
    s.castT += dt / 0.95;
    if (s.castT >= 1) landBobber();
  }
  if (s.phase === "waiting") {
    s.biteClock += dt;
    s.dip = Math.max(0, s.dip - dt * 2.2);
    if (s.shadow) { // the fish circles in
      s.shadow.x += (s.bobber.x + 26 - s.shadow.x) * dt * 0.55;
      s.shadow.y += (s.bobber.y + 30 - s.shadow.y) * dt * 0.55;
    }
    for (const ev of s.bite.events) {
      if (!ev.fired && s.biteClock >= ev.at) {
        ev.fired = true;
        if (ev.kind === "nibble") { s.dip = ev.strength; sfx.nibble();
          s.ripples.push({ x: s.bobber.x, y: s.bobber.y, t: 0, big: 0.55 }); }
        else { s.takeAt = s.biteClock; s.dip = ev.strength; sfx.bite();
          s.ripples.push({ x: s.bobber.x, y: s.bobber.y, t: 0, big: 1.7 });
          say("NOW! Press SPACE!", 1.2); }
      }
    }
    if (s.takeAt >= 0 && s.biteClock - s.takeAt > s.bite.window) {
      spendBait(); s.phase = "idle"; s.bobber = null; s.shadow = null;
      say("Gone. It felt the hook and spat the bait.");
    }
  }
  if (s.phase === "fight" && s.fight) {
    const { outcome, events } = stepFight(s.fight, s.reeling, dt, rng);
    s.tension = s.fight.tension;
    if (s.reeling && Math.random() < dt * 14) sfx.reelTick();
    if (events.includes("run")) say("IT'S RUNNING — RELEASE!", 1.4);
    if (events.includes("strain") && Math.random() < dt * 3) sfx.strain();
    if (events.includes("leap")) { s.leapT = 0; sfx.splash(1.2); }
    if (outcome) endFight(outcome);
  }
  if (s.leapT >= 0) { s.leapT += dt / 0.85; if (s.leapT >= 1) s.leapT = -1; }
  if (s.phase === "caught" && now - s.caughtAt > 3) s.phase = "idle";
  for (const r of s.ripples) r.t += dt;
  s.ripples = s.ripples.filter(r => r.t < 1);
  for (const p of s.particles) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 620 * dt; }
  s.particles = s.particles.filter(p => p.t < p.life);
}

// ---------- drawing the action ----------
function fishFightPos(now) {
  const f = s.fight;
  const x = 452 + Math.min(1, f.distance / 80) * 452;
  const surfaceY = 596 + Math.min(1, f.distance / 80) * 52;
  if (s.leapT >= 0) {
    const t = s.leapT;
    return { x: x - t * 56, y: surfaceY - Math.sin(t * Math.PI) * 168, angle: -0.75 + t * 1.5, airborne: true };
  }
  return { x, y: surfaceY + Math.sin(now * 5) * 5, angle: Math.sin(now * 5) * 0.14, airborne: false };
}
function drawLine(tip, to, taut) {
  ctx.save();
  ctx.strokeStyle = taut > 0.8 ? "rgba(255,240,200,.95)" : "rgba(240,248,244,.8)";
  ctx.lineWidth = taut > 0.8 ? 2.4 : 1.7;
  const sag = (1 - taut) * 66;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + to.x) / 2, (tip.y + to.y) / 2 + sag, to.x, to.y);
  ctx.stroke(); ctx.restore();
}
function drawBobber(x, y, dip, now) {
  const bobY = y + Math.sin(now * 2.6) * 3 + dip * 17;
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(x, y + 3, 17 + dip * 15, 5 + dip * 4, 0, 0, 7); ctx.stroke();
  ctx.fillStyle = "#e8e2d4"; ctx.beginPath(); ctx.arc(x, bobY, 10, 0, 7); ctx.fill();
  ctx.fillStyle = "#d63c2e"; ctx.beginPath(); ctx.arc(x, bobY, 10, Math.PI, 0); ctx.fill();
  ctx.fillRect(x - 2, bobY - 24, 4, 15);
  ctx.fillStyle = "#ffd98a"; ctx.beginPath(); ctx.arc(x, bobY - 26, 4.6, 0, 7); ctx.fill();
  ctx.restore();
  return { x, y: bobY - 22 };
}
function meter(x, y, w, frac, label, danger) {
  panel(ctx, x - 16, y - 40, w + 32, 76, 0.88);
  text(ctx, label, x, y - 18, 20, danger ? "#ff9a7a" : "#f2d492");
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, "#57b06a"); g.addColorStop(0.62, "#e8c84a"); g.addColorStop(0.85, "#e07a3a"); g.addColorStop(1, "#d63c2e");
  ctx.fillStyle = "rgba(255,255,255,.14)"; ctx.beginPath(); ctx.roundRect(x, y, w, 20, 10); ctx.fill();
  ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x, y, w * Math.min(1, frac), 20, 10); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.fillRect(x + w * Math.min(1, frac) - 2, y - 4, 4, 28);
}
function drawAction(now) {
  const tip = drawAngler(ctx, s, now);
  // depth zone labels while choosing a cast
  if (["idle","charging"].includes(s.phase)) {
    ctx.save(); ctx.globalAlpha = 0.5;
    text(ctx, "SHALLOW", 540, HORIZON + 66, 16, "#dff2ee", "center");
    text(ctx, "MID-WATER", 700, HORIZON + 96, 16, "#dff2ee", "center");
    text(ctx, "DEEP", 856, HORIZON + 130, 16, "#dff2ee", "center");
    ctx.restore();
  }
  if (s.phase === "casting") {
    const t = s.castT;
    const x = tip.x + (s.target.x - tip.x) * t;
    const y = tip.y + (s.target.y - tip.y) * t - Math.sin(t * Math.PI) * 190;
    drawLine(tip, { x, y }, 0.25);
    drawBobber(x, y + 14, 0, now);
  }
  if (s.phase === "waiting" && s.bobber) {
    if (s.shadow) { // the approaching fish, a shape under the surface
      ctx.save(); ctx.translate(s.shadow.x, s.shadow.y); ctx.scale(-1, 1);
      drawFish(ctx, s.fish, 106, now * 8, 0.34); ctx.restore();
    }
    const top = drawBobber(s.bobber.x, s.bobber.y, s.dip, now);
    drawLine(tip, top, 0.3 + s.dip * 0.5);
    if (s.takeAt >= 0) { // the take: unmistakable in a still frame
      const pulse = 1 + Math.sin(now * 18) * 0.16;
      ctx.save(); ctx.translate(s.bobber.x, s.bobber.y - 86); ctx.scale(pulse, pulse);
      ctx.fillStyle = "#d63c2e"; ctx.strokeStyle = "#fff6e0"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 27, 0, 7); ctx.fill(); ctx.stroke();
      text(ctx, "!", 0, 2, 40, "#ffffff", "center");
      ctx.restore();
    }
  }
  if (s.phase === "fight" && s.fight) {
    const pos = fishFightPos(now);
    const len = Math.min(252, 108 + s.fight.kg * 14);
    if (!pos.airborne) {
      ctx.save(); ctx.translate(pos.x, pos.y + 26); ctx.scale(-1, 1);
      drawFish(ctx, s.fight.species, len, now * 11, 0.5); ctx.restore();
      if (Math.random() < 0.35) s.ripples.push({ x: pos.x, y: pos.y + 8, t: 0, big: 0.8 });
    } else {
      ctx.save(); ctx.translate(pos.x, pos.y); ctx.rotate(pos.angle); ctx.scale(-1, 1);
      drawFish(ctx, s.fight.species, len, now * 16); ctx.restore();
      splash(ctx, pos.x + 30, pos.y + 150, 1.25, (s.leapT * 1.4) % 1);
    }
    const mouth = { x: pos.x - len * 0.46, y: pos.y - (pos.airborne ? 4 : -18) };
    drawLine(tip, mouth, Math.min(1, s.tension / 85));
    meter(238, H - 128, 470, s.tension / 100,
      `TENSION ${Math.round(s.tension)} — ${tensionWord(s.tension)} · ${s.fight.species.name} ${s.fight.distance.toFixed(0)} m out`,
      s.tension > 85);
    text(ctx, s.reeling ? "REELING…" : "hold SPACE / mouse to reel · release on the run",
      473, H - 84, 19, "#cfe6df", "center", 400);
  }
  if (s.phase === "charging") {
    meter(238, H - 128, 470, s.power / 100,
      `CAST POWER ${Math.round(s.power)} · wind ${s.wind > 0 ? "→" : "←"} ${Math.abs(s.wind).toFixed(0)} · ${bait().name}`, false);
  }
  for (const r of s.ripples) splash(ctx, r.x, r.y, r.big, r.t);
  ctx.fillStyle = "rgba(245,252,250,.92)";
  for (const p of s.particles) { ctx.beginPath(); ctx.arc(p.x, p.y, 3.2, 0, 7); ctx.fill(); }
}

function draw(now) {
  drawScene(ctx, s, now);
  drawAction(now);
  drawTopHud(ctx, s);
  drawHaulLog(ctx, s, now);
  drawSpotTabs(ctx, s);
  if (s.phase === "caught") drawCatchCard(ctx, s, now);
  if (now < s.messageUntil && !["shop","logbook","dayend"].includes(s.phase)) {
    panel(ctx, 196, 116, 556, 46, 0.82);
    text(ctx, s.message, 474, 140, 21, "#fff6e0", "center");
  }
  if (s.phase === "shop") drawShop(ctx, s);
  if (s.phase === "logbook") drawLogbook(ctx, s, now);
  if (s.phase === "dayend") drawDayEnd(ctx, s);
}
function frame() {
  const now = performance.now() / 1000;
  update(now); draw(now);
  requestAnimationFrame(frame);
}

// ---------- screenshot states (?shot=cover|bite|fight|shop) ----------
// Honest renders: the same state machine, posed mid-action with a real haul.
function poseShot(name) {
  const byId = id => SPECIES.find(sp => sp.id === id);
  const addCatch = (id, kg) => {
    const sp = byId(id), value = fishValue(sp, kg);
    s.log.push({ species: sp, kg, value, at: 0 });
    s.caughtCount++; s.caughtKg += kg; s.haulValue += value;
    const rec = s.records[id] || { count: 0, best: 0 };
    rec.count++; rec.best = Math.max(rec.best, kg); s.records[id] = rec;
  };
  if (name === "cover") {
    s.hour = 7.3; s.spot = 0; s.spotDef = SPOTS[0]; s.coins = 86;
    s.order = { species:"snapper", need:2, got:1, label:"2 Ember Snapper for the inn", bonus:110, done:false };
    addCatch("perch", 0.92); addCatch("mullet", 1.64); addCatch("minnow", 0.21);
    addCatch("perch", 1.18); addCatch("snapper", 2.47); addCatch("mullet", 1.95);
    s.fish = byId("snapper");
    s.fight = startFight(s.fish, 3.84, gear());
    s.fight.distance = 34; s.fight.tension = 72; s.tension = 72;
    s.phase = "fight"; s.leapT = 0.46; s.reeling = true;
    say("HOOKED! Hold to reel — release when it runs!", 999);
  } else if (name === "bite") {
    s.hour = 11.4; s.spot = 1; s.spotDef = SPOTS[1]; s.coins = 64; s.baitIndex = 0;
    s.order = { species:"perch", need:3, got:2, label:"3 Reed Perch for the fry stall", bonus:60, done:false };
    addCatch("perch", 0.84); addCatch("minnow", 0.18);
    s.phase = "waiting"; s.bobber = { x: 688, y: 612 }; s.depth = 1;
    s.fish = byId("perch"); s.bite = planBite(s.fish, rng);
    s.biteClock = 99; s.takeAt = 99; s.dip = 1;
    s.shadow = { x: 724, y: 648 };
    say("NOW! Press SPACE!", 999);
  } else if (name === "fight") {
    s.hour = 18.6; s.spot = 2; s.spotDef = SPOTS[2]; s.coins = 132; s.baitIndex = 1;
    s.rodIndex = 1; s.lineIndex = 1;
    s.order = { species:"snapper", need:2, got:2, label:"2 Ember Snapper for the inn", bonus:110, done:true };
    addCatch("mullet", 1.72); addCatch("snapper", 2.9); addCatch("snapper", 3.31); addCatch("perch", 1.05);
    s.fish = byId("tuna");
    s.fight = startFight(s.fish, 9.6, gear());
    s.fight.distance = 38; s.fight.tension = 104; s.tension = 104;
    s.phase = "fight"; s.leapT = 0.38; s.reeling = false;
    say("IT'S RUNNING — RELEASE!", 999);
  } else if (name === "shop") {
    s.hour = 19.8; s.spot = 3; s.spotDef = SPOTS[3]; s.coins = 214;
    s.order = { species:"catfish", need:2, got:2, label:"2 Mud Catfish, heavy ones", bonus:120, done:true };
    addCatch("catfish", 4.12); addCatch("eel", 1.86); addCatch("perch", 1.02);
    addCatch("catfish", 3.44); addCatch("koi", 2.63); addCatch("mullet", 1.58); addCatch("snapper", 2.21);
    s.phase = "shop"; s.prevPhase = "idle";
  }
  s.band = timeBand(s.hour);
}
window.__tidebreak = s; // playtest hook: lets a test driver read the day's state
const shot = new URLSearchParams(location.search).get("shot");
if (shot) poseShot(shot);
else say("Dawn on the pier. Hold SPACE to charge your first cast.", 5);
requestAnimationFrame(frame);
