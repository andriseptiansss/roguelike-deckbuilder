// The climb: 9 floors of branching rooms ending at the boss. Each floor offers
// up to three doors; the route you pick is the run you get.
export const NODE_INFO = {
  battle:{ icon:"⚔", label:"Battle",  hint:"Fight for gold and a card" },
  elite: { icon:"💀", label:"Elite",   hint:"Hard fight, relic reward" },
  rest:  { icon:"🔥", label:"Campfire",hint:"Heal or grow stronger" },
  shop:  { icon:"🪙", label:"Peddler", hint:"Spend gold on cards" },
  event: { icon:"❓", label:"Omen",    hint:"A strange choice" },
  boss:  { icon:"👑", label:"BOSS",    hint:"Mother of Cinders waits" },
};
export function buildMap(rng) {
  const rows = [];
  const plan = [
    ["battle","battle","battle"],
    ["battle","event","battle"],
    ["elite","battle","rest"],
    ["battle","shop","battle"],
    ["rest","elite","battle"],
    ["battle","event","elite"],
    ["shop","battle","rest"],
    ["elite","rest","battle"],
    ["boss"],
  ];
  plan.forEach((types, floor) => {
    // shuffle side doors a little so runs differ, keep the shape readable
    const row = types.slice();
    if (row.length === 3 && rng() < 0.5) [row[0], row[2]] = [row[2], row[0]];
    rows.push(row.map((type, col) => ({ floor, col, type, done:false, id:`${floor}-${col}` })));
  });
  return rows;
}
export function availableNodes(map, floor) {
  if (floor >= map.length) return [];
  return map[floor].filter(n => !n.done);
}
