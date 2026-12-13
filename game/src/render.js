// DOM rendering for Ember Ledger: one function per screen, all state in combat.js.
// Clicks are reported through data-action attributes that main.js delegates.
import { CARDS, cardNeedsTarget } from "./cards.js";
import { intentLabel } from "./enemies.js";
import { NODE_INFO } from "./map.js";
import { RELICS, livingEnemies } from "./combat.js";

const esc = s => String(s).replace(/[&<>"]/g, ch => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" }[ch]));
export function hpBar(hp, max, cls = "") {
  const pct = Math.max(0, Math.min(100, Math.round(hp / max * 100)));
  return `<div class="hpbar ${cls}"><div class="hpfill" style="width:${pct}%"></div><span>${hp} / ${max} HP</span></div>`;
}
export function cardHtml(id, opts = {}) {
  const c = CARDS[id];
  const cls = ["card", c.type, c.rarity, opts.selected ? "selected" : "", opts.unaffordable ? "dim" : "", opts.big ? "big" : ""].join(" ");
  return `<button class="${cls}" ${opts.action ? `data-action="${opts.action}" data-arg="${opts.arg ?? ""}"` : ""} ${opts.disabled ? "disabled" : ""} title="${esc(c.name)} — ${esc(c.text)}">
    <span class="cost">${c.cost}</span>
    ${opts.hotkey ? `<span class="hotkey">${opts.hotkey}</span>` : ""}
    <span class="card-name">${c.name}</span>
    <span class="card-art">${c.art}</span>
    <span class="card-type">${c.icon} ${c.type} · ${c.rarity}</span>
    <span class="card-text">${c.text}</span>
  </button>`;
}
function header(state) {
  const relics = state.relics.map(id => `<span class="relic" title="${RELICS[id].name}: ${RELICS[id].text}">${RELICS[id].icon} ${RELICS[id].name}</span>`).join("");
  const potions = state.potions.map((p, i) =>
    `<button class="potion" data-action="potion" data-arg="${i}" title="Use potion">${p === "heal" ? "🧪 Heal 15" : p === "energy" ? "⚡ +2 Energy" : "💥 10 to all"}</button>`).join("");
  return `<header id="topbar">
    <div class="brand">🔥 EMBER LEDGER <small>a roguelike deckbuilder</small></div>
    <div class="stat hp">❤ ${state.hp}/${state.maxHp}</div>
    <div class="stat gold">🪙 ${state.gold}</div>
    <div class="stat">🏯 Floor ${Math.min(state.floor + 1, 9)} / 9</div>
    <button class="stat btn" data-action="deck">🂠 Deck ${state.deck.length}</button>
    <div class="relics">${relics}</div>
    <div class="potions">${potions}</div>
    <button class="stat btn" data-action="help">? How to play</button>
    <button class="stat btn" data-action="restart">↻ New run</button>
  </header>`;
}
function logHtml(state) {
  return `<aside id="log"><h3>📜 Ledger</h3>${state.log.slice(0, 9).map(m => `<p>${esc(m)}</p>`).join("")}</aside>`;
}
function enemyHtml(state, e, idx) {
  const intent = intentLabel(e.cycle[e.intentIdx % e.cycle.length], e.bonus);
  const statuses = [
    e.block ? `🛡 ${e.block}` : "", e.poison ? `☠ ${e.poison}` : "",
    e.vuln ? `◎ Vulnerable ${e.vuln}` : "", e.weak ? `☁ Weak ${e.weak}` : "",
    e.bonus ? `↑ +${e.bonus} dmg` : "",
  ].filter(Boolean).join(" · ");
  const targetable = state.selected >= 0;
  return `<button class="enemy ${e.dead ? "dead" : ""} ${targetable && !e.dead ? "targetable" : ""}" data-action="enemy" data-arg="${idx}" ${e.dead ? "disabled" : ""}>
    <span class="intent" title="${intent.text}">${intent.icon} ${intent.short.replace(/^\S+ /, "")}<small>${intent.text}</small></span>
    <span class="enemy-art">${e.dead ? "💨" : e.art}</span>
    <span class="enemy-name">${e.name}${e.kind === "elite" ? " ★" : e.kind === "boss" ? " 👑" : ""}</span>
    ${hpBar(Math.max(0, e.hp), e.maxHp, "enemy-hp")}
    <span class="statuses">${statuses || "&nbsp;"}</span>
    ${targetable && !e.dead ? `<span class="target-hint">🎯 click to strike</span>` : ""}
  </button>`;
}
function combatHtml(state) {
  const c = state.combat;
  const orbs = Array.from({ length: Math.max(c.maxEnergy, c.energy) }, (_, i) =>
    `<span class="orb ${i < c.energy ? "full" : ""}">◆</span>`).join("");
  const hand = c.hand.map((id, i) => cardHtml(id, {
    action:"card", arg:i, hotkey:i + 1, selected: state.selected === i,
    unaffordable: CARDS[id].cost > c.energy,
  })).join("");
  const pstatus = [c.block ? `🛡 Block ${c.block}` : "", c.strength ? `💪 Strength ${c.strength}` : "",
    c.plating ? `🛠 Plating ${c.plating}` : "", c.thorns ? `🌹 Thorns ${c.thorns}` : "",
    c.weak ? `☁ Weak ${c.weak}` : ""].filter(Boolean).join(" · ");
  const sel = state.selected >= 0 ? CARDS[c.hand[state.selected]] : null;
  return `<main id="combat">
    <section id="arena">
      <div id="player">
        <div class="player-art">🧥</div>
        <div class="player-name">The Ledger Keeper</div>
        ${hpBar(state.hp, state.maxHp)}
        <div class="statuses">${pstatus || "&nbsp;"}</div>
        <div id="energy" title="Energy: spend it on cards, refills each turn">${orbs}<b>${c.energy}/${c.maxEnergy} Energy</b></div>
        <div class="piles">
          <button data-action="pile" data-arg="draw">🂠 Draw ${c.drawPile.length}</button>
          <button data-action="pile" data-arg="discard">🗑 Discard ${c.discard.length}</button>
          <span>✖ Exhaust ${c.exhaust.length}</span>
        </div>
      </div>
      <div id="enemies">${c.enemies.map((e, i) => enemyHtml(state, e, i)).join("")}</div>
      ${logHtml(state)}
    </section>
    <div id="prompt">${sel ? `🎯 <b>${sel.name}</b> chosen — click an enemy to strike (Esc to cancel)` :
      `Turn ${c.turn} · Click a card to play it · keys 1–${c.hand.length} select · Space ends turn`}</div>
    <section id="handrow">
      <div id="hand">${hand || `<p class="empty">No cards in hand — end your turn.</p>`}</div>
      <button id="endturn" data-action="endturn">END TURN ⏭<small>enemy intents resolve</small></button>
    </section>
  </main>`;
}
function mapHtml(state) {
  const rows = state.map.map((row, floor) => {
    const nodes = row.map(n => {
      const info = NODE_INFO[n.type];
      const avail = floor === state.floor && !n.done;
      return `<button class="node ${n.type} ${avail ? "avail" : ""} ${n.done || floor < state.floor ? "done" : ""}"
        ${avail ? `data-action="node" data-arg="${n.id}"` : "disabled"} title="${info.label}: ${info.hint}">
        <span class="node-icon">${floor < state.floor || n.done ? "✓" : info.icon}</span>
        <span class="node-label">${info.label}</span><small>${info.hint}</small></button>`;
    }).join("");
    return `<div class="maprow ${floor === state.floor ? "current" : ""}"><span class="floorlabel">Floor ${floor + 1}</span>${nodes}</div>`;
  }).reverse().join("");
  const counts = {};
  for (const id of state.deck) counts[id] = (counts[id] || 0) + 1;
  const deckList = Object.entries(counts).sort((a, b) => CARDS[a[0]].name.localeCompare(CARDS[b[0]].name))
    .map(([id, n]) => `<li>${CARDS[id].icon} ${CARDS[id].name} <b>×${n}</b> <small>(${CARDS[id].cost}◆)</small></li>`).join("");
  return `<main id="mapwrap">
    <section id="map"><h2>🗺 Choose your next room</h2><p class="sub">Nine floors. Every door is a different run — elites pay relics, campfires heal, the peddler sells power.</p>${rows}</section>
    <aside id="runpanel"><h3>🂠 Your deck (${state.deck.length})</h3><ul>${deckList}</ul>
      <h3>Run</h3><p>❤ ${state.hp}/${state.maxHp} · 🪙 ${state.gold} gold<br>⚔ ${state.kills} foes felled · seed ${state.seed}</p>${logHtml(state)}</aside>
  </main>`;
}
function rewardHtml(state) {
  const r = state.reward;
  return `<main class="choice"><h2>🏆 Victory! +${r.gold} gold</h2>
    ${r.relic ? `<p class="relic-banner">${RELICS[r.relic].icon} Elite relic claimed: <b>${RELICS[r.relic].name}</b> — ${RELICS[r.relic].text}</p>` : ""}
    <p class="sub">Choose one card to add to your deck — this choice shapes the rest of the run.</p>
    <div class="cardrow">${r.cards.map(id => cardHtml(id, { action:"reward", arg:id, big:true })).join("")}</div>
    <button class="wide" data-action="reward" data-arg="">Skip — keep the deck lean</button></main>`;
}
function restHtml(state) {
  return `<main class="choice"><h2>🔥 Campfire</h2><p class="sub">The stairs pause. Choose one:</p>
    <div class="options">
      <button data-action="rest" data-arg="heal">😴 Rest<small>Heal 35% of max HP (${Math.round(state.maxHp * 0.35)} HP)</small></button>
      <button data-action="rest" data-arg="grow">💪 Temper<small>+8 max HP, permanently</small></button>
      <button data-action="rest" data-arg="sharpen">⚒ Forge<small>Craft a random relic</small></button>
    </div></main>`;
}
function shopHtml(state) {
  const s = state.shop;
  const cards = s.cards.map((item, i) => `<div class="shopitem">${cardHtml(item.id, { big:true })}
    <button data-action="buy" data-arg="${i}" ${item.sold || state.gold < item.price ? "disabled" : ""}>${item.sold ? "Sold" : `🪙 ${item.price}`}</button></div>`).join("");
  return `<main class="choice"><h2>🪙 The Peddler</h2><p class="sub">You have <b>${state.gold} gold</b>. Cards join your deck at once.</p>
    <div class="cardrow">${cards}</div>
    <div class="options">
      <button data-action="buyheal" ${state.gold < s.healPrice ? "disabled" : ""}>🧪 Healing draught<small>Heal 25 HP · 🪙 ${s.healPrice}</small></button>
      ${s.relic ? `<button data-action="buyrelic" ${state.gold < s.relicPrice ? "disabled" : ""}>${RELICS[s.relic].icon} ${RELICS[s.relic].name}<small>${RELICS[s.relic].text} · 🪙 ${s.relicPrice}</small></button>` : ""}
      <button data-action="leave">🚪 Climb on<small>Leave the peddler</small></button>
    </div></main>`;
}
function eventHtml(state) {
  const ev = state.event;
  return `<main class="choice"><h2>${ev.title}</h2><p class="sub">${ev.text}</p>
    <div class="options">${ev.choices.map(([label, key]) =>
      `<button data-action="event" data-arg="${key}">${label}</button>`).join("")}</div></main>`;
}
function endHtml(state, won) {
  return `<main class="choice end"><div class="endart">${won ? "👑" : "💀"}</div>
    <h2>${won ? "The ledger balances!" : "The ledger closes…"}</h2>
    <p class="sub">${won ? "Mother of Cinders is ash and the nine floors go quiet. You win this run." :
      `You fell on floor ${state.floor + 1}. The deck remembers; climb again.`}</p>
    <p class="stats">⚔ ${state.kills} foes felled · 🂠 ${state.deck.length} cards built · 🪙 ${state.gold} gold · ❤ ${state.hp}/${state.maxHp} · seed ${state.seed}</p>
    <button class="wide" data-action="restart">↻ Start a new run</button></main>`;
}
export function render(state) {
  let body = "";
  if (state.screen === "combat") body = combatHtml(state);
  else if (state.screen === "map") body = mapHtml(state);
  else if (state.screen === "reward") body = rewardHtml(state);
  else if (state.screen === "rest") body = restHtml(state);
  else if (state.screen === "shop") body = shopHtml(state);
  else if (state.screen === "event") body = eventHtml(state);
  else if (state.screen === "victory") body = endHtml(state, true);
  else if (state.screen === "defeat") body = endHtml(state, false);
  return header(state) + body;
}
export function deckModal(state, title, ids) {
  const counts = {};
  for (const id of ids) counts[id] = (counts[id] || 0) + 1;
  const rows = Object.entries(counts).map(([id, n]) =>
    `<div class="deckrow">${cardHtml(id)}<b>×${n}</b></div>`).join("");
  return `<div id="modal"><div class="modalbox"><h2>${title} (${ids.length})</h2>
    <div class="deckgrid">${rows || "<p>Empty.</p>"}</div>
    <button class="wide" data-action="close">Close (Esc)</button></div></div>`;
}
export function helpModal() {
  return `<div id="modal"><div class="modalbox help"><h2>🔥 How to play Ember Ledger</h2>
    <p><b>Goal:</b> climb 9 floors of branching rooms and defeat the Mother of Cinders.</p>
    <p><b>Combat:</b> you have <b>3 Energy ◆</b> each turn and draw 5 cards. Click a card to play it;
    attack cards ask you to click a target enemy. <b>Block 🛡</b> soaks damage and fades at your next turn.
    The badge above each enemy is its <b>intent</b> — exactly what it will do when you end your turn, so plan around it.</p>
    <p><b>Build:</b> after every victory pick 1 of 3 cards (or skip). Elites grant relics, campfires heal,
    the peddler sells cards, omens gamble. Potions in the top bar are free to use.</p>
    <p><b>Keys:</b> 1–9 select a card, Space/Enter ends the turn, Esc cancels. Death ends the run — a new seed, a new deck.</p>
    <button class="wide" data-action="close">Close (Esc)</button></div></div>`;
}
export { cardNeedsTarget, livingEnemies };
