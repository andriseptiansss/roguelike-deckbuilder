// Run state and combat rules for Ember Ledger. This module is pure logic:
// render.js draws state, main.js wires clicks, and tests can drive a whole run.
import { CARDS, STARTER_DECK, REWARD_POOL, rarityWeight } from "./cards.js";
import { ENEMIES, ELITES, BOSS, encounterFor, scaleEnemy } from "./enemies.js";
import { buildMap } from "./map.js";

export const RELICS = {
  bellows: { name:"Pocket Bellows", icon:"🌬", text:"+1 Energy on the first turn of each combat." },
  emberheart:{ name:"Ember Heart",  icon:"❤", text:"Heal 3 HP after each combat." },
  whetstone:{ name:"Whetstone",     icon:"🪨", text:"Start each combat with 1 Strength." },
  aegis:   { name:"Aegis Charm",    icon:"🧿", text:"Start each combat with 8 Block." },
  quill:   { name:"Archivist Quill",icon:"🪶", text:"Draw 1 extra card each turn." },
  purse:   { name:"Bottomless Purse",icon:"👛", text:"Gain 25% more gold." },
};
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function newRun(seed) {
  const rng = mulberry32(seed);
  return {
    seed, rng, screen:"map", floor:0, map:buildMap(rng),
    hp:80, maxHp:80, gold:60, deck:STARTER_DECK.slice(), relics:[],
    potions:["heal","spark"], kills:0, turns:0, log:["The ledger opens. Nine floors stand between you and the Mother of Cinders."],
    combat:null, reward:null, shop:null, event:null, selected:-1, fx:[],
  };
}
export function shuffle(state, arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(state.rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
function makeEnemy(state, id, floor, kind) {
  const base = kind === "boss" ? BOSS : kind === "elite" ? ELITES[id] : ENEMIES[id];
  const scaled = kind === "boss" ? { hp: base.hp, dmgBonus: 1 } : scaleEnemy(base, floor);
  return { id, name:base.name, art:base.art, hp:scaled.hp, maxHp:scaled.hp, block:0,
    poison:0, vuln:0, weak:0, bonus:scaled.dmgBonus, cycle:base.cycle,
    intentIdx: Math.floor(state.rng() * base.cycle.length), kind };
}
export function startCombat(state, nodeType) {
  const elite = nodeType === "elite", boss = nodeType === "boss";
  const ids = boss ? ["boss"] : encounterFor(state.floor, state.rng, elite);
  const enemies = ids.map(id => makeEnemy(state, id, state.floor, boss ? "boss" : elite ? "elite" : "normal"));
  state.combat = {
    enemies, nodeType, energy:3, maxEnergy:3, block:0, strength:0, plating:0, thorns:0,
    weak:0, turn:1, drawPile:shuffle(state, state.deck.slice()), hand:[], discard:[], exhaust:[],
    over:false,
  };
  if (state.relics.includes("bellows")) state.combat.energy += 1;
  if (state.relics.includes("whetstone")) state.combat.strength += 1;
  if (state.relics.includes("aegis")) state.combat.block += 8;
  state.screen = "combat"; state.selected = -1;
  drawCards(state, 5 + (state.relics.includes("quill") ? 1 : 0));
  log(state, boss ? "👑 Mother of Cinders rises. End the ledger!" :
    `${enemies.map(e => e.name).join(" and ")} ${enemies.length > 1 ? "block" : "blocks"} the stair.`);
  return state.combat;
}
export function log(state, msg) { state.log.unshift(msg); state.log = state.log.slice(0, 30); }
export function drawCards(state, n) {
  const c = state.combat;
  for (let i = 0; i < n; i++) {
    if (!c.drawPile.length) {
      if (!c.discard.length) break;
      c.drawPile = shuffle(state, c.discard); c.discard = [];
      log(state, "Discard shuffled back into the deck.");
    }
    if (c.hand.length < 10) c.hand.push(c.drawPile.pop());
  }
}
function damageEnemy(state, enemy, raw) {
  let dmg = raw;
  if (enemy.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked; dmg -= blocked;
  enemy.hp -= dmg;
  state.fx.push({ target:enemy.name, text: blocked && !dmg ? "Blocked" : `-${dmg}`, kind:"dmg" });
  if (enemy.hp <= 0 && !enemy.dead) { enemy.dead = true; state.kills++; log(state, `${enemy.name} crumbles to ash.`); }
  return dmg;
}
function damagePlayer(state, raw) {
  const c = state.combat;
  let dmg = raw;
  if (c.weak > 0) dmg = Math.floor(dmg * 0.75);
  const blocked = Math.min(c.block, dmg);
  c.block -= blocked; dmg -= blocked;
  state.hp -= dmg;
  state.fx.push({ target:"player", text: dmg ? `-${dmg}` : "Blocked", kind:"hurt" });
  return dmg;
}
export function livingEnemies(state) { return state.combat.enemies.filter(e => !e.dead); }
export function playCard(state, handIdx, targetIdx) {
  const c = state.combat;
  if (!c || c.over || state.screen !== "combat") return { ok:false, why:"no combat" };
  const id = c.hand[handIdx], card = CARDS[id];
  if (!card) return { ok:false, why:"no card" };
  if (card.cost > c.energy) return { ok:false, why:"not enough energy" };
  const living = livingEnemies(state);
  let target = living[targetIdx ?? 0];
  const needsTarget = !card.all && (card.dmg || card.poison || card.vuln || card.weak);
  if (needsTarget && !target) return { ok:false, why:"no target" };
  c.energy -= card.cost;
  c.hand.splice(handIdx, 1);
  state.selected = -1;
  const targets = card.all ? living.slice() : target ? [target] : [];
  if (card.dmg) {
    const hits = card.hits || 1;
    for (const t of targets) for (let h = 0; h < hits; h++) {
      let dmg = card.dmg + c.strength;
      if (card.execute && t.hp < t.maxHp / 2) dmg *= 2;
      damageEnemy(state, t, dmg);
    }
  }
  for (const t of targets) {
    if (card.poison) t.poison += card.poison;
    if (card.vuln) t.vuln += card.vuln;
    if (card.weak) t.weak += card.weak;
  }
  if (card.vulnAll) for (const t of targets) t.vuln += card.vulnAll;
  if (card.block) c.block += card.block;
  if (card.strength) c.strength += card.strength;
  if (card.plating) c.plating += card.plating;
  if (card.thorns) c.thorns += card.thorns;
  if (card.heal) state.hp = Math.min(state.maxHp, state.hp + card.heal);
  if (card.energy) c.energy += card.energy;
  if (card.draw) drawCards(state, card.draw);
  (card.exhaust || card.type === "power" ? c.exhaust : c.discard).push(id);
  log(state, `Played ${card.name}${targets.length && needsTarget ? " on " + targets[0].name : ""}.`);
  checkCombatEnd(state);
  return { ok:true, card };
}
export function usePotion(state, idx) {
  const kind = state.potions[idx];
  if (!kind || state.screen !== "combat") return false;
  state.potions.splice(idx, 1);
  if (kind === "heal") { state.hp = Math.min(state.maxHp, state.hp + 15); log(state, "Drank a healing draught (+15 HP)."); }
  if (kind === "energy") { state.combat.energy += 2; log(state, "Drank a spark tonic (+2 Energy)."); }
  if (kind === "spark") { for (const e of livingEnemies(state)) damageEnemy(state, e, 10); log(state, "Threw a spark flask (10 to all)."); checkCombatEnd(state); }
  return true;
}
export function endTurn(state) {
  const c = state.combat;
  if (!c || c.over) return;
  c.discard.push(...c.hand); c.hand = [];
  state.turns++;
  for (const e of livingEnemies(state)) {
    if (e.poison > 0) { e.hp -= e.poison; state.fx.push({ target:e.name, text:`☠-${e.poison}`, kind:"poison" }); e.poison = Math.max(0, e.poison - 1); if (e.hp <= 0 && !e.dead) { e.dead = true; state.kills++; log(state, `${e.name} succumbs to poison.`); } }
  }
  if (checkCombatEnd(state)) return;
  for (const e of livingEnemies(state)) {
    e.block = 0;
    const [kind, amount, hits] = e.cycle[e.intentIdx % e.cycle.length];
    if (kind === "attack") { const d = damagePlayer(state, amount + e.bonus); log(state, `${e.name} hits you for ${d}.`); if (c.thorns) damageEnemy(state, e, c.thorns); }
    if (kind === "multi") { let total = 0; for (let h = 0; h < hits; h++) total += damagePlayer(state, amount + e.bonus); log(state, `${e.name} strikes ${hits} times for ${total}.`); if (c.thorns) damageEnemy(state, e, c.thorns); }
    if (kind === "defend") { e.block += amount; log(state, `${e.name} braces (+${amount} Block).`); }
    if (kind === "buff") { e.bonus += 2; log(state, `${e.name} grows stronger.`); }
    if (kind === "debuff") { c.weak += 2; log(state, `${e.name} dampens your flame (2 Weak).`); }
    if (e.vuln > 0) e.vuln--; if (e.weak > 0) e.weak--;
    e.intentIdx++;
    if (state.hp <= 0) break;
  }
  if (state.hp <= 0) { state.hp = 0; state.screen = "defeat"; c.over = true; return; }
  if (checkCombatEnd(state)) return;
  c.turn++; c.energy = c.maxEnergy; c.block = c.plating;
  if (c.weak > 0) c.weak--;
  drawCards(state, 5 + (state.relics.includes("quill") ? 1 : 0));
}
function checkCombatEnd(state) {
  const c = state.combat;
  if (!c || c.over || livingEnemies(state).length) return false;
  c.over = true;
  const boss = c.nodeType === "boss", elite = c.nodeType === "elite";
  let gold = boss ? 0 : Math.round((elite ? 55 : 22 + state.floor * 4) * (state.relics.includes("purse") ? 1.25 : 1));
  state.gold += gold;
  state.hp = Math.min(state.maxHp, state.hp + 4); // the ledger mends a little after each fight
  if (state.relics.includes("emberheart")) state.hp = Math.min(state.maxHp, state.hp + 3);
  if (state.rng() < 0.3 && state.potions.length < 3) state.potions.push(["heal","energy","spark"][Math.floor(state.rng() * 3)]);
  if (boss) { state.screen = "victory"; log(state, "The Mother of Cinders is ash. The ledger balances."); return true; }
  state.reward = { gold, cards:rollRewards(state, elite ? 4 : 3),
    relic: elite ? rollRelic(state) : null, elite };
  state.screen = "reward";
  log(state, `Victory! +${gold} gold. Choose a card for your deck.`);
  return true;
}
export function rollRewards(state, n) {
  const picks = [];
  while (picks.length < n) {
    let total = 0;
    for (const id of REWARD_POOL) total += rarityWeight(CARDS[id].rarity, state.floor);
    let roll = state.rng() * total, chosen = REWARD_POOL[0];
    for (const id of REWARD_POOL) { roll -= rarityWeight(CARDS[id].rarity, state.floor); if (roll <= 0) { chosen = id; break; } }
    if (!picks.includes(chosen)) picks.push(chosen);
  }
  return picks;
}
export function rollRelic(state) {
  const left = Object.keys(RELICS).filter(id => !state.relics.includes(id));
  return left.length ? left[Math.floor(state.rng() * left.length)] : null;
}
export function takeReward(state, cardId) {
  if (cardId) { state.deck.push(cardId); log(state, `${CARDS[cardId].name} added to your deck (${state.deck.length} cards).`); }
  else log(state, "You leave the cards and take the gold.");
  if (state.reward && state.reward.relic) {
    state.relics.push(state.reward.relic);
    log(state, `Relic claimed: ${RELICS[state.reward.relic].name}.`);
  }
  state.reward = null; advanceFloor(state);
}
export function advanceFloor(state) {
  state.floor++;
  state.screen = state.floor >= state.map.length ? "victory" : "map";
}
export function enterNode(state, node) {
  node.done = true;
  if (node.type === "battle" || node.type === "elite" || node.type === "boss") return startCombat(state, node.type);
  if (node.type === "rest") { state.screen = "rest"; return; }
  if (node.type === "shop") {
    state.shop = { cards: rollRewards(state, 4).map(id => ({ id, price: CARDS[id].rarity === "rare" ? 130 : CARDS[id].rarity === "uncommon" ? 85 : 55, sold:false })),
      healPrice: 40, relic: rollRelic(state), relicPrice: 140 };
    state.screen = "shop"; return;
  }
  state.event = rollEvent(state); state.screen = "event";
}
const EVENTS = [
  { title:"A Shrine of Soot", text:"Black candles burn without melting. An offering bowl waits.",
    choices:[["Offer 30 gold: gain a relic", "relic"], ["Pray: heal 18 HP", "heal"], ["Walk away", "leave"]] },
  { title:"The Gambler's Ghost", text:"\"One roll, traveller. The dice remember every debt.\"",
    choices:[["Roll: 50% win 90 gold, else lose 12 HP", "gamble"], ["Refuse politely", "leave"]] },
  { title:"A Wounded Scribe", text:"She clutches a page torn from the great ledger. \"Take it. It bites.\"",
    choices:[["Take the page: add a rare card, lose 6 HP", "page"], ["Bandage her: heal 10 HP", "heal"], ["Leave", "leave"]] },
];
export function rollEvent(state) { return EVENTS[Math.floor(state.rng() * EVENTS.length)]; }
export function resolveEvent(state, choice) {
  if (choice === "relic" && state.gold >= 30) { state.gold -= 30; const r = rollRelic(state); if (r) { state.relics.push(r); log(state, `The shrine grants ${RELICS[r].name}.`); } }
  else if (choice === "heal") { state.hp = Math.min(state.maxHp, state.hp + 18); log(state, "Warmth returns to your hands (+18 HP)."); }
  else if (choice === "gamble") { if (state.rng() < 0.5) { state.gold += 90; log(state, "The ghost laughs and pays 90 gold."); } else { state.hp -= 12; log(state, "The dice bite: -12 HP."); } }
  else if (choice === "page") { state.hp -= 6; const rare = REWARD_POOL.filter(id => CARDS[id].rarity === "rare"); const id = rare[Math.floor(state.rng() * rare.length)]; state.deck.push(id); log(state, `${CARDS[id].name} joins your deck.`); }
  else log(state, "You climb on.");
  state.event = null;
  if (state.hp <= 0) { state.hp = 0; state.screen = "defeat"; return; }
  advanceFloor(state);
}
export function restChoice(state, choice) {
  if (choice === "heal") { const amt = Math.round(state.maxHp * 0.35); state.hp = Math.min(state.maxHp, state.hp + amt); log(state, `You rest by the fire (+${amt} HP).`); }
  if (choice === "grow") { state.maxHp += 8; state.hp += 8; log(state, "You temper your body (+8 max HP)."); }
  if (choice === "sharpen") { const r = rollRelic(state); if (r) { state.relics.push(r); log(state, `You forge a charm: ${RELICS[r].name}.`); } else { state.gold += 50; log(state, "You sell scrap for 50 gold."); } }
  advanceFloor(state);
}
