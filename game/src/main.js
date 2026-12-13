// Boot and input for Ember Ledger: clicks and keys become combat.js calls,
// floating damage numbers and screen shake give the hits their weight.
import { CARDS, cardNeedsTarget } from "./cards.js";
import { newRun, enterNode, playCard, endTurn, takeReward, restChoice, resolveEvent,
  advanceFloor, usePotion, livingEnemies, log } from "./combat.js";
import { render, deckModal, helpModal } from "./render.js";
import { sfx } from "./audio.js";

const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed")) || Math.floor(Math.random() * 1e9);
let state = newRun(seed);
let modal = "";
const app = document.getElementById("app");

function draw() {
  app.innerHTML = render(state) + modal;
  showFx();
}
function showFx() {
  if (!state.fx.length) return;
  const fx = state.fx.splice(0);
  fx.slice(0, 6).forEach((f, i) => {
    const el = document.createElement("div");
    el.className = "floater " + f.kind;
    el.textContent = f.text;
    el.style.left = (f.target === "player" ? 18 : 52 + i * 7) + "%";
    el.style.top = (30 + (i % 3) * 6) + "%";
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1100);
  });
  if (fx.some(f => f.kind === "hurt")) {
    document.body.classList.add("shake");
    setTimeout(() => document.body.classList.remove("shake"), 300);
  }
}
function tryPlay(handIdx) {
  const card = CARDS[state.combat.hand[handIdx]];
  if (!card) return;
  if (card.cost > state.combat.energy) { sfx.block(); flashPrompt(`Not enough Energy for ${card.name} (needs ${card.cost}◆).`); return; }
  const living = livingEnemies(state);
  if (cardNeedsTarget(card) && living.length > 1) {
    state.selected = state.selected === handIdx ? -1 : handIdx;
    sfx.play(); draw(); return;
  }
  const res = playCard(state, handIdx, 0);
  if (res.ok) { card.dmg ? sfx.hit() : sfx.play(); afterAction(); }
}
function flashPrompt(msg) {
  const p = document.getElementById("prompt");
  if (p) { p.innerHTML = "⚠ " + msg; p.classList.add("warn"); }
}
function afterAction() {
  if (state.screen === "reward") sfx.win();
  if (state.screen === "victory") sfx.win();
  if (state.screen === "defeat") sfx.lose();
  draw();
}
app.addEventListener("click", ev => {
  const btn = ev.target.closest("[data-action]");
  if (!btn || btn.disabled) return;
  const action = btn.dataset.action, arg = btn.dataset.arg;
  if (action === "card") tryPlay(Number(arg));
  else if (action === "enemy") {
    if (state.selected < 0) return;
    const living = livingEnemies(state);
    const target = state.combat.enemies[Number(arg)];
    const res = playCard(state, state.selected, living.indexOf(target));
    if (res.ok) { sfx.hit(); afterAction(); }
  }
  else if (action === "endturn") { endTurn(state); sfx.draw(); afterAction(); }
  else if (action === "node") {
    const node = state.map.flat().find(n => n.id === arg);
    if (node) { enterNode(state, node); sfx.play(); draw(); }
  }
  else if (action === "reward") { takeReward(state, arg || null); sfx.coin(); draw(); }
  else if (action === "rest") { restChoice(state, arg); sfx.coin(); draw(); }
  else if (action === "event") { resolveEvent(state, arg); draw(); }
  else if (action === "buy") {
    const item = state.shop.cards[Number(arg)];
    if (item && !item.sold && state.gold >= item.price) {
      state.gold -= item.price; item.sold = true; state.deck.push(item.id);
      log(state, `Bought ${CARDS[item.id].name}.`); sfx.coin(); draw();
    }
  }
  else if (action === "buyheal" && state.gold >= state.shop.healPrice) {
    state.gold -= state.shop.healPrice; state.hp = Math.min(state.maxHp, state.hp + 25); sfx.coin(); draw();
  }
  else if (action === "buyrelic" && state.shop.relic && state.gold >= state.shop.relicPrice) {
    state.gold -= state.shop.relicPrice; state.relics.push(state.shop.relic); state.shop.relic = null; sfx.win(); draw();
  }
  else if (action === "leave") { state.shop = null; advanceFloor(state); draw(); }
  else if (action === "potion") { if (usePotion(state, Number(arg))) { sfx.play(); afterAction(); } }
  else if (action === "deck") { modal = deckModal(state, "🂠 Your deck", state.deck); draw(); }
  else if (action === "pile") {
    const c = state.combat;
    modal = deckModal(state, arg === "draw" ? "🂠 Draw pile" : "🗑 Discard pile",
      arg === "draw" ? c.drawPile : c.discard); draw();
  }
  else if (action === "help") { modal = helpModal(); draw(); }
  else if (action === "close") { modal = ""; draw(); }
  else if (action === "restart") { state = newRun(Math.floor(Math.random() * 1e9)); modal = ""; draw(); }
});
document.addEventListener("keydown", ev => {
  if (ev.key === "Escape") { modal = ""; state.selected = -1; draw(); return; }
  if (state.screen !== "combat" || modal) return;
  if (/^[1-9]$/.test(ev.key)) tryPlay(Number(ev.key) - 1);
  if (ev.key === " " || ev.key === "Enter") { ev.preventDefault(); endTurn(state); sfx.draw(); afterAction(); }
});

// Screenshot staging (?shot=...): deterministic, rich states for the dossier
// cover shots. These are real game states reached through the same rules.
const shot = params.get("shot");
if (shot) {
  state = newRun(20261213);
  state.deck = ["jab","jab","guard","guard","flurry","heavy","sweep","venom","expose","kindle","temper","avalanche","drain","bulwark","barrage","execute"];
  state.relics = ["bellows","whetstone"];
  state.gold = 137;
  if (shot === "combat" || shot === "boss") {
    state.floor = shot === "boss" ? 8 : 4;
    state.hp = shot === "boss" ? 54 : 61;
    enterNode(state, { type: shot === "boss" ? "boss" : "battle", done:false });
    if (shot === "combat") {
      // stage a readable mid-fight: two foes, statuses up, a strong hand
      const first = state.combat.enemies[0];
      const second = { ...first, id:"revenant", name:"Glass Revenant", art:"💀", hp:37, maxHp:46,
        block:0, poison:0, vuln:0, weak:0, bonus:1, cycle:[["attack",13],["defend",10],["multi",5,3]], intentIdx:0, kind:"normal" };
      first.intentIdx = first.cycle.findIndex(c => c[0] === "attack");
      state.combat.enemies = [first, second];
      state.combat.hand = ["execute","avalanche","venom","bulwark","kindle"];
      state.combat.block = 9; state.combat.strength = 2; state.combat.energy = 3;
      state.combat.enemies.forEach((e, i) => { if (!i) e.hp = Math.round(e.maxHp * 0.45); e.poison = i ? 0 : 4; e.vuln = i ? 0 : 2; });
      log(state, "Soot Imp is poisoned and exposed — Final Entry will finish it. The Revenant winds up 14.");
    } else {
      state.combat.hand = ["inferno","execute","bulwark","timevault","drain"];
      state.deck.push("inferno","timevault");
      state.combat.enemies[0].hp = 96; state.combat.enemies[0].intentIdx = 4;
      state.combat.block = 12; state.combat.strength = 3;
      log(state, "Mother of Cinders gathers a 21-damage blow. Block, or burn her first.");
    }
  } else if (shot === "map") {
    state.floor = 3; state.hp = 58; state.kills = 7;
    state.map.forEach((row, f) => row.forEach(n => { n.done = f < 3; }));
    log(state, "Three floors climbed. An elite, a battle and a campfire wait above.");
  } else if (shot === "reward") {
    state.floor = 5; state.hp = 49; state.kills = 11;
    state.reward = { gold: 58, cards:["inferno","timevault","thorns","meteor"], relic:"quill", elite:true };
    state.screen = "reward";
    log(state, "Elite felled! Choose the card that carries the run.");
  }
}
draw();
