function workers() {
  return people.filter(
    (p) =>
      p !== king && age(p) >= 18 && age(p) < 75 && !office(p) && !p.company,
  );
}
function staff(i) {
  return workers().filter((p) => p.duty === i);
}
function assign(p, i) {
  release(p);
  p.duty = i;
  p.wait = 0;
  p.action = "산책";
  p.path = [];
  p.X = tiles[p.loc].X;
  p.Y = tiles[p.loc].Y;
  p.target = null;
}
function successionJobs() {
  if (!eco.autojobs) return;
  let pool = workers().filter((p) => p.duty == null || p.duty < 0);
  for (let i of [0, 0, 4, 1, 2, 3, 5])
    if (pool.length && staff(i).length < (i === 0 ? 2 : 1))
      assign(pool.shift(), i);
}
function farmland() {
  return houses.filter(
    (b) => b.arch.includes("_farm") && beside(b).some((l) => access.has(l.id)),
  );
}
function outputLimit(i) {
  return Math.max(1, Math.round([12, 18, 16, 10][i] * multiplier(i)));
}
function allotment(p, i) {
  if (p.workDay !== day()) {
    p.workDay = day();
    p.effort = 0;
  }
  return outputLimit(i);
}
function plotSize(b) {
  return b.arch.endsWith("01") ? [-4, -20, 46, 52] : [-40, 2, 34, 34];
}
function plotPos(b, u, v) {
  let [x, y, w, d] = plotSize(b);
  x += u * w;
  y += v * d;
  for (let k = 0; k < b.rot; k++) [x, y] = [-y, x];
  return { X: b.X + (x - y) / 2, Y: b.Y + (x + y) / 4 };
}
function furrow(b, n, r) {
  return plotPos(b, 0.12 + 0.76 * r, n ? 0.8 : 0.2);
}
const distXY = (a, b) => Math.hypot(a.X - b.X, a.Y - b.Y);
function chooseWork(p) {
  let i = p.duty;
  if (
    !(i >= 0 && i < 4) ||
    !allotment(p, i) ||
    age(p) < 18 ||
    age(p) >= 75 ||
    office(p) ||
    p === king ||
    eco.stock[i] + inbound(i) >= limits()[i]
  )
    return false;
  let rest = people.filter((k) => k !== p && k.inside == null),
    busy = rest.filter((k) => k.target != null),
    blocked = new Set(busy.map((k) => k.stand)),
    taken = new Set(busy.map((k) => k.target)),
    avoid = new Set(rest.map((k) => k.path.at(-1) ?? k.loc));
  const avail = (l) => access.has(l.id) && !blocked.has(l.id),
    order = new Set(eco.orders[i]);
  function begin(l, k, n = null) {
    if (!go(p, [k])) return false;
    p.haul = 0;
    p.ripe = !i && !eco.tilled[l.id + "-" + n];
    p.haul = 0;
    p.action = "작업";
    p.target = l.id;
    p.stand = k.id;
    p.lane = n;
    p.goal = null;
    p.duration = p.wait = i ? [0, 9, 10, 11][i] : p.ripe ? 10 : 22;
    return true;
  }
  if (!i) {
    let choices = [];
    for (let b of farmland())
      for (let n of [0, 1]) {
        if (busy.some((q) => q.target === b.id && q.lane === n)) continue;
        let start = furrow(b, n, 0);
        for (let k of beside(b).filter(avail))
          choices.push({
            b,
            n,
            k,
            s:
              distXY(p, k) * 0.17 +
              distXY(k, start) +
              (avoid.has(k.id) ? 60 : 0) -
              (order.has(b.id) ? 1e5 : 0) +
              (taken.has(b.id) ? 7 : 0),
          });
      }
    choices.sort((a, b) => a.s - b.s);
    for (let { b, n, k } of choices) if (begin(b, k, n)) return true;
    return false;
  }
  let sites = houses.filter((b) =>
      b.arch.includes(["", "lumber", "quarry", "mine"][i]),
    ),
    base = sites[(p.id + day()) % sites.length] || p;
  let pool = sources(i)
    .filter((l) => !taken.has(l.id))
    .map((l) => ({
      l,
      s: distXY(l, base) + distXY(l, p) * 0.45 - (order.has(l.id) ? 1e5 : 0),
    }))
    .sort((a, b) => a.s - b.s);
  let best = null,
    score = Infinity;
  for (let { l, s } of pool) {
    if (s >= score) break;
    for (let k of neighbors(l).filter(avail)) {
      let d =
        s +
        distXY(k, p) * 0.5 +
        (avoid.has(k.id) ? 90 : 0) +
        (k.Y < l.Y ? 14 : 0);
      for (let q of busy) {
        let prev = tiles[q.stand];
        d += Math.max(0, 56 - distXY(prev, k)) * 2.2;
        if (
          q.duty &&
          distXY(
            {
              X: k.X + (l.X - k.X) * (i === 1 ? 0.51 : 0.42),
              Y: k.Y + (l.Y - k.Y) * (i === 1 ? 0.51 : 0.42),
            },
            {
              X:
                prev.X +
                (tiles[q.target].X - prev.X) * (q.duty === 1 ? 0.51 : 0.42),
              Y:
                prev.Y +
                (tiles[q.target].Y - prev.Y) * (q.duty === 1 ? 0.51 : 0.42),
            },
          ) < 10
        )
          d = Infinity;
      }
      if (d < score) {
        score = d;
        best = { l, k };
      }
    }
  }
  return !!best && begin(best.l, best.k);
}
function phaseOf(p) {
  return clamp(1 - p.wait / p.duration, 0, 1);
}
function tend(p) {
  let l = tiles[p.target],
    k = tiles[p.stand],
    f = phaseOf(p),
    pos;
  if (p.duty === 0) {
    let b = l.structure,
      r = p.ripe
        ? clamp((f - 0.2) / 0.58, 0, 1)
        : f < 0.12
          ? 0
          : f < 0.34
            ? (f - 0.12) / 0.22
            : f < 0.56
              ? 1 - (f - 0.34) / 0.22
              : f < 0.65
                ? 0
                : f < 0.88
                  ? (f - 0.65) / 0.23
                  : 1;
    pos = furrow(b, p.lane, r);
    p.crossing = p.ripe ? f < 0.2 || f > 0.78 : f < 0.12 || f > 0.88;
  } else {
    pos = l;
    p.dir = C.dirOf(l.X - k.X, l.Y - k.Y);
  }
  let m = p.duty
    ? Math.min(p.duty === 1 ? 0.51 : 0.42, f * 5, (1 - f) * 5)
    : clamp(Math.min(f, 1 - f) / (p.ripe ? 0.2 : 0.12), 0, 1);
  let x = k.X + (pos.X - k.X) * m,
    y = k.Y + (pos.Y - k.Y) * m;
  if (!p.duty && Math.hypot(x - p.X, y - p.Y) > 0.0001)
    p.dir = C.dirOf(x - p.X, y - p.Y);
  p.X = x;
  p.Y = y;
  p.haul = 0;
  if (p.duty > 0 && f >= 0.75) {
    let m = (p.duty === 1 ? 0.51 : 0.42) * clamp((0.9 - f) / 0.15, 0, 1);
    p.X = k.X + (l.X - k.X) * m;
    p.Y = k.Y + (l.Y - k.Y) * m;
    p.dir = C.dirOf(k.X - l.X, k.Y - l.Y);
    p.haul = f < 0.9 ? 1 : 2;
  }
}
function stage(p) {
  if (p.path.length) return tasks[p.duty] + " 이동";
  let f = phaseOf(p);
  return (
    (p.duty
      ? tasks[p.duty]
      : p.ripe
        ? f < 0.2
          ? "밭 진입"
          : f < 0.78
            ? "수확"
            : "수확물 운반"
        : f < 0.12
          ? "밭 진입"
          : f < 0.34
            ? "밭 갈기"
            : f < 0.56
              ? "파종"
              : f < 0.65
                ? "생육 관리"
                : f < 0.88
                  ? "수확"
                  : "수확물 운반") +
    " " +
    Math.floor(f * 100) +
    "%"
  );
}
function sources(i) {
  return terrainStock.filter(
    (l) =>
      !l.structure &&
      l.site == null &&
      (l.stock ?? 1) > 0 &&
      (i === 1
        ? l.obj === "tree"
        : i === 2
          ? l.obj === "rock" && !l.ore
          : l.ore && l.stock > 0),
  );
}
function multiplier(i) {
  let boost =
    i === 0
      ? countB("windmill")
        ? 1.25
        : 1
      : countB(["", "lumber", "quarry", "mine"][i])
        ? 1.5
        : 1;
  return boost * (eco.trust < 40 ? 0.8 : 1) * (eco.missing > 0 ? 0.8 : 1);
}
