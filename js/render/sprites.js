const strikes = new WeakMap();
function sparks(p) {
  if (p.haul || p.target == null || p.path.length || p.crossing || z < 1.05)
    return;
  let i = p.duty,
    l = tiles[p.target],
    beat = Math.floor((wind + p.id * 153 + 300) / 720),
    old = strikes.get(p);
  strikes.set(p, beat);
  if (old === undefined || old === beat) return;
  let kind =
    i === 1
      ? "axe"
      : i
        ? "pick"
        : p.ripe || phaseOf(p) > 0.65
          ? "sickle"
          : "hoe";
  if (i) l.hit = wind;
  HarvestAssets.emit(
    kind,
    p.X + (i ? Math.sign(l.X - p.X) * 6 : 2),
    p.Y + (i ? (l.Y - p.Y) * 0.56 - 3 : -1),
    0.5,
  );
}
function workSigns(c) {
  for (let p of people)
    if (p.target != null && !p.path.length && z >= 1.35) {
      let f = phaseOf(p),
        x = p.X - 5,
        y = p.Y - 15;
      rect(c, x, y, 11, 2, "#17272b");
      rect(
        c,
        x + 0.5,
        y + 0.5,
        10 * f,
        1,
        ["#ffe28a", "#ecb06b", "#dbded6", "#76e2c5"][p.duty],
      );
    }
  for (let i = 0; i < 4; i++)
    for (let id of eco.orders[i]) {
      let k = tiles[id],
        x = k.X,
        y = k.Y + 3;
      if (
        Math.abs(x - cam.x) * z > W / 2 + 30 ||
        Math.abs(y - cam.y) * z > H / 2 + 30
      )
        continue;
      let col = ["#ffda5b", "#e9b775", "#fbfbf0", "#51f5df"][i];
      rect(c, x - 2, y - 6, 1, 7, "#322923");
      poly(c, col, x - 1, y - 6, x + 4, y - 5, x - 1, y - 3);
    }
}
const fullStock = (l) => l.maxStock ?? (l.obj === "tree" ? 12 : 48);
function resourceLeft(l) {
  return (l.stock ?? fullStock(l)) / fullStock(l);
}
function sprite(c, l) {
  let tree = l.obj === "tree",
    rock = l.obj === "rock";
  if (!tree && !rock) return naturalArt(c, l);
  let hit = clamp(1 - (wind - (l.hit ?? -1e5)) / 240, 0, 1),
    r = resourceLeft(l),
    loss = 1 - r;
  if (!loss && !hit) return naturalArt(c, l);
  let ease = clamp(1 - (wind - (l.cutAt ?? -1e5)) / 480, 0, 1);
  let amount = r + ((l.removed || 0) * ease * ease) / fullStock(l);
  c.save();
  c.translate(l.X, l.Y);
  if (rock) {
    for (let j = 0; j < Math.floor(17 * (1 - amount)); j++) {
      let x = ((j * 19 + l.id) % 25) - 12,
        y = ((j * 11 + l.id) % 7) - 3;
      rect(c, x, y, 3, 1, "#49372899");
      rect(c, x, y - 1, 2, 1, j % 2 ? "#b6aa93" : "#747369");
    }
  }
  let w = tree ? 0.77 + 0.23 * amount : 0.48 + 0.52 * amount,
    h = tree ? 0.87 + 0.13 * amount : 0.25 + 0.75 * amount;
  c.translate(hit * Math.sin(hit * 7) * 0.9, 0);
  if (tree) c.rotate(0.055 * hit * Math.sin(hit * 7));
  c.scale(w, h * (1 - 0.045 * hit));
  c.translate(-l.X, -l.Y);
  naturalArt(c, l);
  c.restore();
  if (tree && loss > 0.1) {
    rect(c, l.X - 2, l.Y - 4, Math.ceil(loss * 4), 1, "#50291b");
    rect(c, l.X - 2, l.Y - 3, Math.ceil(loss * 3), 1, "#f1ba69");
  }
}
function naturalArt(c, l) {
  if (l.ore) return veinArt(c, l);
  let phase =
      z < 0.8 || !N.get(l.art.id, season).parts.some((p) => p.amp)
        ? 0
        : Math.floor(wind / 240 + l.id) % 12,
    key = l.art.id + ":" + phase,
    im = sprites.get(key);
  if (!im) {
    im = document.createElement("canvas");
    im.width = N.W;
    im.height = N.H;
    let parts = N.get(l.art.id, season).parts;
    im.trimY = Math.max(
      0,
      Math.floor(Math.min(N.anchor.y - 24, ...parts.map((p) => p.y))) - 1,
    );
    im.height = N.H - im.trimY;
    N.draw(im.getContext("2d"), l.art.id, N.anchor.x, N.anchor.y - im.trimY, {
      season,
      time: phase * 272,
    });
    sprites.set(key, im);
  }
  let x = l.X,
    y = l.Y,
    k = l.scale;
  if (
    (l.obj === "tree" || l.obj === "rock") &&
    [selected, king, ...working].some(
      (p) =>
        p !== l &&
        p.target !== l.id &&
        Math.abs(x - p.X) < 18 &&
        y > p.Y &&
        y - p.Y < 55,
    )
  )
    c.globalAlpha = 0.33;
  c.drawImage(
    im,
    x - N.anchor.x * k,
    y - (N.anchor.y - im.trimY) * k,
    N.W * k,
    im.height * k,
  );
  c.globalAlpha = 1;
}
