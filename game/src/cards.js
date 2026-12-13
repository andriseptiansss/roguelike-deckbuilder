// Card catalogue for Ember Ledger. Every card is plain data; combat.js interprets
// the effect fields, render.js only reads name/cost/type/text/art for display.
export const CARDS = {
  jab:        { name:"Ember Jab",      cost:1, type:"attack", rarity:"starter", icon:"🗡", art:"🔥", dmg:6,  text:"Deal 6 damage." },
  guard:      { name:"Ashen Guard",    cost:1, type:"skill",  rarity:"starter", icon:"🛡", art:"🧱", block:5, text:"Gain 5 Block." },
  flurry:     { name:"Cinder Flurry",  cost:1, type:"attack", rarity:"common",  icon:"🗡", art:"✨", dmg:4, hits:2, text:"Deal 4 damage twice." },
  heavy:      { name:"Furnace Maul",   cost:2, type:"attack", rarity:"common",  icon:"🗡", art:"🔨", dmg:14, text:"Deal 14 damage." },
  sweep:      { name:"Soot Sweep",     cost:1, type:"attack", rarity:"common",  icon:"🗡", art:"🌪", dmg:5, all:true, text:"Deal 5 damage to ALL enemies." },
  venom:      { name:"Kiln Venom",     cost:1, type:"skill",  rarity:"common",  icon:"☠", art:"🧪", poison:5, text:"Apply 5 Poison. Poison ticks at enemy turn start." },
  brace:      { name:"Iron Brace",     cost:1, type:"skill",  rarity:"common",  icon:"🛡", art:"⛓", block:9, text:"Gain 9 Block." },
  kindle:     { name:"Kindle",         cost:0, type:"skill",  rarity:"common",  icon:"✦", art:"🕯", draw:2, exhaust:true, text:"Draw 2 cards. Exhaust." },
  expose:     { name:"Expose Seam",    cost:1, type:"skill",  rarity:"common",  icon:"◎", art:"🔍", vuln:2, text:"Apply 2 Vulnerable (takes 50% more damage)." },
  weaken:     { name:"Dampen",         cost:1, type:"skill",  rarity:"common",  icon:"☁", art:"💧", weak:2, text:"Apply 2 Weak (deals 25% less damage)." },
  surge:      { name:"Bellows Surge",  cost:0, type:"skill",  rarity:"uncommon",icon:"✦", art:"🌬", energy:1, exhaust:true, text:"Gain 1 Energy. Exhaust." },
  riposte:    { name:"Ledger Riposte", cost:1, type:"attack", rarity:"uncommon",icon:"🗡", art:"📖", dmg:7, block:4, text:"Deal 7 damage. Gain 4 Block." },
  avalanche:  { name:"Coal Avalanche", cost:2, type:"attack", rarity:"uncommon",icon:"🗡", art:"⛰", dmg:9, all:true, text:"Deal 9 damage to ALL enemies." },
  temper:     { name:"Temper",         cost:1, type:"power",  rarity:"uncommon",icon:"♨", art:"⚒", strength:2, text:"Power: gain 2 Strength for this combat." },
  plating:    { name:"Riveted Plating",cost:1, type:"power",  rarity:"uncommon",icon:"♨", art:"🛠", plating:3, text:"Power: gain 3 Block at the start of each turn." },
  secondwind: { name:"Second Wind",    cost:1, type:"skill",  rarity:"uncommon",icon:"✦", art:"🍃", heal:6, exhaust:true, text:"Heal 6 HP. Exhaust." },
  drain:      { name:"Siphon Spark",   cost:1, type:"attack", rarity:"uncommon",icon:"🗡", art:"🩸", dmg:8, heal:3, text:"Deal 8 damage. Heal 3 HP." },
  barrage:    { name:"Spark Barrage",  cost:2, type:"attack", rarity:"uncommon",icon:"🗡", art:"🎆", dmg:3, hits:4, text:"Deal 3 damage 4 times." },
  bulwark:    { name:"Cathedral Wall", cost:2, type:"skill",  rarity:"uncommon",icon:"🛡", art:"🏰", block:16, text:"Gain 16 Block." },
  gamble:     { name:"Loaded Dice",    cost:0, type:"skill",  rarity:"uncommon",icon:"✦", art:"🎲", draw:1, energy:1, exhaust:true, text:"Draw 1 card. Gain 1 Energy. Exhaust." },
  execute:    { name:"Final Entry",    cost:2, type:"attack", rarity:"rare",    icon:"🗡", art:"⚖", dmg:18, execute:true, text:"Deal 18 damage. Double if the enemy is below half HP." },
  inferno:    { name:"Ninth Furnace",  cost:3, type:"attack", rarity:"rare",    icon:"🗡", art:"🌋", dmg:16, all:true, vulnAll:1, text:"Deal 16 damage and 1 Vulnerable to ALL enemies." },
  phoenix:    { name:"Phoenix Clause", cost:2, type:"power",  rarity:"rare",    icon:"♨", art:"🦅", strength:1, plating:2, heal:8, text:"Power: heal 8, gain 1 Strength and 2 Plating." },
  timevault:  { name:"Time Vault",     cost:1, type:"skill",  rarity:"rare",    icon:"✦", art:"⏳", draw:3, energy:1, exhaust:true, text:"Draw 3 cards. Gain 1 Energy. Exhaust." },
  thorns:     { name:"Cinder Thorns",  cost:1, type:"power",  rarity:"rare",    icon:"♨", art:"🌹", thorns:4, text:"Power: attackers take 4 damage back." },
  meteor:     { name:"Ledger Meteor",  cost:3, type:"attack", rarity:"rare",    icon:"🗡", art:"☄", dmg:30, text:"Deal 30 damage." },
};
export const STARTER_DECK = ["jab","jab","jab","jab","jab","guard","guard","guard","guard","flurry","kindle","expose"];
export const REWARD_POOL = Object.keys(CARDS).filter(id => CARDS[id].rarity !== "starter");
export function cardNeedsTarget(card) {
  return !card.all && (card.dmg || card.poison || card.vuln || card.weak);
}
export function rarityWeight(rarity, floor) {
  if (rarity === "rare") return 4 + floor;
  if (rarity === "uncommon") return 30;
  return 60;
}
