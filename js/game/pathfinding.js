// 건물 출입구와 이동 경로
let rotation = 0,
  projects = [],
  roads = [],
  roadMode = false,
  roadStart = null,
  roadLine = [],
  walkingArea = [],
  haulId = 0;
const degree = (b) => 90 * (b.rot || 0) + '°',
  isRoad = (l) => l.obj === 'road' || l.paved;
const inbound = (i) => eco.loads.reduce((s, q) => s + (q.i === i ? q.n : 0), 0);
const deposits = () => [
  gate,
  ...houses
    .filter((b) => b.arch.includes('warehouse'))
    .flatMap((b) => beside(b).filter((l) => access.has(l.id))),
];
const lotOf = (p) => dwellings()[p.res] || houses[0];
function entrance(h) {
  let points = beside(h).filter((k) => access.has(k.id));
  let r = h.rot || 0;
  return (
    points.sort((a, b) => {
      let f = (k) => [k.y, -k.x, -k.y, k.x][r] * 8 - Math.abs(k.X - h.X) / 20;
      return f(b) - f(a);
    })[0] || gate
  );
}
function pathTo(p, candidates, plain = false) {
  let goals = new Set(candidates.filter((l) => l?.walk).map((l) => l.id));
  if (!goals.size || goals.has(p.loc)) return [];
  let dist = new Map([[p.loc, 0]]),
    back = new Map(),
    heap = [[0, p.loc]];
  function push(pair) {
    let k = heap.length;
    heap.push(pair);
    while (k) {
      let prev = (k - 1) >> 1;
      if (heap[prev][0] <= pair[0]) break;
      heap[k] = heap[prev];
      k = prev;
    }
    heap[k] = pair;
  }
  while (heap.length) {
    let [cost, id] = heap[0],
      tail = heap.pop();
    if (heap.length) {
      let k = 0;
      while (k * 2 + 1 < heap.length) {
        let j = k * 2 + 1;
        if (j + 1 < heap.length && heap[j + 1][0] < heap[j][0]) j++;
        if (heap[j][0] >= tail[0]) break;
        heap[k] = heap[j];
        k = j;
      }
      heap[k] = tail;
    }
    if (cost !== dist.get(id)) continue;
    if (goals.has(id)) {
      let out = [];
      while (id !== p.loc) {
        out.push(id);
        id = back.get(id);
      }
      return out.reverse();
    }
    for (let l of neighbors(tiles[id]))
      if (l.walk) {
        let d = cost + (!plain && isRoad(l) ? 5 : 9);
        if (d < (dist.get(l.id) ?? Infinity)) {
          back.set(l.id, id);
          dist.set(l.id, d);
          push([d, l.id]);
        }
      }
  }
  return [];
}
function go(p, candidates) {
  let path = pathTo(p, candidates);
  if (!path.length && !candidates.some((l) => l?.id === p.loc)) return false;
  p.path = path;
  p.wait = 0;
  return true;
}
function resetTask(p) {
  delete p.turn;
  p.action = '산책';
  p.wait = 0;
  p.target = p.lane = p.stand = null;
  p.crossing = false;
  p.goal = null;
  p.build = null;
  p.pick = null;
  p.cargo = null;
  p.returning = false;
}
function release(p) {
  for (let q of eco.loads)
    if (q.owner === p.id) {
      q.owner = null;
      if (q.loaded) {
        q.loc = p.loc;
        q.dropped = true;
      }
      q.loaded = false;
      delete q.to;
      delete q.preview;
      delete q.end;
    }
  resetTask(p);
}
function headHome(p, rest = false) {
  if (p.inside != null || p.returning) return;
  p.path = [];
  p.X = tiles[p.loc].X;
  p.Y = tiles[p.loc].Y;
  release(p);
  let h = lotOf(p),
    door = entrance(h);
  if (go(p, [door])) {
    p.resting = rest;
    p.returning = true;
    p.action = '귀가';
    p.homeTarget = h.id;
  }
}
function enterHome(p) {
  p.returning = false;
  p.inside = p.homeTarget;
  p.action = p.resting ? '휴식' : '취침';
  p.wait = 0;
  p.goal = null;
  let h = tiles[p.inside].structure;
  p.X = h.X;
  p.Y = h.Y;
}
function outside(p) {
  p.inside = null;
  p.X = tiles[p.loc].X;
  p.Y = tiles[p.loc].Y;
  resetTask(p);
  p.wait = rand() * 2;
}
