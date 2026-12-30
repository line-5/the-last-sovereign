let water,
  houses,
  pts = new Map(),
  drag = false,
  dist = () => {
    let [a, b] = pts.values();
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
function clickAt(e) {
  let x = cam.x + (e.clientX - W / 2) / z,
    y = cam.y + (e.clientY - H / 2) / z;
  if (roadMode) {
    if (e.button === 2) return cancelBuild();
    roadPoint(terrainAt(x, y));
    return;
  }
  if (pendingTrip) {
    let l = terrainAt(x, y);
    if (l?.walk) dispatch(l.id);
    else notify("걸어갈 수 있는 지면을 선택하세요");
    return;
  }
  if (plan) {
    if (e.button === 2) return cancelBuild();
    let l = terrainAt(x, y);
    site = l ? lot(plan, l) : null;
    if (!site) {
      $("place").disabled = true;
      $("reason").textContent = "지도 경계 밖";
    }
    return;
  }
  if (
    scoped &&
    Math.hypot(e.clientX - W / 2, e.clientY - H / 2) > Math.min(W, H) * 0.405
  )
    return;
  if (e.button !== 2) {
    let cart = people.find(
      (p) =>
        (p.cargo != null || p.pick != null) &&
        Math.abs(x - cartPose(p).x) < 7 &&
        Math.abs(y - cartPose(p).y + 3.5) < 6,
    );
    if (cart) return select(cart, true);
    let p = people
      .filter((p) => p.inside == null && (p !== king || eco.away))
      .sort(
        (a, b) =>
          Math.hypot(a.X - x, a.Y - y - 5) - Math.hypot(b.X - x, b.Y - y - 5),
      )
      .find(
        (p) =>
          Math.abs(p.X - x) < Math.max(4.5, 11 / z) &&
          Math.abs(p.Y - 5 - y) < Math.max(7, 11 / z),
      );
    if (p) return select(p, true);
  }
  let l =
    veins.find((k) => Math.abs(k.X - x) < 13 && y > k.Y - 20 && y < k.Y + 4) ||
    tiles[
      houses.findLast((k) =>
        A.occludes(k.arch, 0, 0, 2 * (x - k.X), 2 * (y - k.Y) + 4, k.rot),
      )?.id
    ] ||
    tiles.findLast((l) => Math.abs(l.X - x) + 2 * Math.abs(l.Y - y) <= 17);
  if (l)
    e.button === 2
      ? l.structure === castle
        ? returnToCourt()
        : dispatch(l.id)
      : select(l, false);
}
v.onpointerdown = (e) => {
  v.setPointerCapture(e.pointerId);
  if (brush != null) {
    if (e.button === 2) return closeBrush();
    if (!boxDrag)
      boxDrag = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        X: e.clientX,
        Y: e.clientY,
      };
    return;
  }
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  drag = pts.size > 1;
};
v.onpointermove = (e) => {
  if (boxDrag?.id === e.pointerId) {
    boxDrag.X = e.clientX;
    boxDrag.Y = e.clientY;
    return;
  }
  if (plan && !site && e.pointerType === "mouse") {
    let l = terrainAt(
      cam.x + (e.clientX - W / 2) / z,
      cam.y + (e.clientY - H / 2) / z,
    );
    hoverTile = l ? lot(plan, l) : null;
  }
  let p = pts.get(e.pointerId);
  if (!p) return;
  let dx = e.clientX - p.x,
    dy = e.clientY - p.y;
  if (!drag && Math.hypot(dx, dy) < 4) return;
  drag = true;
  following = null;
  let d = pts.size === 2 ? dist() : 0;
  p.x = e.clientX;
  p.y = e.clientY;
  if (d) zoom((z * dist()) / d);
  else {
    cam.x -= dx / z;
    cam.y -= dy / z;
    bound();
  }
};
v.onpointerup = (e) => {
  if (brush != null) {
    if (boxDrag?.id === e.pointerId) boxPick(e);
    return;
  }
  if (!pts.has(e.pointerId)) return;
  pts.delete(e.pointerId);
  if (!drag) clickAt(e);
};
v.onpointercancel = (e) => {
  boxDrag = null;
  pts.delete(e.pointerId);
};
v.oncontextmenu = (e) => e.preventDefault();
v.onwheel = (e) => {
  e.preventDefault();
  zoom(z * Math.exp(-e.deltaY * 0.0014), e.clientX, e.clientY);
  bound();
};
mini.onpointerdown = (e) => {
  let b = mini.getBoundingClientRect();
  following = null;
  cam.x = 2048 + (((e.clientX - b.left) / b.width) * 380 - 190) / 0.09;
  cam.y = 96 + (((e.clientY - b.top) / b.height) * 244 - 6) / 0.1125;
  bound();
};
onkeydown = (e) => {
  if (document.querySelector("dialog[open]") || e.ctrlKey || e.metaKey) return;
  keys[e.code] = true;
  if (e.code === "Space") e.preventDefault();
  if (e.repeat) return;
  if (e.code === "KeyR" && !e.repeat) rotatePlan();
  if (e.code === "KeyN") book();
  if (e.code === "KeyT") setBrush(brush == null ? 1 : null);
  if (e.code === "KeyB") openBuild();
  if (e.code === "Escape") {
    cancelBuild();
    pendingTrip = false;
  }
  if (e.code === "KeyG") returnToCourt();
  if (e.code === "KeyJ") council("desk");
  if (e.code === "Enter" && (site || roadMode)) {
    e.preventDefault();
    place();
  }
  if (e.code === "KeyF") home();
  if (e.code === "KeyQ") lens();
  if (e.code === "Space") pace(speed ? 0 : prev);
};
onkeyup = (e) => delete keys[e.code];
onblur = () => (keys = {});
