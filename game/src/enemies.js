// Enemy bestiary: each foe has a readable intent cycle so the player plans
// around what is coming, which is the heart of the game.
export const ENEMIES = {
  imp:     { name:"Soot Imp",        art:"👺", hp:26, cycle:[["attack",7],["attack",9],["defend",6]] },
  hound:   { name:"Furnace Hound",   art:"🐺", hp:34, cycle:[["attack",10],["multi",4,2],["attack",8]] },
  wraith:  { name:"Ledger Wraith",   art:"👻", hp:30, cycle:[["debuff",0],["attack",12],["defend",8]] },
  revenant:{ name:"Glass Revenant",  art:"💀", hp:44, cycle:[["attack",13],["defend",10],["multi",5,3]] },
  acolyte: { name:"Cinder Acolyte",  art:"🧙", hp:32, cycle:[["buff",0],["attack",9],["attack",11]] },
  golem:   { name:"Kiln Golem",      art:"🗿", hp:58, cycle:[["defend",12],["attack",16],["attack",12]] },
  moth:    { name:"Ash Moth",        art:"🦋", hp:22, cycle:[["multi",3,3],["attack",8],["debuff",0]] },
  knight:  { name:"Rust Knight",     art:"♞",  hp:52, cycle:[["attack",14],["defend",9],["attack",18]] },
};
export const ELITES = {
  forgemaster:{ name:"The Forgemaster", art:"👹", hp:88,  cycle:[["attack",16],["buff",0],["multi",7,3],["defend",14]] },
  choir:      { name:"Choir of Ash",    art:"🎭", hp:76,  cycle:[["debuff",0],["multi",6,3],["attack",19],["defend",12]] },
};
export const BOSS = { name:"Mother of Cinders", art:"🔥", hp:122,
  cycle:[["attack",15],["multi",6,3],["defend",16],["buff",0],["attack",20],["debuff",0]] };

export function intentLabel(intent, bonus) {
  const [kind, amount, hits] = intent;
  const dmg = amount + (bonus || 0);
  if (kind === "attack") return { icon:"⚔", text:`Attacks for ${dmg}`, short:`⚔ ${dmg}` };
  if (kind === "multi")  return { icon:"⚔", text:`Attacks ${hits}×${dmg}`, short:`⚔ ${dmg}×${hits}` };
  if (kind === "defend") return { icon:"🛡", text:`Gains ${amount} Block`, short:`🛡 ${amount}` };
  if (kind === "buff")   return { icon:"↑", text:"Grows stronger (+2 damage)", short:"↑ Buff" };
  return { icon:"↓", text:"Weakens you (2 Weak)", short:"↓ Debuff" };
}
// Encounter table by act floor: early fights are single foes, later rooms swarm.
export function encounterFor(floor, rng, elite) {
  if (elite) return [rng() < 0.5 ? "forgemaster" : "choir"];
  const pool = floor <= 2 ? ["imp","moth","hound"]
    : floor <= 5 ? ["imp","hound","wraith","acolyte","moth"]
    : ["revenant","golem","knight","wraith","acolyte"];
  const count = floor <= 1 ? 1 : (rng() < 0.45 ? 2 : 1) + (floor >= 7 && rng() < 0.35 ? 1 : 0);
  const picks = [];
  for (let i = 0; i < count; i++) picks.push(pool[Math.floor(rng() * pool.length)]);
  return picks;
}
export function scaleEnemy(base, floor) {
  const hpScale = 1 + floor * 0.05;
  return { hp: Math.round(base.hp * hpScale), dmgBonus: Math.floor(floor / 4) };
}
