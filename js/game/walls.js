let wallMode = 0;
function wallStart(remove = false) {
  paveStart();
  wallMode = remove ? -1 : 1;
  $("buildingName").textContent = remove ? "성벽 철거" : "성벽 연결";
  $("expense").textContent = remove
    ? "같은 방향의 두 지점 선택 · 칸당 석재 1 회수"
    : "칸당 석재 2 · 도로는 성문으로 연결";
  $("reason").textContent = "시작점과 끝점을 차례로 선택하세요";
}
function wallPoint(l) {
  if (!l) return;
  if (roadStart == null || roadLine.length) {
    roadStart = l.id;
    roadLine = [];
    $("reason").textContent = "끝 지점을 선택하세요";
    $("place").disabled = true;
    return;
  }
  const a = tiles[roadStart],
    x = a.x,
    y = a.y,
    dx = Math.sign(l.x - x),
    dy = Math.sign(l.y - y);
  for (let i = 0; i <= Math.abs(l.x - x); i++)
    roadLine.push(get(x + i * dx, y).id);
  for (let i = 1; i <= Math.abs(l.y - y); i++)
    roadLine.push(get(l.x, y + i * dy).id);
  const verdict = wallCheck();
  $("reason").textContent = verdict.msg;
  $("place").disabled = !verdict.ok;
}
function wallCheck() {
  const line = roadLine.map((i) => tiles[i]),
    add = line.filter((l) => (wallMode === 1 ? !l.wall : l.wall));
  if (!add.length) return { msg: "변경할 칸이 없습니다" };
  if (wallMode < 0) return { ok: true, add, msg: add.length + "칸 철거" };
  if (
    add.some(
      (l) =>
        !access.has(l.id) ||
        l.structure ||
        l.site != null ||
        l.obj === "rock" ||
        l.obj === "tree" ||
        l.id === gate.id ||
        l.stock > 0,
    )
  )
    return { msg: "마을에 연결된 빈 지면을 선택하세요" };
  let stop = new Set(add.filter((l) => !isRoad(l)).map((l) => l.id));
  if (
    people.some((p) => [p.loc, ...p.path, p.stand].some((i) => stop.has(i))) ||
    eco.loads.some(
      (q) =>
        stop.has(q.loc) ||
        stop.has(q.end) ||
        q.preview?.some((i) => stop.has(i)),
    )
  )
    return { msg: "주민이나 수레의 이동 경로와 겹칩니다" };
  let next = reach(stop);
  if (
    people.some((p) => access.has(p.loc) && !next.has(p.loc)) ||
    eco.loads.some((q) => !next.has(q.loc)) ||
    [...houses, ...projects].some((b) => !beside(b).some((l) => next.has(l.id)))
  )
    return { msg: "통로가 끊깁니다. 먼저 도로를 놓아 성문을 만드세요" };
  let cost = add.length * 2;
  return {
    ok: cost <= eco.stock[2],
    add,
    msg:
      add.length +
      "칸 · 석재 " +
      cost +
      (cost > eco.stock[2] ? " 부족" : " · 성문 " + add.filter(isRoad).length),
  };
}
function commitWall() {
  let { ok, add, msg } = wallCheck();
  if (!ok) {
    $("reason").textContent = msg;
    return;
  }
  if (wallMode === 1) withdraw(2, 2 * add.length);
  else give(2, add.length);
  for (let l of add) {
    if (wallMode === 1) {
      eco.walls.push(l.id);
      l.wall = true;
      l.walk = isRoad(l);
      l.art = null;
      delete eco.changes[l.id];
    } else {
      eco.walls = eco.walls.filter((i) => i !== l.id);
      l.wall = false;
      l.walk = true;
    }
  }
  objects = objects.filter((l) => !l.wall);
  updateAccess();
  cancelBuild();
  refreshHUD();
  notify(msg);
}
function restoreWalls() {
  for (let id of eco.walls || []) {
    let l = tiles[id];
    l.wall = true;
    l.walk = isRoad(l);
    l.art = null;
  }
  objects = objects.filter((l) => !l.wall);
}
function wallPreview(c) {
  if (!wallMode) return;
  const line = roadLine.length
    ? roadLine
    : roadStart != null
      ? [roadStart]
      : [];
  for (let i of line) {
    let l = tiles[i];
    c.save();
    c.globalAlpha = 0.65;
    drawWall(c, l, line);
    c.restore();
  }
}
function drawWall(c, l, line = []) {
  const gatehouse = isRoad(l),
    near = neighbors(l).filter((v) => v.wall || line.includes(v.id)),
    tower =
      near.length !== 2 || (near[0].x !== near[1].x && near[0].y !== near[1].y);
  c.save();
  c.translate(l.X, l.Y);
  const arm = (v) => {
    let sx = Math.sign(v.X - l.X),
      sy = Math.sign(v.Y - l.Y);
    c.save();
    c.transform(sx, sy * 0.5, 0, 1, 0, 0);
    for (let j = 0; j < 5; j++) {
      rect(c, 0, -15 + j * 3, 9, 3, "#67655f");
      for (let x = 0; x < 9; x++) {
        let k = (x + j * 3) % 6;
        rect(
          c,
          x,
          -15 + j * 3,
          1,
          2,
          k === 0
            ? "#686866"
            : sx * sy > 0
              ? ["#a49e8f", "#aca693", "#bab8ac"][(j + l.id) % 3]
              : ["#787983", "#828384", "#91908b"][(j + l.id) % 3],
        );
      }
    }
    for (let j = 0; j < 5; j++) {
      c.fillStyle = "#fff3d943";
      c.fillRect(0, -15 + j * 3, 9, 0.5);
      rect(c, (l.id + j * 5) % 8, -14 + j * 3, 1, 1, "#322a2a46");
    }
    rect(c, 0, -16, 9, 2, "#e0d5b5");
    for (let x of [0, 6]) {
      rect(c, x, -19, 3, 4, "#797877");
      rect(c, x, -19, 3, 1, "#f4e7c8");
    }
    c.restore();
  };
  for (const v of near) if (v.Y < l.Y) arm(v);
  const r = gatehouse ? 7 : tower ? 5 : 3,
    h = tower || gatehouse ? 23 : 16;
  for (const s of [-1, 1]) {
    c.save();
    c.transform(s, -0.5, 0, 1, 0, 2);
    rect(c, 0, -h, r, h, "#636260");
    for (let y = 0; y < h - 1; y += 3) {
      rect(c, 0, -h + y, r, 2, s === 1 ? "#77777e" : "#aba89b");
      rect(c, (y + 1) % r, -h + y, 1, 2, "#555760");
    }
    rect(c, 0, -h - 1, r + 1, 3, "#ccc4ac");
    rect(c, 0, -h + 2, r, 1, "#393f48");
    rect(c, r - 2, -h - 4, 3, 4, "#96907e");
    rect(c, r - 2, -h - 4, 3, 1, "#fff0c4");
    if (tower) rect(c, 2, -h + 6, 1, 5, "#252730");
    c.restore();
  }
  poly(
    c,
    "#e4d8b7",
    -r,
    -h - r / 2 + 1,
    0,
    -h - r + 1,
    r,
    -h - r / 2 + 1,
    0,
    1 - h,
  );
  rect(c, -1, -h - 3, 3, 4, "#948c79");
  rect(c, -1, -h - 3, 3, 1, "#fff0c4");
  if (gatehouse) {
    poly(c, "#524637", -6, 2, -6, -9, -3, -13, 0, -15, 4, -13, 6, -9, 6, 2);
    poly(c, "#251d1a", -4, 2, -4, -9, 0, -12, 4, -9, 4, 2);
    for (let i = -3; i <= 3; i++)
      rect(
        c,
        i,
        -8,
        1,
        10,
        ["#694027", "#88522c", "#63381d", "#251c18"][(i + 3) % 4],
      );
    for (let y of [-7, -1]) rect(c, -4, y, 8, 1, "#38332c");
    for (let x of [-5, 4]) {
      rect(c, x, -9, 2, 11, "#b4a792");
      for (let n = 0; n < 4; n++) rect(c, x, n * 3 - 9, 2, 1, "#72665b");
    }
    rect(c, -1, -14, 2, 3, "#dbc7a1");
    rect(c, -2, -20, 4, 5, ST().flag);
    rect(c, 0, -19, 1, 3, "#f5cf69");
  }
  for (const v of near) if (v.Y >= l.Y) arm(v);
  if (tower && !gatehouse) waveBannerSmall(c, -1, -h - 3, ST().flag, wind);
  c.restore();
}
function waveBannerSmall(c, x, y, color, time) {
  c.save();
  c.translate(x, y);
  c.scale(0.44, 0.44);
  rect(c, 0, -30, 2, 30, "#533f31");
  waveBanner(c, 2, -30, color, time / 260);
  c.restore();
}
