let last = performance.now(),
  frames = 0,
  ft = last,
  ui = 0;
let working = [];
function depthOf(k) {
  return k.target != null && !k.path.length
    ? Math.max(
        k.Y,
        (k.duty === 0 ? tiles[k.target].structure.Y : tiles[k.target].Y) + 0.1,
      )
    : k.Y;
}
function draw(now) {
  let dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  let c = ctx;
  if (!document.querySelector("dialog[open]")) {
    let u = +!!keys.KeyD - !!keys.KeyA,
      w = +!!keys.KeyS - !!keys.KeyW;
    if (u || w) {
      following = null;
      cam.x += (u * dt * 420) / z;
      cam.y += (w * dt * 420) / z;
      bound();
    }
    if (speed) wind += dt * 1000;
    for (let left = dt * speed; left > 0; left -= 0.1)
      step(Math.min(0.1, left));
  }
  HarvestAssets.update(
    speed && !document.querySelector("dialog[open]") ? dt : 0,
  );
  if (following) {
    cam.x = following.X;
    cam.y = following.Y;
  }
  let cx = W / 2,
    cy = H / 2,
    h = (t / 60) % 24;
  c.fillStyle = "#132f40";
  c.fillRect(0, 0, W, H);
  c.save();
  c.translate(cx, cy);
  c.scale(z, z);
  c.translate(-cam.x, -cam.y);
  c.drawImage(atlas, 0, 0);
  paintRoad(c);
  realmLayer(c);
  zones(c, cx, cy);
  construction(c);
  for (let l of water) {
    if (
      Math.abs(l.X - cam.x) * z > cx + 20 ||
      Math.abs(l.Y - cam.y) * z > cy + 20
    )
      continue;
    let f = Math.sin(l.id + t * 0.7);
    rect(c, l.X + f * 3, l.Y, 5 + f * 4, 1, "#eefeff82");
  }
  if (!selected.name) {
    let { X: x, Y: y } = selected;
    c.strokeStyle = "#fff5bc";
    c.lineWidth = 2 / z;
    c.beginPath();
    c.moveTo(x - 16, y);
    c.lineTo(x, y - 8);
    c.lineTo(x + 16, y);
    c.lineTo(x, y + 8);
    c.closePath();
    c.stroke();
  }
  for (let k of king.path) {
    let l = tiles[k];
    rect(c, l.X - 1, l.Y - 1, 3, 3, "#ffe686");
  }
  let visible = objects.filter(
    (l) =>
      Math.abs(l.X - cam.x) < cx / z + 35 &&
      l.Y >= cam.y - cy / z - 10 &&
      l.Y <= cam.y + cy / z + 80,
  );
  working = people.filter((k) => k.target != null && !k.path.length);
  piles(c);
  traceCart(c);
  for (let p of [
    ...people,
    ...houses,
    ...visible,
    ...(eco.walls || []).map((id) => tiles[id]),
  ].sort((a, b) => depthOf(a) - depthOf(b) || b.id - a.id)) {
    if (p.wall) {
      drawWall(c, p);
      continue;
    }
    if (p.art) {
      if (plan) c.globalAlpha = 0.47;
      sprite(c, p);
      c.globalAlpha = 1;
    } else if (p.name) {
      let q = working.find(
        (k) => k !== p && Math.abs(k.X - p.X) < 6 && Math.abs(k.Y - p.Y) < 8,
      );
      if (q && !p.path.length && (!working.includes(p) || q.id < p.id)) {
        c.save();
        c.translate((p.X < q.X ? -1 : 1) * (6 - Math.abs(p.X - q.X)), 0);
        person(p);
        c.restore();
      } else person(p);
    } else {
      let alpha = people.some(
        (k) =>
          (k === king || k === selected) &&
          Math.abs(k.X - p.X) < 22 &&
          k.Y < p.Y &&
          k.Y > p.Y - 34,
      )
        ? 0.44
        : 1;
      if (
        Math.abs(p.X - cam.x) < cx / z + 100 &&
        Math.abs(p.Y - cam.y) < cy / z + 130
      ) {
        A.draw(c, p.arch, p.X, p.Y, {
          rot: p.rot,
          time: wind,
          scale: 0.5,
          night: h < 6 || h >= 19,
          alpha: people.some(
            (k) =>
              k.inside == null &&
              !(k === king && atDesk()) &&
              (k === king || k === selected) &&
              A.occludes(p.arch, 0, 0, 2 * (k.X - p.X), 2 * (k.Y - p.Y), p.rot),
          )
            ? 0.42
            : 1,
        });
        if (p.arch.includes("barracks")) drillYard(c, p);
        if (school(p)) {
          rect(c, p.X - 10, p.Y - 14, 20, 8, "#3c281c");
          rect(c, p.X - 9, p.Y - 13, 18, 6, "#eed695");
          c.save();
          c.font = "bold 5px Sovereign";
          c.fillStyle = "#422618";
          c.textAlign = "center";
          c.fillText("학교", p.X, p.Y - 8);
          c.restore();
        }
        if (p.arch.includes("_farm")) {
          plotArt(c, p);
          if (
            p.arch.endsWith("01")
              ? p.rot === 2 || p.rot === 3
              : p.rot === 1 || p.rot === 2
          ) {
            let a = A.get(p.arch, p.rot, true),
              im = h < 6 || h >= 19 ? a.night : a.base;
            c.drawImage(
              im,
              Math.round(p.X) - A.anchor.x * 0.5,
              Math.round(p.Y) - A.anchor.y * 0.5,
              im.width * 0.5,
              im.height * 0.5,
            );
          }
        }
      }
    }
  }
  townFlag(c);
  HarvestAssets.drawParticles(c);
  workSigns(c);
  preview(c);
  wallPreview(c);
  c.restore();
  let night = clamp((Math.abs(12 - h) - 4.7) / 2.5, 0, 1);
  if (night) {
    rect(c, 0, 0, W, H, "rgba(13,23,70," + night * 0.61 + ")");
    for (let l of houses) {
      let x = cx + (l.X + 8 - cam.x) * z,
        y = cy + (l.Y - 12 - cam.y) * z,
        g = c.createRadialGradient(x, y, 0, x, y, 17 * z);
      g.addColorStop(0, "#ffdf83");
      g.addColorStop(1, "#ffa52e00");
      rect(c, x - 17 * z, y - 17 * z, 34 * z, 34 * z, g);
    }
  }
  if (scoped) {
    let r = Math.min(W, H) * 0.405;
    c.fillStyle = "#06121ced";
    c.beginPath();
    c.rect(0, 0, W, H);
    c.arc(cx, cy, r, 0, Math.PI * 2, true);
    c.fill("evenodd");
    c.strokeStyle = "#ecc576";
    c.lineWidth = 3;
    c.beginPath();
    c.arc(cx, cy, r, 0, 7);
    c.stroke();
    c.save();
    c.translate(cx, cy);
    for (let i = 0; i < 32; i++) {
      rect(c, -1, r - (i % 4 ? 9 : 20), 2, i % 4 ? 6 : 17, "#ffdf96");
      c.rotate(Math.PI / 16);
    }
    c.restore();
  }
  if (z > 0.75 && selected.name && !plan) {
    let p = selected,
      indoor = p === king && atDesk(),
      x = cx + ((indoor ? castle.X : p.X) - cam.x) * z,
      y =
        cy +
        ((indoor ? castle.Y - 64 : p.Y - (p.target != null ? 18 : 14)) -
          cam.y) *
          z -
        28;
    c.font = "bold 13px Sovereign,system-ui";
    c.textAlign = "center";
    let w = c.measureText(p.name).width + 24;
    rect(c, x - w / 2, y, w, 23, "#152430ed");
    poly(c, "#152430ed", x - 5, y + 23, x + 5, y + 23, x, y + 28);
    c.fillStyle = "#ffdf91";
    c.fillText(p.name, x, y + 16);
  }
  mc.clearRect(0, 0, 380, 244);
  mc.drawImage(mm, 0, 0);
  let mx = 190 + (cam.x - 2048) * 0.09,
    my = 6 + (cam.y - 96) * 0.1125;
  mc.strokeStyle = "white";
  mc.lineWidth = 2;
  mc.strokeRect(
    mx - (cx * 0.09) / z,
    my - (cy * 0.1125) / z,
    (W * 0.09) / z,
    (H * 0.1125) / z,
  );
  rect(
    mc,
    186 + (king.X - 2048) * 0.09,
    2 + (king.Y - 96) * 0.1125,
    9,
    9,
    "#ff6744",
  );
  if (survey)
    for (let l of veins) {
      let x = cx + (l.X - cam.x) * z,
        y = cy + (l.Y - cam.y) * z - 23 * z;
      rect(
        mc,
        187 + (l.X - 2048) * 0.09,
        3 + (l.Y - 96) * 0.1125,
        7,
        7,
        ores[l.ore],
      );
      if (
        z >= 0.8 &&
        x > -25 &&
        x < W + 25 &&
        y > 0 &&
        y < H &&
        (!scoped || Math.hypot(x - cx, y - cy) < Math.min(W, H) * 0.4)
      ) {
        c.font = "bold 12px Sovereign,system-ui";
        c.textAlign = "center";
        rect(c, x - 25, y - 16, 50, 20, "#10202af2");
        c.fillStyle = "#ffe7b3";
        c.fillText(l.ore, x, y - 2);
        rect(c, x - 24, y + 3, 48, 3, "#202931");
        rect(c, x - 24, y + 3, 48 * resourceLeft(l), 2, "#ffd687");
      }
    }
  drawBox(c);
  if (now - ui > 180) {
    updateBrush();
    refreshHUD();
    $("citizens").textContent = "주민부 " + people.length;
    ui = now;
    let day = Math.floor(t / 1440),
      pad = (n) => String(Math.floor(n)).padStart(2, "0");
    $("clock").innerHTML =
      "<b>" +
      (night > 0.5 ? "☾" : "☀") +
      " " +
      pad(h) +
      ":" +
      pad(t % 60) +
      "</b><small>" +
      (1400 + Math.floor(day / 360)) +
      "년 " +
      (1 + (Math.floor(day / 30) % 12)) +
      "월 " +
      (1 + (day % 30)) +
      "일</small>";
    $("mag").textContent = z.toFixed(1) + "×";
    if (
      selected.name ||
      selected.site != null ||
      selected.structure ||
      selected.stock != null ||
      kindOf(selected) >= 0
    )
      panel();
  }
  if (++frames && now - ft > 1000) {
    $("fps").textContent =
      Math.round((frames * 1000) / (now - ft)) +
      " FPS　·　16,384 타일　·　" +
      people.length +
      "명";
    frames = 0;
    ft = now;
  }
  requestAnimationFrame(draw);
}
