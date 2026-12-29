// 자원, 거주, 외출
const goods = ['식량', '목재', '석재', '광물'],
  tasks = ['농사', '벌목', '채석', '채굴', '운송', '건설'],
  specialty = ['farmer', 'lumberjack', 'miner', 'miner'];
let eco,
  castle,
  gate,
  terrainStock = [],
  pendingTrip = false,
  hoverTile = null,
  zone = [],
  zoneTime = -1,
  access = new Set();
const countB = (s) => houses.filter((b) => b.arch.includes('_' + s)).length;
function limits() {
  let n = countB('warehouse_01') + countB('warehouse_02') * 2;
  return [90 + 120 * n, 120 + 150 * n, 120 + 150 * n, 80 + 100 * n];
}
function bill(id) {
  let k = id.slice(9).replace(/_0\d$/, '');
  return (
    {
      thatch: [8, 2, 0],
      wood: [15, 5, 0],
      stone: [12, 18, 2],
      farm: [14, 6, 0],
      lumber: [10, 5, 0],
      mine: [17, 12, 0],
      quarry: [12, 6, 0],
      warehouse: id.endsWith('02') ? [22, 26, 5] : [25, 10, 0],
      windmill: [20, 14, 4],
      well: [4, 8, 0],
      palace: [70, 80, 35],
      church: [35, 42, 12],
      noble: [29, 32, 10],
      barracks: [22, 17, 8],
      market: [20, 10, 1],
      smithy: [16, 15, 5],
      tavern: [19, 14, 3],
    }[k] || [16, 8, 0]
  );
}
function costText(id) {
  return bill(id)
    .map((v, i) => (v ? goods[i + 1] + ' ' + v : ''))
    .filter(Boolean)
    .join(' · ');
}
function shortage(id) {
  return bill(id)
    .map((v, i) =>
      v > eco.stock[i + 1] ? goods[i + 1] + ' ' + Math.ceil(v - eco.stock[i + 1]) : '',
    )
    .filter(Boolean)
    .join(', ');
}
function benefits(id) {
  let k = id.slice(9).replace(/_0\d$/, '');
  return (
    {
      farm: '농부 2명 추가 배치 가능',
      lumber: '벌목 수확 +50%',
      quarry: '채석 수확 +50%',
      mine: '광물 수확 +50%',
      windmill: '식량 수확 +25%',
      warehouse: '저장 한도 증가',
      thatch: '주거 +5명',
      wood: '주거 +5명',
      stone: '주거 +5명',
      noble: '주거 +5명',
      palace: '주거 +5명',
      market: '주민 식사 장소',
      tavern: '주민 식사 장소',
    }[k] || '마을 시설'
  );
}
function reach(blocked = new Set()) {
  let q = [gate],
    seen = new Set([gate.id]);
  for (let i = 0; i < q.length; i++)
    for (let l of neighbors(q[i]))
      if (l.walk && !blocked.has(l.id) && !seen.has(l.id)) {
        seen.add(l.id);
        q.push(l);
      }
  return seen;
}
function familyUnits() {
  let roots = new Map(people.map((p) => [p, p]));
  function root(p) {
    while (p !== roots.get(p)) p = roots.get(p);
    return p;
  }
  function link(a, b) {
    if (roots.has(b)) roots.set(root(a), root(b));
  }
  for (let p of people) {
    if (p.partner != null) link(p, archive[p.partner]);
    if (age(p) < 18) {
      let parent = p.parents.map((i) => archive[i]).find((q) => roots.has(q));
      if (parent) link(p, parent);
      else if (p.parents.length) {
        let sib = people
          .filter((q) => q !== p && q.parents.some((i) => p.parents.includes(i)))
          .sort((a, b) => age(b) - age(a))[0];
        if (sib) link(p, sib);
      }
    }
  }
  let groups = new Map();
  for (let p of people) {
    let k = root(p);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(p);
  }
  return [...groups.values()];
}
function residentsOf(b) {
  return people.filter((p) => lotOf(p) === b);
}
function houseStatus(b) {
  let a = residentsOf(b),
    inside = a.filter((p) => (p === king ? atDesk() : p.inside === b.id));
  return (
    '거주 ' +
    a.length +
    '/5 · 재실 ' +
    inside.length +
    '명' +
    (a.length
      ? '\n' + a.map((p) => p.name + (inside.includes(p) ? ' ✓' : '')).join(' · ')
      : ' · 빈집')
  );
}
function relocate(p, i) {
  if (p.res === i) return;
  p.res = i;
  if (p === king) return;
  if (p.inside != null || p.returning) {
    let rest = p.resting;
    if (p.inside != null) outside(p);
    p.returning = false;
    headHome(p, rest);
  }
}
function settle() {
  if (finished || !people.length) return;
  let homes = dwellings(),
    palace = homes.indexOf(castle),
    groups = homes.map(() => []),
    units = familyUnits(),
    assigned = new Map();
  let rank = (p) => (p === king ? 0 : p.partner != null ? 1 : age(p) < 18 ? 2 : 3);
  units.sort((a, b) => Number(b.includes(king)) - Number(a.includes(king)) || b.length - a.length);
  for (let unit of units) {
    let left = unit.slice().sort((a, b) => rank(a) - rank(b) || age(a) - age(b)),
      anchor = null;
    while (left.length) {
      let best = -Infinity,
        idx = -1;
      for (let i = 0; i < homes.length; i++) {
        let placed = groups[i],
          room = 5 - placed.length;
        if (!room) continue;
        if (left.includes(king) && i !== palace) continue;
        let same = left.filter((p) => p.res === i).length,
          kin = placed.some((q) =>
            unit.some(
              (p) =>
                q.parents.includes(p.id) ||
                p.parents.includes(q.id) ||
                p.parents.some((id) => q.parents.includes(id)),
            ),
          );
        let score =
          Math.min(room, left.length) * 1e6 +
          (i === palace && !unit.includes(king) ? -50000 : 0) +
          (placed.length ? (kin ? (unit.length > 1 ? -750 : 600) : -1800) : 0) +
          same * 90;
        if (left.some((p) => p.preferredHome === i)) score += 5000;
        if (
          placed.length &&
          unit.length > 1 &&
          homes.some((b, j) => !groups[j].length && b !== castle)
        )
          score -= 650;
        if (!anchor && left.length > 1)
          for (let p of left)
            for (let parent of p.parents)
              for (let sibling of people)
                if (sibling.parents.includes(parent) && assigned.has(sibling.id))
                  score -= distXY(homes[i], homes[assigned.get(sibling.id)]) * 0.75;
        if (anchor) score -= distXY(homes[i], anchor) * 20;
        for (let p of left)
          for (let id of p.parents)
            if (assigned.has(id)) score -= distXY(homes[i], homes[assigned.get(id)]) * 0.15;
        if (score > best) {
          best = score;
          idx = i;
        }
      }
      if (idx < 0) break;
      anchor ??= homes[idx];
      for (let p of left.splice(0, 5 - groups[idx].length)) {
        groups[idx].push(p);
        assigned.set(p.id, idx);
        relocate(p, idx);
      }
    }
  }
}
function updateAccess() {
  access = reach();
  walkingArea = [...access];
  zoneTime = -1;
  terrainStock = tiles
    .filter(
      (l) =>
        !l.structure &&
        l.site == null &&
        !l.paved &&
        (l.obj === 'tree' || l.obj === 'rock') &&
        neighbors(l).some((v) => access.has(v.id)),
    )
    .sort((a, b) => Math.hypot(a.x - 64, a.y - 64) - Math.hypot(b.x - 64, b.y - 64));
}
function atDesk() {
  return !eco.away && !finished;
}
function enthrone() {
  release(king);
  king.inside = null;
  king.loc = gate.id;
  king.path = [];
  king.X = gate.X;
  king.Y = gate.Y;
  king.duty = -1;
  king.action = '집무';
  king.target = null;
  eco.away = false;
  eco.returning = false;
  pendingTrip = false;
}
function initRealm() {
  projects = [];
  roads = [];
  haulId = 0;
  rotation = 0;
  castle = lot('building_palace', get(59, 59));
  gate = get(60, 61);
  erect(castle);
  erect(lot('building_farm_01', get(58, 66)));
  eco = {
    bins: { [castle.id]: [42, 24, 14, 0] },
    loads: [],
    trips: 0,
    orders: [[], [], [], []],
    tilled: {},
    stock: [42, 24, 14, 0],
    ledger: [0, 0, 0, 0],
    used: 0,
    wasted: 0,
    missing: 0,
    badDays: 0,
    queue: [],
    trust: 76,
    ties: 65,
    caseNo: 0,
    handled: 0,
    minutes: 0,
    work: 0,
    log: [],
    ration: 1,
    changes: {},
    report: null,
    autojobs: true,
    away: false,
    returning: false,
  };
  enthrone();
  updateAccess();
  settle();
  hoverTile = null;
  zone = [];
  people.forEach((p) => {
    p.duty = { 1: 4, 2: 1, 4: 0, 5: 0, 6: 2, 8: 3, 10: 5, 13: 4 }[p.id] ?? -1;
    p.wait = rand() * 1.3;
    p.target = null;
  });
  submitCase();
  submitCase();
}
function mapFocus() {
  following = null;
  cam.x = castle.X;
  cam.y = castle.Y;
  select(king, false);
}
function toggleTrip() {
  $('council').close();
  cancelBuild();
  pendingTrip = !pendingTrip;
  if (pendingTrip) {
    following = null;
    notify('통치자가 갈 땅을 누르세요 · Esc 취소');
  }
  refreshHUD();
}
function dispatch(id, back = false) {
  if (finished) return;
  if (!access.has(id)) return notify('왕궁에서 갈 수 없는 곳입니다');
  if (id === gate.id) back = true;
  pendingTrip = false;
  eco.away = true;
  eco.returning = back;
  move(id);
  if (back && !king.path.length) enthrone();
  refreshHUD();
}
function returnToCourt() {
  $('council').close();
  cancelBuild();
  dispatch(gate.id, true);
  notify(atDesk() ? '집무 재개' : '왕궁으로 복귀 중');
}
