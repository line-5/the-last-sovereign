function give(i, amount) {
  let room = Math.max(0, limits()[i] - eco.stock[i]),
    v = Math.min(room, amount);
  v = put(i, v);
  eco.ledger[i] += v;
  if (!i) eco.wasted += amount - v;
  return v;
}
function extract(l, i, n, field = false) {
  if (
    !l ||
    l.structure ||
    l.site != null ||
    l.obj !== (i === 1 ? "tree" : "rock") ||
    !!l.ore !== (i === 3)
  )
    return 0;
  let stock = l.stock ?? (i === 1 ? 12 : 48),
    v = field ? Math.min(stock, n) : give(i, Math.min(stock, n));
  if (v <= 0) return 0;
  if (field) {
    l.cutAt = wind;
    l.removed = v;
    HarvestAssets.emit(i === 1 ? "axe" : "pick", l.X, l.Y - 3, 0.62);
  }
  l.stock = stock - v;
  eco.changes[l.id] = {
    stock: l.stock,
    regrow: !l.stock && i === 1 ? day() + 18 : null,
  };
  if (!l.stock) {
    eco.orders[i] = eco.orders[i].filter((id) => id !== l.id);
    deplete(l);
    updateAccess();
  }
  return v;
}
function deplete(l) {
  if (l.obj === "tree") {
    l.obj = "stump";
    l.art = groups.stump[l.id % groups.stump.length];
    l.scale = 0.5;
  } else {
    l.obj = "spent";
    l.ore = null;
    l.art = groups.stone[l.id % groups.stone.length];
    l.scale = 0.45;
    veins = veins.filter((k) => k !== l);
  }
  l.walk = l.h >= 3 && l.h <= 8;
  zoneTime = -1;
}
function restoreResources() {
  for (let [id, d] of Object.entries(eco.changes)) {
    let l = tiles[id];
    l.stock = d.stock;
    if (!d.stock) deplete(l);
  }
}
function regrow() {
  let changed = false;
  for (let [id, d] of Object.entries(eco.changes))
    if (d.regrow && day() >= d.regrow) {
      let l = tiles[id];
      if (l.structure || l.site != null || l.paved) {
        delete eco.changes[id];
        continue;
      }
      if (
        people.some((p) => p.loc === l.id || p.path.includes(l.id)) ||
        eco.loads.some((q) => q.loc === l.id)
      )
        continue;
      let connected = reach(new Set([l.id]));
      if (
        eco.loads.some(
          (q) => !connected.has(q.loc) || q.preview?.includes(l.id),
        ) ||
        people.some((p) => access.has(p.loc) && !connected.has(p.loc)) ||
        [...houses, ...projects].some(
          (b) => !beside(b).some((k) => connected.has(k.id)),
        )
      )
        continue;
      changed = true;
      l.obj = "tree";
      l.walk = false;
      l.art = groups.pine[id % groups.pine.length];
      l.scale = 0.41;
      l.stock = 12;
      delete eco.changes[id];
      zoneTime = -1;
    }
  if (changed) updateAccess();
}
function eat() {
  let needed = people.length * 0.5 * eco.ration,
    v = Math.min(needed, eco.stock[0]);
  eco.used += v;
  withdraw(0, v);
  let missing = v + 1e-6 < needed;
  eco.missing = missing ? eco.missing + 1 : 0;
  for (let p of people) {
    p.fed = !missing;
    if (missing) p.food = Math.min(p.food, 15);
    else p.food = Math.min(100, p.food + 30 * eco.ration);
  }
  if (missing) {
    eco.trust = Math.max(0, eco.trust - 4);
    if (eco.missing === 1) {
      notify("배급 부족 · 농부를 늘리세요");
      writeLog("식량 부족으로 배급이 끊겼습니다.", []);
    }
  }
  if (eco.missing >= 6) {
    finished = true;
    pace(0);
    writeLog("여섯 번 연속 배급 실패 · 왕국 해체", []);
    keys = {};
    notify("기근으로 왕국 해체 · 메뉴에서 새 세계 생성");
  }
}
function closeDay() {
  calendar();
  eco.trips = 0;
  eco.report = { got: [...eco.ledger], used: eco.used, wasted: eco.wasted };
  eco.ledger = [0, 0, 0, 0];
  eco.used = eco.wasted = 0;
  if (eco.ration < 1) eco.trust = Math.max(0, eco.trust - 1);
  else if (!eco.missing && eco.queue.length <= 4 && eco.trust < 75) eco.trust++;
  regrow();
  successionJobs();
  stateDay();
}
