const slotKey = "sovereign034";
function slot() {
  try {
    let s = JSON.parse(readSlot());
    $("slot").textContent = s
      ? "저장됨 · 시드 " + s.seed + " · " + s.date
      : "저장 기록 없음";
  } catch {
    $("slot").textContent = "브라우저 저장소 사용 불가";
  }
}

let memorySlot = null;
function readSlot() {
  if (memorySlot) return memorySlot;
  try {
    return (
      localStorage.getItem(slotKey) ||
      localStorage.getItem("sovereign033") ||
      localStorage.getItem("sovereign032") ||
      localStorage.getItem("sovereign008") ||
      localStorage.getItem("sovereign0071")
    );
  } catch {
    return null;
  }
}
function save() {
  let data = JSON.stringify({
    eco,
    roads,
    haulId,
    projects: projects.map((b) => [
      b.arch,
      b.id,
      b.rot,
      b.total,
      b.delivered,
      b.progress,
    ]),
    schema: 34,
    built: houses.slice(7).map((b) => [b.arch, b.id, b.rot]),
    season,
    seed,
    t,
    archive,
    migration,
    arrivals,
    kingId: king.id,
    events,
    births,
    deaths,
    heirLog,
    finished,
    rng,
    cam,
    z,
    speed,
    scoped,
    oldZ,
    date: new Date().toLocaleString("ko-KR"),
  });
  memorySlot = data;
  let persistent = false;
  try {
    localStorage.setItem(slotKey, data);
    persistent = true;
  } catch {}
  slot();
  menu.close();
  notify(
    persistent
      ? "현재 세계를 저장했습니다"
      : "임시 저장 · 창을 닫으면 사라집니다",
  );
}
function restore() {
  try {
    let s = JSON.parse(readSlot());
    if (!s) throw Error();
    start(s.seed, true);
    eco = s.eco;
    restoreResources();
    if (!s.schema && eco.p2) addDepot();
    for (let [id, i, r] of s.built) erect(lot(id, tiles[i], null, r));
    haulId = s.haulId;
    roads = s.roads;
    for (let i of roads) {
      let l = tiles[i];
      l.paved = true;
      l.art = null;
      roadSet.push(l);
    }
    objects = objects.filter((k) => !k.paved);
    bakeRoads(a);
    for (let [id, i, r, total, delivered, progress] of s.projects)
      reserveLot(
        Object.assign(lot(id, tiles[i], null, r), {
          total,
          delivered,
          progress,
        }),
      );
    $("intro").close();

    ({
      t,
      archive,
      migration,
      arrivals,
      events,
      births,
      deaths,
      heirLog,
      finished,
      rng,
      cam,
      z,
      scoped,
      oldZ,
    } = s);
    calendar();
    scoped = false;
    people = archive.filter((p) => p.died == null);
    king = archive[s.kingId];
    restoreWalls();
    syncOffices();
    updateAccess();
    initCampaign(true);
    if (!s.schema && !eco.p2) addDepot();
    if (
      !finished &&
      (lotOf(king) !== castle || (!(s.schema >= 33) && houses.some(school)))
    )
      settle();
    refreshHUD();
    $("scope").classList.toggle("on", scoped);
    select(king, false);
    pace(s.speed);
    menu.close();
    notify("저장한 세계를 불러왔습니다");
  } catch {
    menu.close();
    notify("불러올 수 있는 기록이 없습니다");
  }
}
