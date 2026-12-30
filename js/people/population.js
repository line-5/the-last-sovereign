const C = CharLib(),
  jobs = [
    "farmer",
    "merchant",
    "lumberjack",
    "scholar",
    "miner",
    "smith",
    "architect",
  ];
const traits = [
    "부지런함",
    "사교적",
    "가족 중심",
    "독립적",
    "느긋함",
    "호기심 많음",
  ],
  traitsInfo = [
    "일터에서 오래 일하고 조금 더 빨리 걷습니다.",
    "외로움을 빨리 느끼고 대화를 먼저 청합니다.",
    "다른 주민보다 가족을 먼저 찾아갑니다.",
    "혼자 있어도 외로움을 덜 느낍니다.",
    "휴식을 일찍 취하고 천천히 걷습니다.",
    "주변을 자주 산책하고 멀리까지 탐색합니다.",
  ];
const names =
  "아린 에반 리나 아론 유리 루카 세라 이든 리온 벤 에리카 테오 엘렌 니콜 라울 루나 카이 이안 벨라 다니엘 마야 로이 지아 레아 아셀 루크 에바 카린 다나 세실".split(
    " ",
  );
const chooseOne = (a) => a[Math.floor(rand() * a.length)],
  day = () => Math.floor(t / 1440),
  dateOf = (d) =>
    1400 +
    Math.floor(d / 360) +
    "년 " +
    (Math.floor((((d % 360) + 360) % 360) / 30) + 1) +
    "월 " +
    ((((d % 30) + 30) % 30) + 1) +
    "일";
let migration = true,
  arrivals = 0,
  archive = [],
  events = [],
  births = 0,
  deaths = 0,
  recordTab = 0,
  heirLog = 0,
  finished = false;
const age = (p) => Math.floor(((p.died ?? day()) - p.born) / 360),
  family = (p) => archive.filter((q) => q.parents.includes(p.id)),
  label = (p) =>
    p.wasKing
      ? "선왕"
      : p === king
        ? "통치자"
        : age(p) < 18
          ? "어린이"
          : p.company
            ? rankOf(p)
            : office(p)
              ? POSTS[office(p)]
              : age(p) >= 75
                ? "은퇴한 " + C.PRESETS[p.job][0]
                : C.PRESETS[p.job][0];
const dwellings = () =>
    houses.filter(
      (h) => !school(h) && /_(wood|thatch|stone|noble|palace)/.test(h.arch),
    ),
  capacity = () => dwellings().length * 5;
function writeLog(msg, ids) {
  events.unshift({ d: day(), msg, ids });
  if (events.length > 500) events.pop();
}
function setup(p, years, parents = [], res = 0) {
  let trait = chooseOne(traits);
  Object.assign(p, {
    born: day() - years * 360 - (years ? Math.floor(rand() * 12) * 30 : 0),
    life: Math.max(years + 1, 68 + Math.floor(rand() * 31)),
    trait,
    parents,
    res,
    partner: null,
    former: [],
    job: chooseOne(jobs),
    look: Math.floor(rand() * 999999),
    food: 44 + rand() * 49,
    energy: 48 + rand() * 50,
    social: 24 + rand() * 62,
    action: "산책",
    dir: 0,
    wait: rand() * 2,
    goal: null,
    grief: 0,
  });
  archive[p.id] = p;
}
function pair(a, b) {
  a.partner = b.id;
  b.partner = a.id;
  delete a.preferredHome;
  delete b.preferredHome;
}
function founders() {
  archive = [];
  events = [];
  arrivals = 0;
  migration = true;
  births = deaths = heirLog = 0;
  finished = false;
  let ages = [
      32,
      30,
      rollAge(32, 42),
      rollAge(4, 12),
      rollAge(32, 44),
      rollAge(20, 30),
      rollAge(24, 34),
      7,
      rollAge(38, 58),
      rollAge(64, 86),
      rollAge(37, 55),
      rollAge(12, 17),
      rollAge(62, 82),
      rollAge(18, 36),
    ],
    clans = [0, 0, 1, 1, 1, 2, 2, 0, 3, 4, 3, 3, 4, 2];
  people.forEach((p, i) =>
    setup(
      p,
      ages[i],
      { 3: [2, 4], 7: [0, 1], 11: [8, 10], 2: [9, 12], 6: [9, 12] }[i] || [],
      clans[i],
    ),
  );
  for (let [i, j] of [
    [0, 1],
    [2, 4],
    [5, 6],
    [8, 10],
    [9, 12],
  ])
    pair(people[i], people[j]);

  people[5].due = 120;
  people[5].coParent = 6;
  people[1].job = "scholar";
  people[2].job = "lumberjack";
  people[4].job = "farmer";
  people[8].job = "merchant";
  people[10].job = "guard";
  people[1].trait = traits[2];
  people[2].trait = traits[0];
  people[4].trait = traits[1];
}
function related(a, b) {
  function lineage(p) {
    return [
      p.id,
      ...p.parents,
      ...p.parents.flatMap((i) => archive[i].parents),
    ];
  }
  let set = new Set(lineage(a));
  return lineage(b).some((i) => set.has(i));
}
