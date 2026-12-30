function openBuild() {
  if (finished) return;
  cancelBuild();
  pendingTrip = false;
  keys = {};
  if (!$("grid").children.length)
    for (let b of A.list) {
      let btn = document.createElement("button"),
        icon = document.createElement("canvas"),
        [w, h] = A.meta(b.id).footprint.tiles;
      icon.width = 108;
      icon.height = 90;
      let bounds = A.meta(b.id).imageBounds,
        k = Math.min(0.78, 100 / bounds.w, 81 / bounds.h);
      A.draw(
        icon.getContext("2d"),
        b.id,
        54 - (bounds.x + bounds.w / 2) * k,
        44 - (bounds.y + bounds.h / 2) * k,
        { scale: k },
      );
      btn.append(icon, b.name);
      let sub = document.createElement("small");
      sub.textContent = w + " × " + h + " 칸";
      sub.textContent += " · " + costText(b.id);
      btn.append(sub);
      btn.dataset.kind = b.id;
      node("small", benefits(b.id), btn);
      btn.onclick = () => choose(b.id);
      $("grid").append(btn);
    }
  for (let b of $("grid").children)
    b.classList.toggle("poor", !!shortage(b.dataset.kind));
  $("buildStock").textContent = goods
    .slice(1)
    .map((g, i) => g + " " + Math.floor(eco.stock[i + 1]))
    .join(" · ");
  $("catalog").showModal();
}
function choose(id) {
  $("catalog").close();
  if (scoped) lens();
  following = null;
  rotation = 0;
  $("spin").hidden = false;
  plan = id;
  site = null;
  hoverTile = null;
  zoneTime = -1;
  $("construct").hidden = false;
  rotLabel();
  $("expense").textContent = costText(id);
  $("reason").textContent = shortage(id)
    ? shortage(id) + " 부족"
    : "초록색 칸을 선택하세요";
  $("place").disabled = true;
}
function cancelBuild() {
  closeBrush();
  roadMode = false;
  wallMode = 0;
  roadLine = [];
  roadStart = null;
  rotation = 0;
  site = plan = null;
  $("construct").hidden = true;
}
function lot(id, l, dim, rot = rotation) {
  let [w, h] = dim || A.meta(id).footprint.tiles;
  if (rot % 2) [w, h] = [h, w];
  let cells = [],
    x = l.x - Math.floor((w - 1) / 2),
    y = l.y - Math.floor((h - 1) / 2);
  for (let i = 0; i < w; i++)
    for (let j = 0; j < h; j++) cells.push(get(x + i, y + j));
  let dx = x - l.x + (w - 1) / 2,
    dy = y - l.y + (h - 1) / 2;
  return {
    id: l.id,
    rot,
    arch: id,
    cells,
    X: l.X + 16 * (dx - dy),
    Y: l.Y + 8 * (dx + dy),
  };
}
function problem(b, staticOnly = false) {
  if (b.cells.some((k) => !k)) return "지도 경계 밖";
  if (b.cells.some((k) => k.structure || k.site != null || k.wall))
    return "다른 건물과 겹침";
  if (b.cells.some((k) => k.h < 3 || k.h > 8)) return "수면 또는 산지";
  if (b.cells.some((k) => k.ore || k.obj === "rock")) return "광맥 또는 바위";
  if (b.cells.some((k) => isRoad(k) || k.id === get(63, 63).id))
    return "도로 또는 깃발";
  if (b.cells.some((k) => Math.abs(k.h - tiles[b.id].h) > 1))
    return "경사가 너무 가파름";
  if (
    !b.cells.some((l) =>
      neighbors(l).some((n) => access.has(n.id) && !b.cells.includes(n)),
    )
  )
    return "마을과 연결된 출입구 필요";
  if (staticOnly) return "";
  if (b.cells.some((k) => eco.loads.some((q) => q.loc === k.id)))
    return "운송 짐이 놓인 자리";
  if (
    people.some((p) =>
      b.cells.some(
        (k) => p.loc === k.id || p.target === k.id || p.path.includes(k.id),
      ),
    )
  )
    return "사람 또는 이동 경로";
  if (shortage(b.arch)) return shortage(b.arch) + " 부족";
  return "";
}
function erect(b) {
  for (let k of b.cells) {
    k.structure = b;
    k.walk = false;
    k.art = null;
  }
  objects = objects.filter((k) => !k.structure);
  houses.push(b);
}
function place() {
  if (roadMode && !finished) return pave();
  if (!site || problem(site) || finished) return;
  let next = reach(new Set(site.cells.map((k) => k.id)));
  if (
    people.some((p) => access.has(p.loc) && !next.has(p.loc)) ||
    eco.loads.some((q) => !next.has(q.loc)) ||
    [...houses, ...projects].some(
      (b) =>
        beside(b).some((k) => access.has(k.id)) &&
        !beside(b).some((k) => next.has(k.id)),
    ) ||
    !beside(site).some((l) => next.has(l.id))
  )
    return notify("마을 통로가 끊어집니다. 위치를 바꿔 주세요.");

  let l = tiles[site.id];
  queueSite(site);
  refreshHUD();
  cancelBuild();
  select(l, false);
  notify("착공 · 수레가 자재를 운반합니다");
}
function preview(c) {
  if (!plan) return;
  let b = site || hoverTile;
  if (!b) return;
  let why = problem(b);
  $("place").disabled = !site || !!why;
  $("reason").textContent =
    why ||
    (site ? "건설 가능 · " + b.cells.length + "칸" : "클릭하여 위치 지정");
  for (let k of b.cells)
    if (k) {
      let x = k.X,
        y = k.Y;
      poly(
        c,
        why ? "#ff453bbb" : "#5dff8ee0",
        x - 16,
        y,
        x,
        y - 8,
        x + 16,
        y,
        x,
        y + 8,
      );
    }
  A.draw(c, plan, b.X, b.Y, {
    rot: b.rot,
    scale: 0.5,
    time: wind,
    alpha: 0.69,
    shadow: false,
  });
}
function terrainAt(x, y) {
  return tiles.findLast((l) => Math.abs(l.X - x) + 2 * Math.abs(l.Y - y) <= 17);
}
