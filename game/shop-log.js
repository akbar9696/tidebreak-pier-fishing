// shop-log.js — everything the day is worth, on screen: haul log, market order,
// the tackle shop and the logbook of species.

import { SPOTS, BAITS, RODS, LINES, TIMES, clockText } from "./spots.js";
import { SPECIES, drawFish } from "./species.js";
import { W, H } from "./renderer.js";

export const LOG_PANEL = { x: 946, y: 84, w: 316, h: 512 };
export const SPOT_TABS = SPOTS.map((s, i) => ({ x: 22 + i * 196, y: H - 62, w: 186, h: 46, spot: i }));

export function panel(ctx, x, y, w, h, alpha = 0.86) {
  ctx.save();
  ctx.fillStyle = `rgba(10,26,34,${alpha})`;
  ctx.strokeStyle = "rgba(242,212,146,.55)"; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,.1)";
  ctx.beginPath(); ctx.roundRect(x + 5, y + 5, w - 10, h - 10, 10); ctx.stroke();
  ctx.restore();
}
export function text(ctx, str, x, y, size, color = "#f4ecd8", align = "left", weight = 700) {
  ctx.save();
  ctx.font = `${weight} ${size}px Georgia, serif`;
  ctx.textAlign = align; ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(0,0,0,.65)"; ctx.shadowBlur = 4; ctx.shadowOffsetY = 2;
  ctx.fillStyle = color; ctx.fillText(str, x, y);
  ctx.restore();
}

export function drawTopHud(ctx, s) {
  panel(ctx, 18, 16, 356, 88);
  text(ctx, "TIDEBREAK PIER", 38, 42, 30, "#f2d492");
  text(ctx, `${clockText(s.hour)} · ${TIMES[s.band].name} · wind ${s.wind > 0 ? "→" : "←"} ${Math.abs(s.wind).toFixed(0)}`, 38, 76, 20, "#cfe6df", "left", 400);
  // day progress bar
  ctx.fillStyle = "rgba(255,255,255,.16)"; ctx.beginPath(); ctx.roundRect(268, 68, 88, 12, 6); ctx.fill();
  ctx.fillStyle = "#f2a65a"; ctx.beginPath();
  ctx.roundRect(268, 68, 88 * Math.min(1, (s.hour - 6) / 16), 12, 6); ctx.fill();
  // market order
  panel(ctx, 390, 16, 540, 88);
  text(ctx, "MARKET ORDER", 412, 38, 17, "#9fd8c9");
  text(ctx, s.order.label, 412, 66, 23, "#fff6e0");
  const prog = s.order.done ? "DONE ✓" : `${Math.min(s.order.got, s.order.need)} / ${s.order.need}`;
  text(ctx, `${prog}   bonus ${s.order.bonus} coins`, 412, 92, 18, s.order.done ? "#a8e6a1" : "#f2d492", "left", 400);
}

export function drawHaulLog(ctx, s, now) {
  const { x, y, w, h } = LOG_PANEL;
  panel(ctx, x, y, w, h);
  text(ctx, "TODAY'S HAUL", x + 22, y + 34, 26, "#f2d492");
  text(ctx, `CAUGHT ${s.caughtCount}`, x + 22, y + 74, 30, "#ffffff");
  text(ctx, `${s.caughtKg.toFixed(1)} kg`, x + w - 22, y + 74, 26, "#9fd8c9", "right");
  text(ctx, `worth ${s.haulValue} coins`, x + 22, y + 108, 23, "#ffd98a");
  text(ctx, `purse ${s.coins} ⛁`, x + w - 22, y + 108, 21, "#cfe6df", "right", 400);
  ctx.strokeStyle = "rgba(242,212,146,.4)"; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(x + 20, y + 130); ctx.lineTo(x + w - 20, y + 130); ctx.stroke();
  // last catches, newest first, each with its little portrait
  const rows = s.log.slice(-5).reverse();
  if (!rows.length) text(ctx, "the bucket is empty…", x + 22, y + 162, 20, "#9db8ad", "left", 400);
  rows.forEach((c, i) => {
    const ry = y + 162 + i * 44;
    if (i === 0 && now - c.at < 1.2) { ctx.fillStyle = "rgba(242,212,146,.18)";
      ctx.beginPath(); ctx.roundRect(x + 12, ry - 20, w - 24, 40, 9); ctx.fill(); }
    ctx.save(); ctx.translate(x + 52, ry); drawFish(ctx, c.species, 62, now * 7 + i); ctx.restore();
    text(ctx, c.species.name, x + 92, ry - 9, 19, "#fff6e0");
    text(ctx, `${c.kg.toFixed(2)} kg · ${c.value} coins`, x + 92, ry + 13, 16, "#9fd8c9", "left", 400);
  });
  const by = y + h - 118;
  ctx.beginPath(); ctx.moveTo(x + 20, by - 14); ctx.lineTo(x + w - 20, by - 14); ctx.stroke();
  const bait = BAITS[s.baitIndex];
  text(ctx, `${RODS[s.rodIndex].name} · ${LINES[s.lineIndex].name}`, x + 22, by + 8, 18, "#cfe6df", "left", 400);
  text(ctx, `bait: ${bait.name}${bait.reusable ? "" : " ×" + s.baitStock[bait.id]}  [Q/E]`, x + 22, by + 36, 18, "#ffd98a", "left", 400);
  drawButton(ctx, { x: x + 20, y: y + h - 52, w: 132, h: 38 }, "SHOP  [S]", s.phase === "shop");
  drawButton(ctx, { x: x + w - 152, y: y + h - 52, w: 132, h: 38 }, "LOGBOOK [L]", s.phase === "logbook");
}
export const SHOP_BTN = { x: LOG_PANEL.x + 20, y: LOG_PANEL.y + LOG_PANEL.h - 52, w: 132, h: 38 };
export const LOG_BTN = { x: LOG_PANEL.x + LOG_PANEL.w - 152, y: LOG_PANEL.y + LOG_PANEL.h - 52, w: 132, h: 38 };

export function drawButton(ctx, r, label, active = false, disabled = false) {
  ctx.save();
  ctx.fillStyle = disabled ? "rgba(70,84,90,.85)" : active ? "#c96f3a" : "rgba(38,84,96,.92)";
  ctx.strokeStyle = "rgba(242,212,146,.7)"; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 10); ctx.fill(); ctx.stroke();
  ctx.restore();
  text(ctx, label, r.x + r.w / 2, r.y + r.h / 2 + 1, 19, disabled ? "#9db8ad" : "#fff6e0", "center");
}

export function drawSpotTabs(ctx, s) {
  SPOT_TABS.forEach((r, i) => {
    const active = s.spot === i;
    panel(ctx, r.x, r.y, r.w, r.h, active ? 0.94 : 0.72);
    if (active) { ctx.strokeStyle = "#f2d492"; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 14); ctx.stroke(); }
    text(ctx, `${i + 1}  ${SPOTS[i].name}`, r.x + r.w / 2, r.y + 16, 19, active ? "#f2d492" : "#cfe6df", "center");
    text(ctx, SPOTS[i].sub, r.x + r.w / 2, r.y + 35, 13.5, "#9db8ad", "center", 400);
  });
}

// ---- shop ----
export function shopRows(s) {
  const rows = [];
  const x = 172, w = 712; let y = 196;
  rows.push({ kind:"sell", x, y, w, h:52, label:`Sell the whole haul — ${s.haulValue} coins`,
    sub: s.haulValue ? `${s.caughtCount} fish in the bucket` : "nothing to sell yet", price:-s.haulValue, disabled:!s.haulValue });
  y += 66;
  for (const b of BAITS) {
    rows.push({ kind:"bait", id:b.id, x, y, w, h:44,
      label:`${b.name}${b.reusable ? (s.ownsLure ? "  (owned)" : "") : "  ×5"}`,
      sub:b.blurb + (b.reusable ? "" : ` · in pouch: ${s.baitStock[b.id]}`),
      price:b.price * (b.reusable ? 1 : 5), disabled: b.reusable && s.ownsLure });
    y += 52;
  }
  RODS.forEach((r, i) => { if (i > s.rodIndex) {
    rows.push({ kind:"rod", index:i, x, y, w, h:44, label:r.name, sub:r.blurb, price:r.price }); y += 52; } });
  LINES.forEach((r, i) => { if (i > s.lineIndex) {
    rows.push({ kind:"line", index:i, x, y, w, h:44, label:r.name, sub:r.blurb, price:r.price }); y += 52; } });
  return rows;
}
export function drawShop(ctx, s) {
  ctx.fillStyle = "rgba(6,16,22,.55)"; ctx.fillRect(0, 0, W, H);
  panel(ctx, 132, 96, 792, 616, 0.97);
  text(ctx, "MARA'S TACKLE & FISH BUYER", 528, 140, 34, "#f2d492", "center");
  text(ctx, `purse ${s.coins} coins · haul worth ${s.haulValue} coins · [S] to close`,
    528, 172, 20, "#cfe6df", "center", 400);
  for (const r of shopRows(s)) {
    const afford = r.price <= s.coins;
    ctx.fillStyle = r.disabled ? "rgba(255,255,255,.04)" : "rgba(255,255,255,.08)";
    ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 10); ctx.fill();
    text(ctx, r.label, r.x + 20, r.y + r.h / 2 - 9, 22, r.disabled ? "#8fa8a0" : "#fff6e0");
    text(ctx, r.sub, r.x + 20, r.y + r.h / 2 + 14, 16, "#9db8ad", "left", 400);
    text(ctx, r.kind === "sell" ? `+${s.haulValue} ⛁` : `${r.price} ⛁`,
      r.x + r.w - 20, r.y + r.h / 2, 23, r.disabled ? "#8fa8a0" : afford ? "#ffd98a" : "#e88a7a", "right");
  }
}

export function drawLogbook(ctx, s, now) {
  ctx.fillStyle = "rgba(6,16,22,.55)"; ctx.fillRect(0, 0, W, H);
  panel(ctx, 182, 84, 916, 640, 0.97);
  text(ctx, "LOGBOOK — FISH OF TIDEBREAK", W / 2, 128, 34, "#f2d492", "center");
  text(ctx, `best day ever: ${s.bestDay} coins · [L] to close`, W / 2, 160, 20, "#cfe6df", "center", 400);
  SPECIES.forEach((sp, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 222 + col * 448, y = 206 + row * 100;
    const rec = s.records[sp.id];
    ctx.fillStyle = "rgba(255,255,255,.06)";
    ctx.beginPath(); ctx.roundRect(x, y, 428, 88, 12); ctx.fill();
    ctx.save(); ctx.translate(x + 78, y + 44);
    drawFish(ctx, sp, 118, now * 6 + i, rec ? 1 : 0.28); ctx.restore();
    text(ctx, rec ? sp.name : "— not yet caught —", x + 152, y + 26, 22, rec ? "#fff6e0" : "#8fa8a0");
    text(ctx, rec ? `caught ${rec.count} · best ${rec.best.toFixed(2)} kg` :
      `try: ${sp.spots.map(n => SPOTS[n].name).join(" / ")}`,
      x + 152, y + 56, 17, "#9fd8c9", "left", 400);
  });
}

export function drawCatchCard(ctx, s, now) {
  const c = s.lastCatch; if (!c) return;
  const t = Math.min(1, (now - c.at) * 3);
  const pop = 1 + Math.sin(t * Math.PI) * 0.06;
  ctx.save(); ctx.translate(470, 300); ctx.scale(pop, pop); ctx.translate(-470, -300);
  panel(ctx, 252, 196, 436, 208, 0.95);
  text(ctx, c.rare ? "★ A FISH TO REMEMBER ★" : "CAUGHT!", 470, 230, 26, c.rare ? "#ffd98a" : "#9fd8c9", "center");
  ctx.save(); ctx.translate(470, 292); drawFish(ctx, c.species, 240, now * 9); ctx.restore();
  text(ctx, `${c.species.name} — ${c.kg.toFixed(2)} kg`, 470, 352, 29, "#ffffff", "center");
  text(ctx, `worth ${c.value} coins · haul now ${s.haulValue} coins`, 470, 384, 20, "#ffd98a", "center", 400);
  ctx.restore();
}

export function drawDayEnd(ctx, s) {
  ctx.fillStyle = "rgba(6,16,22,.62)"; ctx.fillRect(0, 0, W, H);
  panel(ctx, 302, 150, 676, 500, 0.97);
  text(ctx, "THE DAY IS DONE", W / 2, 208, 42, "#f2d492", "center");
  const stars = s.dayScore >= 700 ? "★★★" : s.dayScore >= 380 ? "★★☆" : s.dayScore >= 150 ? "★☆☆" : "☆☆☆";
  text(ctx, stars, W / 2, 258, 44, "#ffd98a", "center");
  const lines = [
    `fish caught        ${s.caughtCount}  (${s.caughtKg.toFixed(1)} kg)`,
    `haul value         ${s.haulValue} coins`,
    `market order       ${s.order.done ? "filled +" + s.order.bonus : "unfilled"}`,
    `purse              ${s.coins} coins`,
    `best day ever      ${s.bestDay} coins`,
  ];
  lines.forEach((l, i) => text(ctx, l, W / 2, 318 + i * 42, 25, "#fff6e0", "center", 400));
  text(ctx, "press ENTER for a new dawn", W / 2, 566, 24, "#9fd8c9", "center");
}
