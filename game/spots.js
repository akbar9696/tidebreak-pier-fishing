// spots.js — four places to stand, four times of day, and the gear that changes a cast.

export const SPOTS = [
  { name:"The Pier", sub:"open water, honest fish", sky:0, reeds:0, mangrove:0, depthBias:0,
    hint:"Mullet & snapper cruise the piles at first and last light." },
  { name:"Reed Beds", sub:"shallow, alive, snaggy", sky:1, reeds:1, mangrove:0, depthBias:-1,
    hint:"Perch tap-tap the worm. Pike ambush a lure at dawn." },
  { name:"Deep Channel", sub:"far casts, heavy runs", sky:2, reeds:0, mangrove:0, depthBias:1,
    hint:"Tuna by day, the Tide King when the light is thin." },
  { name:"Mangrove Shade", sub:"dark roots, night feeders", sky:3, reeds:0, mangrove:1, depthBias:0,
    hint:"Catfish sulk on the bottom. Lantern eels rise after dark." },
];

// timeBand: 0 dawn, 1 day, 2 dusk, 3 night. The day runs 06:00 → 22:00.
export const TIMES = [
  { name:"Dawn",  sky:["#2c4a6e","#e8906a","#f7c873"], sun:[0.72,0.30], sunCol:"#ffd9a0", water:["#2e6b7a","#173f52"], light:0.85 },
  { name:"Midday",sky:["#3f8fc4","#8fd0e8","#d8f2ee"], sun:[0.55,0.14], sunCol:"#fff6d8", water:["#2f93a8","#155e78"], light:1 },
  { name:"Dusk",  sky:["#3a3a6e","#c65f4e","#f2a65a"], sun:[0.24,0.34], sunCol:"#ffb37a", water:["#3a5f7a","#1c3350"], light:0.8 },
  { name:"Night", sky:["#0a1626","#16304a","#2a4a5e"], sun:[0.78,0.16], sunCol:"#e8f0e0", water:["#14384a","#0a2233"], light:0.55, moon:true },
];
export function timeBand(hour) { return hour < 9 ? 0 : hour < 16.5 ? 1 : hour < 19.5 ? 2 : 3; }
export function clockText(hour) {
  const h = Math.floor(hour), m = Math.floor((hour - h) * 60);
  return String(h).padStart(2,"0") + ":" + String(m).padStart(2,"0");
}

export const BAITS = [
  { id:"worm",   name:"Garden Worm", price:2,  blurb:"perch & minnows love it" },
  { id:"shrimp", name:"River Shrimp", price:4, blurb:"snapper & mullet candy" },
  { id:"lure",   name:"Brass Lure",   price:14, blurb:"never eaten; pike & tuna strike it", reusable:true },
  { id:"glow",   name:"Glow Grub",    price:9,  blurb:"night feeders cannot resist" },
];

export const RODS = [
  { name:"Bamboo Rod",   price:0,   power:0.82, tension:1.0,  blurb:"your grandfather's" },
  { name:"Cedar Rod",    price:90,  power:1.0,  tension:1.18, blurb:"casts farther, forgives more" },
  { name:"Tideglass Rod",price:260, power:1.18, tension:1.42, blurb:"built for the Tide King" },
];

export const LINES = [
  { name:"Cotton Line", price:0,   strength:1.0,  blurb:"snaps if you bully it" },
  { name:"Braided Line",price:70,  strength:1.35, blurb:"holds through a hard run" },
  { name:"Wire Leader", price:180, strength:1.8,  blurb:"pike teeth fear it" },
];

// The market's order for the day: a reason to fish a spot, not just a number.
export function dailyOrder(rng) {
  const picks = [
    { species:"perch",   need:3, label:"3 Reed Perch for the fry stall", bonus:60 },
    { species:"snapper", need:2, label:"2 Ember Snapper for the inn", bonus:110 },
    { species:"mullet",  need:3, label:"3 Silver Mullet, smoked tonight", bonus:80 },
    { species:"catfish", need:2, label:"2 Mud Catfish, heavy ones", bonus:120 },
    { species:"pike",    need:1, label:"1 Reed Pike for the trophy wall", bonus:130 },
  ];
  return { ...picks[Math.floor(rng() * picks.length)], got:0, done:false };
}
