function rotatePlan() {
  if (!plan) return;
  rotation = (rotation + 1) % 4;
  zoneTime = -1;
  if (site) site = lot(plan, tiles[site.id]);
  if (hoverTile) hoverTile = lot(plan, tiles[hoverTile.id]);
  rotLabel();
}
function rotLabel() {
  let dims = A.meta(plan).footprint.tiles;
  if (rotation % 2) dims.reverse();
  $("spin").textContent = "↻ " + rotation * 90 + "° · R";
  $("buildingName").textContent = A.meta(plan).name + "  " + dims.join("×");
}
function paveStart() {
  cancelBuild();
  $("catalog").close();
  pendingTrip = false;
  following = null;
  roadMode = true;
  $("construct").hidden = false;
  $("spin").hidden = true;
  $("buildingName").textContent = "도로 연결";
  $("expense").textContent = "새 길 3칸당 석재 1 · 이동 속도 +80%";
  $("reason").textContent = "시작할 지면을 선택하세요";
  $("place").disabled = true;
}
function roadPoint(l) {
  if (wallMode) return wallPoint(l);
  if (!l || !access.has(l.id)) return notify("마을과 연결된 평지를 선택하세요");
  if (roadStart == null || roadLine.length) {
    roadStart = l.id;
    roadLine = [];
    $("reason").textContent = "끝 지점을 선택하세요";
    $("place").disabled = true;
    return;
  }
  roadLine = [roadStart, ...pathTo({ loc: roadStart }, [l], true)];
  let n = roadLine.filter((id) => !isRoad(tiles[id])).length,
    cost = Math.ceil(n / 3);
  $("reason").textContent =
    "새 도로 " + n + "칸 · 석재 " + cost + (cost > eco.stock[2] ? " 부족" : "");
  $("place").disabled = !n || cost > eco.stock[2];
}
function pave() {
  if (wallMode) return commitWall();
  let ids = roadLine.filter((i) => !isRoad(tiles[i])),
    cost = Math.ceil(ids.length / 3);
  if (!cost || cost > eco.stock[2] || ids.some((i) => !tiles[i].walk)) return;
  withdraw(2, cost);
  for (let i of ids) {
    let l = tiles[i];
    l.art = null;
    l.paved = true;
    roads.push(i);
    roadSet.push(l);
    delete eco.changes[i];
  }
  bakeRoads(a);
  objects = objects.filter((l) => !l.paved);
  zoneTime = -1;
  notify("도로 " + ids.length + "칸 연결");
  cancelBuild();
  refreshHUD();
}
