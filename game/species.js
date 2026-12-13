// species.js — the ten fish of Tidebreak Pier: where they live, when they feed,
// how they bite, how they fight, and how each one is drawn.

export const SPECIES = [
  { id:"minnow", name:"Glass Minnow", spots:[0,1], times:[0,1,2], depth:0, bait:["worm","shrimp"],
    kg:[0.05,0.3], coins:6, fight:0.25, bite:"taps", body:"#cfe6df", belly:"#f4fbf2", fin:"#7fb7a8", shape:"slim", stripes:0 },
  { id:"perch", name:"Reed Perch", spots:[1,0], times:[0,1,2], depth:1, bait:["worm","lure"],
    kg:[0.3,1.4], coins:18, fight:0.45, bite:"taps", body:"#7fae4e", belly:"#e8e3a1", fin:"#c95f2e", shape:"deep", stripes:5 },
  { id:"mullet", name:"Silver Mullet", spots:[0,2], times:[1,2], depth:0, bait:["shrimp","worm"],
    kg:[0.5,2.2], coins:24, fight:0.6, bite:"slide", body:"#b9cdd6", belly:"#f2f7f5", fin:"#5d7d8c", shape:"slim", stripes:0 },
  { id:"catfish", name:"Mud Catfish", spots:[3,2], times:[2,3], depth:2, bait:["worm","shrimp"],
    kg:[1.2,6.5], coins:42, fight:0.85, bite:"sulk", body:"#5c5a72", belly:"#b9b3a4", fin:"#3c3a52", shape:"broad", stripes:0, whiskers:true },
  { id:"snapper", name:"Ember Snapper", spots:[2,0], times:[0,2], depth:2, bait:["shrimp","lure"],
    kg:[0.8,4.2], coins:55, fight:0.8, bite:"plunge", body:"#d96b43", belly:"#f6c98b", fin:"#a63d2a", shape:"deep", stripes:3 },
  { id:"pike", name:"Reed Pike", spots:[1,3], times:[0,1], depth:1, bait:["lure"],
    kg:[1.5,7.5], coins:68, fight:1.0, bite:"plunge", body:"#4e7a52", belly:"#d8e2b0", fin:"#2f5238", shape:"long", stripes:7 },
  { id:"eel", name:"Lantern Eel", spots:[3], times:[3,2], depth:2, bait:["glow","shrimp"],
    kg:[0.7,3.8], coins:80, fight:0.9, bite:"sulk", body:"#3d6b6e", belly:"#cfe8c9", fin:"#e8d26a", shape:"eel", stripes:0, glow:true },
  { id:"tuna", name:"Channel Tuna", spots:[2], times:[1,0], depth:2, bait:["lure","shrimp"],
    kg:[3,14], coins:110, fight:1.22, bite:"plunge", body:"#2e5f8a", belly:"#e8f1f2", fin:"#173d5c", shape:"torpedo", stripes:0 },
  { id:"koi", name:"Moon Koi", spots:[1,3], times:[3,0], depth:1, bait:["glow","worm"],
    kg:[1,5.5], coins:150, fight:0.95, bite:"slide", body:"#f0e6d2", belly:"#fffaf0", fin:"#d96b43", shape:"deep", stripes:0, patches:true },
  { id:"king", name:"Tide King", spots:[2,3], times:[0,3], depth:2, bait:["glow","lure"],
    kg:[6,22], coins:320, fight:1.45, bite:"plunge", body:"#8a6a2e", belly:"#f2d492", fin:"#5c4218", shape:"torpedo", stripes:4, crown:true },
];

// Weighted pick for a cast: spot, time of day, landing depth and bait all matter.
export function pickSpecies(spot, timeBand, depth, baitId, rng) {
  const pool = [];
  for (const sp of SPECIES) {
    if (!sp.spots.includes(spot)) continue;
    let w = 10;
    if (sp.times[0] === timeBand) w *= 3.2; else if (sp.times.includes(timeBand)) w *= 1.6; else w *= 0.18;
    w *= sp.depth === depth ? 2.6 : (Math.abs(sp.depth - depth) === 1 ? 0.8 : 0.25);
    w *= sp.bait[0] === baitId ? 2.4 : (sp.bait.includes(baitId) ? 1.2 : 0.22);
    if (sp.coins >= 150) w *= 0.32; // the rare ones stay rare
    pool.push([sp, w]);
  }
  let total = pool.reduce((s, p) => s + p[1], 0), roll = rng() * total;
  for (const [sp, w] of pool) { roll -= w; if (roll <= 0) return sp; }
  return pool[pool.length - 1][0];
}

export function rollWeight(sp, rng) {
  const t = Math.pow(rng(), 1.6); // most fish are ordinary, a few are stories
  return +(sp.kg[0] + (sp.kg[1] - sp.kg[0]) * t).toFixed(2);
}
export function fishValue(sp, kg) {
  const span = sp.kg[1] - sp.kg[0];
  return Math.max(2, Math.round(sp.coins * (0.45 + 1.5 * (kg - sp.kg[0]) / span)));
}

// Draw one fish centred on (0,0), nose toward +x, `len` pixels long.
export function drawFish(ctx, sp, len, flap, alpha = 1) {
  const deep = sp.shape === "deep" ? 0.33 : sp.shape === "broad" ? 0.3 :
    sp.shape === "eel" ? 0.15 : sp.shape === "long" ? 0.18 :
    sp.shape === "torpedo" ? 0.23 : 0.25;
  const h = len * deep, bend = Math.sin(flap) * len * 0.09;
  ctx.save(); ctx.globalAlpha = alpha;
  // tail
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.34, bend * 0.4);
  ctx.lineTo(-len * 0.58, -h * 0.95 + bend);
  ctx.quadraticCurveTo(-len * 0.46, bend, -len * 0.58, h * 0.95 + bend);
  ctx.closePath(); ctx.fill();
  // body
  const g = ctx.createLinearGradient(0, -h, 0, h);
  g.addColorStop(0, sp.body); g.addColorStop(0.55, sp.body); g.addColorStop(1, sp.belly);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.18, -h, -len * 0.2, -h * 0.72 + bend * 0.3);
  ctx.quadraticCurveTo(-len * 0.42, -h * 0.3 + bend * 0.5, -len * 0.38, bend * 0.4);
  ctx.quadraticCurveTo(-len * 0.42, h * 0.34 + bend * 0.5, -len * 0.18, h * 0.74 + bend * 0.3);
  ctx.quadraticCurveTo(len * 0.2, h, len * 0.5, 0);
  ctx.fill();
  // stripes / patches, clipped to the body
  ctx.save(); ctx.clip();
  if (sp.stripes) {
    ctx.fillStyle = "rgba(20,40,30,.34)";
    for (let i = 0; i < sp.stripes; i++) {
      const x = len * (0.28 - i * 0.13);
      ctx.beginPath(); ctx.ellipse(x, bend * 0.2, len * 0.028, h, 0.25, 0, 7); ctx.fill();
    }
  }
  if (sp.patches) {
    ctx.fillStyle = "#d96b43";
    for (const [x, y, r] of [[0.22,-0.3,0.16],[-0.05,0.25,0.13],[-0.28,-0.15,0.1]]) {
      ctx.beginPath(); ctx.ellipse(len*x, h*y, len*r*0.6, h*r*1.4, 0.4, 0, 7); ctx.fill();
    }
  }
  ctx.restore();
  // dorsal + pectoral fins
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(len*0.12, -h*0.82); ctx.quadraticCurveTo(-len*0.05, -h*1.5, -len*0.26, -h*0.7);
  ctx.quadraticCurveTo(-len*0.05, -h*0.72, len*0.12, -h*0.82); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(len*0.18, h*0.35); ctx.quadraticCurveTo(len*0.02, h*1.05, -len*0.12, h*0.5);
  ctx.quadraticCurveTo(len*0.05, h*0.42, len*0.18, h*0.35); ctx.fill();
  if (sp.crown) { // the Tide King's golden crest
    ctx.fillStyle = "#f2d492";
    for (let i = 0; i < 4; i++) {
      const x = len * (0.34 - i * 0.1);
      ctx.beginPath(); ctx.moveTo(x, -h*0.7); ctx.lineTo(x - len*0.03, -h*1.55);
      ctx.lineTo(x - len*0.07, -h*0.66); ctx.closePath(); ctx.fill();
    }
  }
  if (sp.whiskers) {
    ctx.strokeStyle = sp.belly; ctx.lineWidth = Math.max(1.4, len*0.012); ctx.lineCap = "round";
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(len*0.46, h*0.18*s);
      ctx.quadraticCurveTo(len*0.66, h*0.5*s, len*0.6, h*0.95*s); ctx.stroke();
    }
  }
  if (sp.glow) {
    ctx.fillStyle = "rgba(255,240,150,.9)";
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(len*(0.3-i*0.16), h*0.1, len*0.022, 0, 7); ctx.fill(); }
  }
  // gill + eye + mouth
  ctx.strokeStyle = "rgba(10,30,30,.35)"; ctx.lineWidth = Math.max(1.2, len*0.014);
  ctx.beginPath(); ctx.arc(len*0.26, 0, h*0.62, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = "#10222b";
  ctx.beginPath(); ctx.arc(len*0.36, -h*0.28, Math.max(1.8, len*0.032), 0, 7); ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.arc(len*0.375, -h*0.36, Math.max(0.7, len*0.012), 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(10,30,30,.55)";
  ctx.beginPath(); ctx.arc(len*0.47, h*0.08, len*0.045, 0.4, 2.4); ctx.stroke();
  ctx.restore();
}
