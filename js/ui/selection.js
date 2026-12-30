function select(p, follow) {
  selected = p;
  following = follow ? p : null;
  panel();
}
function panel() {
  let p = selected,
    l = p.name ? tiles[p.loc] : p;
  $("detail").hidden = !p.name;
  $("prioritize").hidden =
    p.name != null ||
    !(
      l.structure?.arch.includes("_farm") ||
      (!l.structure && (l.obj === "tree" || l.obj === "rock") && l.site == null)
    );
  $("prioritize").textContent = eco.orders.some((a) =>
    a.includes(l.structure?.id ?? l.id),
  )
    ? "우선 지정 해제"
    : "우선 작업지 지정";
  if (l.wall && !p.name) {
    $("kind").textContent = "방어 시설";
    $("who").textContent = isRoad(l) ? "성문" : "성벽";
    $("desc").textContent =
      "인접 연결 " + neighbors(l).filter((k) => k.wall).length + "칸";
    $("stats").textContent =
      "성벽 총 " + eco.walls.length + "칸 · 건설 도감에서 철거";
    return;
  }
  if (l.site != null && !p.name) {
    let b = projects.find((v) => v.id === l.site);
    $("kind").textContent = "공사 현장";
    $("who").textContent = A.meta(b.arch).name;
    $("desc").textContent = siteStatus(b);
    $("stats").textContent = degree(b) + " · " + b.cells.length + "칸";
    return;
  }

  if (p.name) {
    $("kind").textContent =
      (p.duty >= 0 ? tasks[p.duty] + " · " : "") +
      label(p) +
      " · " +
      age(p) +
      "세 · " +
      p.trait;
    $("who").textContent = p.name;
    $("desc").textContent =
      p === king
        ? king.path.length
          ? "목적지까지 " + king.path.length + "칸"
          : "왕국 인구 " + people.length + "명 · " + statusOf(p)
        : statusOf(p) +
          (shipment(p) ? "\n" + itinerary(shipment(p)) : " · " + thought(p));
    $("stats").textContent =
      p === king
        ? "X " +
          l.x +
          "　Y " +
          l.y +
          "　·　" +
          (p.died != null ? "기록" : "왕실")
        : "포만 " +
          Math.round(p.food) +
          "　활력 " +
          Math.round(p.energy) +
          "　유대 " +
          Math.round(p.social);
    return;
  }
  $("kind").textContent = "지형 조사  ·  #" + l.id;
  $("who").textContent =
    p.name ||
    (l.structure && A.meta(l.structure.arch).name) ||
    l.ore ||
    (l.river ? "강" : l.art?.name) ||
    { tree: "침엽수림", rock: "바위 지대", house: "민가", road: "마을길" }[
      l.obj
    ] ||
    (l.h < 3 ? "바다" : l.h === 3 ? "모래 해안" : l.h > 8 ? "산맥" : "초원");
  $("desc").innerHTML =
    l.structure === castle
      ? "<button onclick=\"council('desk')\">집무실 열기</button>"
      : l.structure
        ? benefits(l.structure.arch) + " · " + l.structure.cells.length + "칸"
        : l.walk
          ? '<button onclick="dispatch(selected.id)">통치자 이동</button>'
          : l.ore
            ? "매장량 " + l.stock + " 단위"
            : l.obj === "tree"
              ? "목재 " + (l.stock ?? 12)
              : l.obj === "rock"
                ? "석재 " + (l.stock ?? 48)
                : "도보 이동 불가";
  if (!l.structure && (l.obj === "tree" || l.obj === "rock")) {
    let v = l.stock ?? fullStock(l);
    $("desc").textContent =
      (l.ore ? "매장량" : l.obj === "tree" ? "목재" : "석재") +
      " " +
      v +
      " / " +
      fullStock(l) +
      " · " +
      Math.ceil(resourceLeft(l) * 100) +
      "%";
    let bar = document.createElement("progress");
    bar.max = fullStock(l);
    bar.value = v;
    bar.style =
      "display:block;width:100%;height:7px;margin:6px 0;accent-color:#e0ba6c";
    $("desc").append(bar);
  }
  if (l.structure && stores().includes(l.structure))
    $("desc").append(
      document.createTextNode(
        "\n" + depotName(l.structure) + " · " + inventory(l.structure),
      ),
    );
  if (l.structure && dwellings().includes(l.structure)) {
    if (l.structure === castle)
      $("desc").append(
        document.createTextNode("\n" + houseStatus(l.structure)),
      );
    else $("desc").textContent = houseStatus(l.structure);
  }
  let team = people.filter(
    (k) => k.target != null && k.target === (l.structure?.id ?? l.id),
  );
  if (team.length)
    $("desc").append(
      document.createTextNode(
        "\n" + team.map((k) => k.name + " · " + stage(k)).join("\n"),
      ),
    );
  let piles = eco.loads.filter(
    (q) => !q.loaded && q.kind === "goods" && q.loc === l.id,
  );
  if (piles.length)
    $("desc").append(
      document.createTextNode(
        "\n수거 대기 · " +
          piles.map((q) => (q.ore || goods[q.i]) + " " + q.n).join(" · "),
      ),
    );
  if (l.paved) $("who").textContent = "포장도로";
  $("stats").textContent =
    "X " +
    l.x +
    "　Y " +
    l.y +
    "　·　" +
    ("고도 " + Math.max(0, l.h - 3) * 10 + " m");
}
function home() {
  scoped = false;
  $("scope").classList.remove("on");
  z = W < 690 ? 1.65 : 2.45;
  select(king, false);
  cam.x = king.X;
  cam.y = king.Y;
}
function lens() {
  observe(0);
}
function zoom(n, x = W / 2, y = H / 2) {
  let k = clamp(n, 0.32, 6);
  if (!following) {
    cam.x += (x - W / 2) * (1 / z - 1 / k);
    cam.y += (y - H / 2) * (1 / z - 1 / k);
  }
  z = k;
}
