function newChild(p) {
  let q = archive[p.coParent],
    id = archive.length,
    n = chooseOne(names),
    base = n,
    k = 2;
  while (archive.some((v) => v.name === n)) n = base + " " + k++;
  let b = { name: n, id, loc: p.loc, X: p.X, Y: p.Y, path: [] };
  setup(b, 0, [p.id, q.id], p.res);
  if (rand() < 0.55) b.trait = chooseOne([p.trait, q.trait]);
  b.skin = C.preset("child", chooseOne([q.look, p.look])).skin;
  p.due = null;
  p.lastChild = q.lastChild = day();
  people.push(b);
  births++;
  writeLog(n + " 출생 · 부모 " + p.name + " · " + q.name, [id, p.id, q.id]);
}
function welcome(candidate) {
  let homeList = dwellings(),
    dest = homeList
      .map((b, i) => ({
        i,
        spots: beside(b),
        count: people.filter((p) => p.res === i).length,
      }))
      .filter((d) => d.spots.length)
      .sort((a, b) => a.count - b.count)[0];
  if (!dest) return;
  let loc = chooseOne(dest.spots),
    id = archive.length,
    base = candidate.name,
    n = base,
    k = 2;
  while (archive.some((p) => p.name === n)) n = base + " " + k++;
  let p = { id, name: n, X: loc.X, Y: loc.Y, loc: loc.id, path: [] };
  setup(p, candidate.age, [], dest.i);
  p.job = candidate.job;
  people.push(p);
  arrivals++;
  reconcileService();
  writeLog(p.name + " 이주 · " + label(p), [p.id]);
}
function monthly() {
  let d = day(),
    old = king;
  if (
    migration &&
    (d === 30 || d % 90 === 0) &&
    people.length &&
    !eco.petition &&
    people.length + people.filter((p) => p.due).length < capacity()
  )
    requestEntry();
  for (let p of [...people]) {
    if (p.due && p.due <= d) newChild(p);
    if (age(p) < p.life) continue;
    release(p);
    p.inside = null;
    p.died = d;
    p.path = [];
    p.action = "자연사";
    p.wasKing = p === king;
    deaths++;
    writeLog(p.name + " 자연사 · 향년 " + age(p) + "세", [p.id]);
    for (let v of people)
      if (
        v.partner === p.id ||
        v.parents.includes(p.id) ||
        p.parents.includes(v.id)
      ) {
        v.grief = d + 180;
        v.social = Math.max(0, v.social - 30);
      }
    if (p.partner != null) {
      let q = archive[p.partner];
      q.former.push(p.id);
      p.former.push(q.id);
      q.partner = p.partner = null;
    }
    people.splice(people.indexOf(p), 1);
  }
  if (old.died != null) {
    let ranked = people.slice().sort((a, b) => age(b) - age(a));
    king =
      ranked.find((v) => v.parents.includes(old.id) && age(v) >= 18) ||
      ranked.find((v) => v.id === old.former.at(-1)) ||
      ranked.find((v) => age(v) >= 18) ||
      ranked[0];
    if (!king) {
      king = old;
      finished = true;
      pace(0);
      home();
      writeLog("마지막 주민이 세상을 떠났습니다.", []);
      return;
    }
    king.path = [];
    king.action = "통치";
    king.X = tiles[king.loc].X;
    king.Y = tiles[king.loc].Y;
    enthrone();
    heirLog++;
    writeLog(king.name + " 즉위 · 선왕 " + old.name, [king.id, old.id]);
    home();
  }
  if (selected?.died != null) home();
  reconcileService();
  syncOffices();
  for (let p of people) {
    if (age(p) === 18 && Math.floor((d - p.born) % 360) < 30)
      writeLog(p.name + " 성년 · " + label(p), [p.id]);
    if (
      p.partner != null ||
      age(p) < 19 ||
      age(p) > 48 ||
      p.grief > d ||
      rand() > 0.11
    )
      continue;
    let q = people.find(
      (v) =>
        v.partner == null &&
        age(v) >= 19 &&
        age(v) <= 48 &&
        Math.abs(age(v) - age(p)) < 12 &&
        !related(p, v) &&
        v.grief <= d,
    );
    if (q) {
      pair(p, q);
      writeLog(p.name + " · " + q.name + " 결혼", [p.id, q.id]);
    }
  }
  let room = capacity() - people.length - people.filter((p) => p.due).length;
  for (let p of people) {
    if (room <= 0) break;
    if (p.partner == null || p.partner < p.id || p.due || p.grief > d) continue;
    let q = archive[p.partner];
    if (
      Math.min(age(p), age(q)) < 19 ||
      Math.max(age(p), age(q)) > 46 ||
      d - Math.max(p.lastChild ?? -999, q.lastChild ?? -999) < 720
    )
      continue;
    if (
      rand() < (p.trait === traits[2] ? 0.053 : 0.033) &&
      family(p).length < 4
    ) {
      p.due = d + 270;
      p.coParent = q.id;
      room--;
      writeLog(p.name + " · " + q.name + "의 가족이 아이를 기다립니다.", [
        p.id,
        q.id,
      ]);
    }
  }
}
function advance(n) {
  if (finished) return;
  if (ST().dispute) {
    $("book").close();
    stateUI("정쟁");
    return;
  }
  const startCount = people.length,
    bb = births,
    dd = deaths,
    hh = heirLog,
    aa = arrivals;
  let target = t + n * 30 * 1440;
  skipTime(target);
  for (let p of people)
    if (p !== king) {
      p.path = [];
      p.X = tiles[p.loc].X;
      p.Y = tiles[p.loc].Y;
      p.wait = 0;
      p.action = "산책";
      p.goal = null;
    }
  $("summary").textContent =
    (finished
      ? "통치 종료 · "
      : eco.petition
        ? "이주 신청 대기 · "
        : t < target
          ? "위기 발생으로 중단 · "
          : "") +
    startCount +
    "명 → " +
    people.length +
    "명　출생 " +
    (births - bb) +
    " · 사망 " +
    (deaths - dd) +
    (aa === arrivals ? "" : " · 이주 " + (arrivals - aa)) +
    (heirLog !== hh ? " · " + king.name + " 즉위" : "");
  book(1, true);
  panel();
  refreshHUD();
}
function route(p, candidates) {
  return pathTo(p, candidates);
}
const beside = (b) => b.cells.flatMap(neighbors).filter((l) => l.walk);
