// fight.js — reading the bobber, and the fight that follows a good read.
// Bite patterns: small taps are a nibbler (strike now and you feed it);
// the true take is a plunge, a slow slide under, or a sulky sink, by species.

export const BITE_PATTERNS = {
  taps:   { label:"tap… tap… TAP — wait for the plunge", nibbles:[0.25,0.5,0.3], plunge:1, window:0.85 },
  slide:  { label:"it slides sideways — that's the take", nibbles:[0.2,0.35], plunge:0.8, window:1.0 },
  sulk:   { label:"it sinks slow and heavy — lift, don't yank", nibbles:[0.3], plunge:0.65, window:1.25 },
  plunge: { label:"no warning — it just vanishes", nibbles:[], plunge:1.25, window:0.7 },
};

// One waiting cast: nibbles first (a trap for the impatient), then the real take.
export function planBite(sp, rng) {
  const pat = BITE_PATTERNS[sp.bite];
  const events = [];
  let t = 1.1 + rng() * 2.6;
  for (const strength of pat.nibbles) {
    events.push({ at:t, kind:"nibble", strength });
    t += 0.55 + rng() * 0.9;
  }
  events.push({ at:t + 0.3 + rng() * 1.4, kind:"take", strength:pat.plunge });
  return { events, window:pat.window, label:pat.label };
}

// The fight: distance to close, tension to respect, a fish that runs in bursts.
// Hold to reel (gain line, build tension); release to let it run (shed tension, lose line).
export function startFight(sp, kg, gear) {
  return {
    species: sp, kg,
    distance: 38 + kg * 2.4,          // metres of line out
    tension: 34,
    stamina: 0.55 + sp.fight * 0.5 + kg * 0.045,
    runTimer: 1.4, running: 0,        // running>0 while the fish surges
    dangerTime: 0,                    // seconds spent in the red
    leaps: 0, leapTimer: 2.2,
    gear,
  };
}

export function stepFight(f, reeling, dt, rng) {
  const sp = f.species, events = [];
  f.runTimer -= dt;
  if (f.runTimer <= 0 && f.running <= 0) {
    f.running = 0.9 + rng() * 1.1 * sp.fight;
    f.runTimer = Math.max(1.7, 4.4 - sp.fight * 1.3) * (0.7 + rng() * 0.7);
    events.push("run");
  }
  if (f.running > 0) f.running -= dt;
  const tired = 0.35 + 0.65 * Math.max(0, f.stamina);
  const surge = Math.min(1.05, (f.running > 0 ? sp.fight * (0.65 + f.stamina * 0.6) : 0.16 * sp.fight) * tired);

  if (reeling) {
    const gain = (11 / (0.7 + sp.fight * 0.55)) * (f.running > 0 ? 0.3 : 1);
    f.distance -= gain * dt;
    f.tension += (20 + surge * 34) * dt / f.gear.tension;
    f.stamina -= dt * 0.07 * (f.running > 0 ? 0.4 : 1);
  } else {
    f.distance += surge * 6.2 * dt;
    f.tension -= 44 * dt;
    f.stamina -= dt * 0.012;
  }
  f.tension = Math.max(4, Math.min(118, f.tension));
  f.distance = Math.max(0, Math.min(95, f.distance));

  if (f.tension > 92) { f.dangerTime += dt; events.push("strain"); }
  else f.dangerTime = Math.max(0, f.dangerTime - dt * 1.6);

  f.leapTimer -= dt;
  if (f.leapTimer <= 0 && f.distance < 60) {
    f.leapTimer = 2 + rng() * 2.6; f.leaps++; events.push("leap");
  }
  if (f.dangerTime > 0.85 / f.gear.strength) return { outcome:"snapped", events };
  if (f.distance <= 2.2) return { outcome:"landed", events };
  if (f.distance >= 94) return { outcome:"escaped", events };
  return { outcome:null, events };
}

export function tensionWord(t) {
  return t < 45 ? "easy" : t < 70 ? "working" : t < 92 ? "TIGHT!" : "IT WILL SNAP!";
}
