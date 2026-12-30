const stores = () => [
  castle,
  ...houses.filter((b) => b.arch.includes("warehouse")),
];
const doors = (b) =>
  b === castle ? [gate] : beside(b).filter((l) => access.has(l.id));
const bin = (b) => (eco.bins[b.id] ??= [0, 0, 0, 0]);
const binLimit = (b, i) =>
  b === castle
    ? [90, 120, 120, 80][i]
    : [120, 150, 150, 100][i] * (b.arch.endsWith("02") ? 2 : 1);
const depotName = (b) =>
  b === castle ? "왕궁" : "창고 " + stores().indexOf(b);
const freeSpace = (b, i) =>
  binLimit(b, i) -
  bin(b)[i] -
  eco.loads.reduce((a, q) => a + (q.to === b.id && q.i === i ? q.n : 0), 0);
function withdraw(i, n, b) {
  for (let k of b ? [b] : stores()) {
    let v = Math.min(n, bin(k)[i]);
    bin(k)[i] -= v;
    eco.stock[i] -= v;
    n -= v;
    if (n <= 0) break;
  }
}
function put(i, n, b) {
  let total = 0;
  for (let k of b ? [b] : stores()) {
    let v = Math.max(0, Math.min(n, freeSpace(k, i)));
    bin(k)[i] += v;
    eco.stock[i] += v;
    total += v;
    n -= v;
    if (n <= 0) break;
  }
  return total;
}
function trip(loc, goals) {
  if (!goals.length) return null;
  let path = pathTo({ loc }, goals);
  if (!path.length && !goals.some((k) => k.id === loc)) return null;
  return {
    path,
    end: path.at(-1) ?? loc,
    cost: path.reduce((a, id) => a + (isRoad(tiles[id]) ? 5 : 9), 0),
  };
}
function dispatchMaterials(b) {
  let choices = stores()
    .map((k) => {
      let r = doors(k)
        .map((l) => ({ l, t: trip(l.id, beside(b)) }))
        .filter((x) => x.t)
        .sort((a, b) => a.t.cost - b.t.cost)[0];
      return r && { ...r, k };
    })
    .filter(Boolean)
    .sort((a, b) => a.t.cost - b.t.cost);
  let need = bill(b.arch).slice();
  for (let { k, l } of choices) {
    let box;
    for (let i = 1; i <= 3; i++) {
      let n = Math.min(bin(k)[i], need[i - 1]);
      withdraw(i, n, k);
      need[i - 1] -= n;
      while (n > 0) {
        if (!box || box.n === 24) {
          box = {
            key: ++haulId,
            kind: "build",
            site: b.id,
            from: k.id,
            loc: l.id,
            i: -1,
            n: 0,
            items: [0, 0, 0, 0],
            owner: null,
            loaded: false,
            since: t,
          };
          eco.loads.push(box);
        }
        let v = Math.min(24 - box.n, n);
        box.items[i] += v;
        box.n += v;
        n -= v;
      }
    }
  }
}
function destination(q) {
  if (q.kind === "build") {
    let b = projects.find((b) => b.id === q.site);
    return b && trip(q.loc, beside(b));
  }
  let bins = stores().filter((k) => freeSpace(k, q.i) > 0);
  const tier = (k) => (k === castle ? 0 : k.arch.endsWith("00") ? 1 : 2),
    top = Math.max(...bins.map(tier));
  bins = bins.filter((k) => tier(k) === top);
  let whole = bins.filter((k) => freeSpace(k, q.i) >= q.n);
  if (whole.length) bins = whole;
  let route = trip(q.loc, bins.flatMap(doors));
  if (!route) return;
  let b = bins.find((k) => doors(k).some((l) => l.id === route.end));
  return { ...route, to: b.id, n: Math.min(q.n, freeSpace(b, q.i)) };
}
function findHaul(p) {
  let best,
    score = Infinity,
    cache = new Map();
  for (let q of eco.loads) {
    if (q.owner != null) continue;
    if (!cache.has(q.loc)) cache.set(q.loc, trip(p.loc, [tiles[q.loc]]));
    let pick = cache.get(q.loc);
    if (!pick) continue;
    let dest = destination(q);
    if (!dest) continue;
    let urgent = q.i === 0 && eco.stock[0] < people.length * eco.ration;
    let cost =
      pick.cost +
      dest.cost -
      (urgent ? 1e5 : q.site != null ? 30 : 0) -
      Math.max(0, t - q.since) * 0.55;
    if (cost < score) {
      best = { q, pick, dest };
      score = cost;
    }
  }
  if (!best) return false;
  let { q, pick, dest } = best;
  if (q.kind === "goods") {
    if (dest.n < q.n) {
      eco.loads.push({ ...q, key: ++haulId, n: q.n - dest.n });
      q.n = dest.n;
    }
    q.to = dest.to;
  }
  q.preview = dest.path;
  q.end = dest.end;
  q.owner = p.id;
  p.path = pick.path;
  let first = tiles[p.path[0] ?? dest.path[0]];
  p.turn = first ? C.dirOf(first.X - p.X, 2 * (first.Y - p.Y)) : p.dir;
  p.pick = q.key;
  p.action = "수거";
  p.wait = 0;
  return true;
}
function transit(p) {
  let q = shipment(p);
  if (!q) {
    resetTask(p);
    return;
  }
  let site = projects.find((b) => b.id === q.site),
    depot = stores().find((b) => b.id === q.to);
  if (!q.loaded) {
    if (!go(p, site ? beside(site) : depot ? doors(depot) : [])) {
      release(p);
      return;
    }
    q.end = p.path.at(-1) ?? p.loc;
    q.loaded = true;
    p.pick = null;
    p.cargo = q.key;
    p.action = site ? "자재 운송" : "입고 운송";
    return;
  }
  if (site) site.delivered += q.n;
  else {
    delete q.to;
    let v = put(q.i, q.n, depot);
    eco.ledger[q.i] += v;
  }
  eco.loads.splice(eco.loads.indexOf(q), 1);
  eco.trips++;
  resetTask(p);
  p.wait = 0.4;
}
function shipment(p) {
  return eco.loads.find((q) => q.key === (p.cargo ?? p.pick));
}
function manifest(q) {
  return q.items
    ? q.items
        .map((v, i) => (v ? goods[i] + " " + v : ""))
        .filter(Boolean)
        .join(" · ")
    : (q.ore || goods[q.i]) + " " + q.n;
}
function itinerary(q) {
  let a = tiles[q.loc],
    start = q.dropped
      ? "임시 하역지"
      : q.kind === "build"
        ? depotName(tiles[q.from].structure)
        : ["밭", "벌목지", "채석지", "광맥"][q.i];
  let b = projects.find((b) => b.id === q.site),
    end = b
      ? A.meta(b.arch).name + " 공사장"
      : depotName(tiles[q.to].structure),
    l = tiles[q.end];
  return (
    start + " (" + a.x + "," + a.y + ") → " + end + " (" + l.x + "," + l.y + ")"
  );
}
function inventory(b) {
  return goods
    .map(
      (g, i) => g + " " + Number(bin(b)[i].toFixed(2)) + "/" + binLimit(b, i),
    )
    .join(" · ");
}
function traceCart(c) {
  let p = selected,
    q = p.name && shipment(p);
  if (!q) return;
  let line = (start, ids, col) => {
    c.save();
    c.beginPath();
    c.moveTo(start.X, start.Y);
    for (let id of ids) c.lineTo(tiles[id].X, tiles[id].Y);
    c.lineWidth = 5 / z;
    c.strokeStyle = "#16242dbb";
    c.stroke();
    c.lineWidth = 2.5 / z;
    c.strokeStyle = col;
    c.setLineDash([6 / z, 3 / z]);
    c.stroke();
    let l = tiles[ids.at(-1)] || start;
    c.beginPath();
    c.arc(l.X, l.Y, 5 / z, 0, 7);
    c.fillStyle = col;
    c.fill();
    c.restore();
  };
  line(p, p.path, q.loaded ? "#ffda68" : "#a0fff6");
  if (!q.loaded) line(tiles[q.loc], q.preview, "#ffda68");
}
