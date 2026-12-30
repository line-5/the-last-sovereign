const rollAge = (a, b) => a + Math.floor(rand() * (b - a + 1));
const school = (b) => b.arch === "building_noble_02";
const eligible = () =>
  people.filter((p) => p !== king && age(p) >= 18 && age(p) < 75);
const office = (p) => Object.keys(POSTS).find((k) => eco?.p2?.min[k] === p.id);
function setRoyalAge(n) {
  const adjust = (p, y) => {
    p.born = day() - 360 * y;
    p.life = Math.max(p.life, y + rollAge(2, 9));
  };
  adjust(king, n);
  adjust(people[1], clamp(n + rollAge(-4, 4), 18, 92));
  const child = people[7],
    younger = Math.min(n, age(people[1]));
  adjust(child, clamp(younger - 32, 0, 55));
  if (younger < 19) {
    child.parents = [];
    child.res = 2;
  }
  settle();
}
function calendar() {
  let next = Math.floor(((day() + 30) % 360) / 90 + 3) % 4;
  if (season !== next) changeSeason(next);
}
function syncOffices() {
  let s = ST();
  for (let k in s.min)
    if (!eligible().includes(archive[s.min[k]])) delete s.min[k];
  for (let p of people) {
    if (office(p)) {
      if (p.formerDuty == null) {
        p.formerDuty = p.duty ?? -1;
        assign(p, -1);
      }
      if (s.gen === p.id) s.gen = null;
    } else if (p.formerDuty != null) {
      assign(p, eligible().includes(p) ? p.formerDuty : -1);
      delete p.formerDuty;
    }
  }
}
function faction(p) {
  if (age(p) < 18 || p === king || p.died != null) return "";
  if (office(p) || ST().gen === p.id || p.parents.includes(king.id))
    return "귀족";
  if (p.duty === 4 || p.job === "merchant") return "상인";
  return "노동자";
}
function attend(p, h) {
  const study = age(p) >= 6 && age(p) < 18;
  if (h < 8 || h >= (study ? 15 : 17) || (!study && !office(p))) return false;
  let b = study ? houses.find(school) : castle;
  if (!b) return false;
  let spots = [...new Set(beside(b).filter((l) => access.has(l.id)))];
  if (!spots.length) return false;
  const group = people.filter(q=>study ? age(q)>=6 && age(q)<18 : office(q));
  let dest = spots[group.indexOf(p) % spots.length];
  if (!go(p, [dest])) return false;
  p.action = study ? "수업" : POSTS[office(p)] + " 집무";
  p.wait = 8;
  return true;
}
function validSource(l, i) {
  return (
    l &&
    !l.structure &&
    l.site == null &&
    !l.paved &&
    (l.stock ?? 1) > 0 &&
    l.obj === (i === 1 ? "tree" : "rock") &&
    !!l.ore === (i === 3)
  );
}
function requestEntry() {
  let q = (eco.petition = {
    name: chooseOne(names),
    age: rollAge(18, 74),
    job: chooseOne(jobs),
  });
  const win = node("dialog", "", document.body, "civic");
  node("small", "왕실 접견실　·　" + dateOf(day()), win);
  node("h2", "이주 신청", win);
  node("p", q.name + " · " + q.age + "세 · " + C.PRESETS[q.job][0], win);
  node(
    "p",
    "빈자리 " +
      (capacity() - people.length) +
      "명　/　식량 " +
      Math.floor(eco.stock[0]),
    win,
  );
  const actions = node("div", "", win, "row");
  function answer(ok) {
    delete eco.petition;
    if (ok && people.length < capacity()) {
      welcome(q);
      settle();
      successionJobs();
    } else writeLog(q.name + " 이주 거절", []);
    win.close();
    win.remove();
    if ($("book").open) book(recordTab);
  }
  uiBtn(actions, "받아들이기", () => answer(true)).className = "on";
  uiBtn(actions, "거절", () => answer(false));
  win.oncancel = (e) => e.preventDefault();
  keys = {};
  win.showModal();
}
function observe(i) {
  const q = ST().rivals[i],
    win = $("realm");
  keys = {};
  win.replaceChildren();
  node("small", "망원경　/　주변국 정찰", win);
  const bar = node("div", "", win, "row");
  ST().rivals.forEach((r, j) => uiBtn(bar, r.name, () => observe(j), i === j));
  uiBtn(bar, "닫기", () => win.close());
  const cv = siegeMap(q),
    c = cv.getContext("2d");
  cv.style.cssText =
    "display:block;width:100%;margin:12px 0;border-radius:12px;image-rendering:pixelated";
  for (let j = 0; j < 4 + i; j++)
    A.draw(
      c,
      "building_" + ["wood_04", "stone_02", "farm_01"][i],
      105 + (j % 3) * 110,
      110 + Math.floor(j / 3) * 182,
      { scale: 0.45 },
    );
  for (let n = 0; n < Math.min(18, Math.ceil(q.power / 5)); n++)
    C.draw(
      c,
      C.preset("guard", n + 27),
      376 - (n % 6) * 42,
      174 + Math.floor(n / 6) * 18,
      { scale: 0.55, dir: 3, anim: "idle", frame: 0 },
    );
  win.append(cv);
  node(
    "b",
    q.name +
      " · " +
      (q.owned ? "점령지" : "독립국") +
      "　병력 " +
      Math.round(q.power) +
      "　성벽 " +
      q.wall +
      "단계",
    win,
  );
  node("p", "정찰도 · 병사 그림 하나는 약 5명을 나타냅니다.", win);
  uiBtn(win, "군사 보기", () => stateUI("군사"));
  if (!win.open) win.showModal();
}
function radar(p, root) {
  let cv = node("canvas", "", root, "radar");
  cv.width = 680;
  cv.height = 390;
  const c = cv.getContext("2d");
  c.scale(2, 2);
  c.translate(170, 98);
  let values = [
    skill(p.id),
    greed(p.id),
    leadership(p.id),
    ...["food", "energy", "social"].map((k) => Math.round(p[k] / 10)),
  ];
  const at = (i, r) => [
    Math.sin((i * Math.PI) / 3) * r,
    -Math.cos((i * Math.PI) / 3) * r,
  ];
  function ring(a, fill, color) {
    c.beginPath();
    a.forEach((v, i) => c.lineTo(...at(i, v * 6.2)));
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    c.strokeStyle = color;
    c.stroke();
  }
  for (let r = 10; r >= 2; r -= 2)
    ring(Array(6).fill(r), "#193b4933", "#45616a");
  ring(values, "#4cc7b960", "#82e2cd");
  c.font = "13px Sovereign,sans-serif";
  c.textAlign = "center";
  c.textBaseline = "middle";
  ["행정", "탐욕", "통솔", "포만", "기력", "교류"].forEach((n, i) => {
    c.fillStyle = "#ffda88";
    c.beginPath();
    c.arc(...at(i, values[i] * 6.2), 3, 0, 7);
    c.fill();
    c.fillStyle = "#ffefcd";
    c.fillText(n + " " + values[i], ...at(i, 83));
  });
  node(
    "small",
    (faction(p) || label(p)) +
      " · 10점 척도 · 수업 " +
      (p.study || 0) +
      "일 · 행정 +" +
      (p.education || 0),
    root,
  );
}
