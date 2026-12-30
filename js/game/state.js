// PHASE 2 (v0.11~v0.20) 국가와 정치. 상태는 eco.p2에 담겨 기존 저장에 포함
const ST = () =>
  (eco.p2 ??= {
    look: null,
    nation: "아르덴",
    flag: "#8e3438",
    gold: 200,
    tax: 1,
    laws: {},
    order: 60,
    fac: { 귀족: 50, 상인: 50, 노동자: 50 },
    cor: 10,
    min: {},
    mem: {},
    army: { s: 0, a: 0, c: 0 },
    land: 1,
    days: 0,
    rivals: [
      ["벨로르", "#2f4a7c", 30, 1],
      ["카르한", "#46603d", 55, 2],
      ["모르덴", "#4d2e5c", 90, 3],
    ].map(([name, col, power, wall]) => ({
      name,
      col,
      power,
      wall,
      owned: false,
    })),
  });
const LAWS = {
  curfew: ["야간 통금", "치안 상승, 노동자 반발"],
  market: ["자유 시장", "세입 증가, 귀족 반발"],
  audit: ["감찰 제도", "부패 감소, 하루 5금"],
  relief: ["빈민 구제", "노동자 지지, 하루 8금"],
};
const POSTS = {
  finance: "재무 장관",
  police: "치안 장관",
  region: "지방 관리",
};
function talent(id, salt) {
  let p = archive[id];
  let n = Math.imul((p?.look ?? id) ^ salt, 2654435761);
  return ((n ^ (n >>> 16)) >>> 0) % 10;
}
const skill = (id) =>
    Math.min(10, talent(id, 31) + (archive[id]?.education || 0)),
  greed = (id) => talent(id, 173),
  leadership = (id) => talent(id, 419),
  clampP = (v) => Math.max(0, Math.min(100, v));
const remember = (id, text, d) => {
  const m = (ST().mem[id] ??= { like: 50, log: [] });
  m.like = clampP(m.like + d);
  m.log = [day() + "일 " + text, ...m.log].slice(0, 5);
};
const soldiers = () => {
  const a = ST().army;
  return a.s + a.a + a.c * 4;
};
function appoint(k, id) {
  const s = ST(),
    old = s.min[k];
  if (id !== "" && !eligible().includes(archive[+id])) return;
  if (old != null) remember(old, POSTS[k] + "에서 해임됨", -25);
  if (id === "") delete s.min[k];
  else {
    for (let post of Object.keys(s.min))
      if (s.min[post] === +id) delete s.min[post];
    s.min[k] = +id;
    remember(+id, POSTS[k] + "에 임명됨", 20);
  }
  syncOffices();
}
function setTax(n) {
  const s = ST(),
    d = n - s.tax;
  s.tax = n;
  if (d)
    people.forEach((p) =>
      remember(p.id, d > 0 ? "세금이 올랐다" : "세금이 내렸다", -6 * d),
    );
}
function stateDay() {
  const s = ST(),
    m = s.min,
    L = s.laws;
  s.days++;
  for (const k in m) if (!eligible().includes(archive[m[k]])) delete m[k];
  syncOffices();
  if (s.gen != null && !workers().includes(archive[s.gen])) s.gen = null;
  const guards = staffGuards();
  const income = Math.round(
    (people.length *
      [0.6, 1.2, 2][s.tax] *
      (L.market ? 1.2 : 1) *
      (1 + (m.finance != null ? skill(m.finance) / 40 : 0)) +
      (s.land - 1) * 15) *
      (1 - s.cor / 150),
  );
  s.gold = Math.max(
    0,
    s.gold +
      income -
      guards * 2 -
      soldiers() -
      (L.audit ? 5 : 0) -
      (L.relief ? 8 : 0),
  );
  s.income = income;
  const goal = clampP(
    50 +
      guards * 6 +
      (L.curfew ? 12 : 0) +
      (m.police != null ? skill(m.police) : 0) -
      s.tax * 8 -
      s.cor / 4,
  );
  s.order += (goal - s.order) * 0.2;
  s.cor = clampP(
    s.cor +
      s.tax * 0.4 +
      Object.values(m).reduce((a, id) => a + greed(id) / 20, 0) -
      (L.audit ? 2 : 0.3),
  );
  const want = {
    귀족: 55 - (L.market ? 15 : 0) - (L.audit ? 5 : 0) + s.cor / 8,
    상인: 65 - s.tax * 15 + (L.market ? 15 : 0) - s.cor / 5,
    노동자: 65 - s.tax * 15 + (L.relief ? 20 : 0) - (L.curfew ? 12 : 0),
  };
  for (const k in s.fac)
    s.fac[k] +=
      (clampP(want[k] + (m.region != null ? skill(m.region) : 0)) - s.fac[k]) *
      0.15;
  const angry = Object.keys(s.fac).find((k) => s.fac[k] < 30);
  if (angry && rand() < 0.2) {
    s.gold = Math.floor(s.gold * 0.85);
    s.order = clampP(s.order - 10);
    writeLog(angry + " 세력이 소요를 일으켰습니다", []);
    notify(angry + " 소요 발생");
  }
  if (soldiers()) {
    const n = soldiers() * 0.2;
    s.fed = eco.stock[0] >= n;
    withdraw(0, Math.min(n, eco.stock[0]));
  }
  for (const q of s.rivals)
    if (!q.owned) {
      q.power += rand() * 0.8;
      if (rand() < 0.03 && q.power > soldiers() * 2 + guards * 5 + 20) {
        s.gold = Math.floor(s.gold * 0.8);
        notify(q.name + "의 약탈! 국고의 20%를 잃었습니다");
      }
    }
}
const staffGuards = () =>
  Math.min(countB("barracks") * 3 + 1, Math.floor(ST().order < 40 ? 4 : 2));
