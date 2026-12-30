function uniform(p) {
  const trainer = captain(p),
    kit = inYard(p) && p.action !== "환복";
  const cfg = C.preset(
    trainer ? "general" : p.arm === "a" ? "archer" : "guard",
    p.look,
  );
  if (kit)
    Object.assign(cfg, {
      hat: trainer ? 6 : 0,
      top: trainer ? 19 : 4,
      pants: 7,
      cloak: trainer ? 1 : 0,
      item: trainer ? "scroll" : "none",
    });
  if (p.skin != null) cfg.skin = p.skin;
  return cfg;
}
// Joint-local geometry allows the arm, stave and straw target to recoil independently.
function spar(c, p, x, y, clock, scale) {
  const phase = clock / 155 + p.id * 2.1,
    hit = p.action === "훈련" ? Math.pow((1 - Math.cos(phase)) * 0.5, 4) : 0;
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  c.fillStyle = "#30251c66";
  c.beginPath();
  c.ellipse(15, 0, 11, 3, 0, 0, 7);
  c.fill();
  rect(c, 9, -3, 13, 3, "#49311e");
  rect(c, 10, -4, 11, 2, "#b9864a");
  c.save();
  c.translate(16, -3);
  c.rotate(0.16 * hit);
  rect(c, -2, -22, 4, 22, "#57351f");
  rect(c, -1, -21, 2, 21, "#b57a42");
  rect(c, -10, -16, 20, 3, "#57341c");
  rect(c, -10, -16, 19, 1, "#d29a52");
  poly(c, "#53321f", -6, -17, 5, -17, 4, -5, -4, -5);
  for (let j = -4; j < 4; j++)
    rect(
      c,
      j,
      -16,
      1,
      10 - (j & 1),
      ["#c5853b", "#f4c264", "#b27434", "#e3a740"][(j + 4) & 3],
    );
  for (let h of [-15, -9]) rect(c, -5, h, 10, 2, "#8c4524");
  rect(c, -3, -23, 6, 6, "#b07534");
  rect(c, -3, -23, 4, 5, "#f1c873");
  rect(c, -5, -24, 10, 2, "#62432d");
  rect(c, -4, -25, 7, 1, "#d9ab57");
  c.restore();
  if (p.action === "훈련") {
    const angle = -1.95 + hit * 1.56;
    c.save();
    c.translate(-4, -15);
    c.rotate(angle);
    rect(c, 0, -1, 17, 3, "#44281b");
    rect(c, 1, -1, 16, 1, "#ffda85");
    rect(c, 2, -3, 2, 7, "#7e5330");
    rect(c, -2, -2, 5, 4, "#d59767");
    c.restore();
    if (hit > 0.72)
      for (let i = 0; i < 5; i++)
        rect(
          c,
          10 + Math.sin(i * 8) * (hit - 0.72) * 30,
          -18 - i * 2,
          2,
          1,
          "#ffe585",
        );
  }
  c.restore();
}
function drillYard(c, b) {
  const all = people
    .filter((p) => inYard(p) && p.yard === b.id)
    .sort((a, b) => Number(captain(b)) - Number(captain(a)));
  const n = Math.max(3, all.length),
    cols = Math.min(n, 4),
    rows = Math.ceil(n / cols),
    k = Math.min(0.42, 1.6 / cols, 0.95 / rows);
  c.save();
  c.translate(b.X, b.Y + 6);
  for (let j = 0; j < n; j++) {
    let p = all[j],
      x = ((j % cols) - (cols - 1) / 2) * 14 - 3,
      y = Math.floor(j / cols) * 10 + Math.abs(x) * 0.1;
    if (!p) {
      spar(c, { id: j }, x, y, 0, k);
      continue;
    }
    C.draw(c, uniform(p), x, y, {
      scale: k,
      dir: 6,
      anim: p.action === "훈련" ? "work" : "idle",
      frame: Math.floor(wind / 135),
    });
    if (!captain(p)) spar(c, p, x, y, wind, k);
    if (p.action === "환복")
      for (let j = 0; j < 5; j++)
        rect(
          c,
          x - 4 + j * 2,
          y - ((wind / 105 + j * 2) % 13),
          1,
          2,
          "#fff5c0",
        );
    gauge(
      c,
      x - 5,
      y - 22,
      10,
      3,
      (p.drill || 0) / 100,
      captain(p) ? "#fbcb66" : "#72d6bf",
    );
  }
  c.restore();
}
let yardView = null;
function openDrill(u) {
  if (yardView) yardView.remove();
  const win = (yardView = node("aside", "", document.body, "academy"));
  const top = node("div", "", win, "row");
  node("b", u.name + " · 훈련장", top);
  let page = 0;
  uiBtn(top, "다음 조", () => page++);
  uiBtn(top, "닫기", () => {
    win.remove();
    yardView = null;
  });
  const canvas = node("canvas", "", win);
  canvas.width = 520;
  canvas.height = 212;
  const c = canvas.getContext("2d");
  const base = document.createElement("canvas");
  base.width = 520;
  base.height = 212;
  const g = base.getContext("2d");
  g.imageSmoothingEnabled = c.imageSmoothingEnabled = false;
  rect(g, 0, 0, 520, 212, "#89804e");
  for (let y = 0; y < 212; y += 3)
    for (let x = 0; x < 520; x += 3) {
      const k = noise(x + 6, y, 24);
      rect(
        g,
        x,
        y,
        3,
        3,
        ["#86744a", "#a38550", "#b79760", "#bfa36a", "#a79754"][
          Math.floor(k * 4.9)
        ] || "#b39961",
      );
      if ((x * 773 + y * 13) % 7 < 2) rect(g, x, y, 2, 1, "#fadd9855");
    }
  for (let x = 0; x < 560; x += 16) {
    rect(g, x, 0, 16, 34, "#41392d");
    rect(g, x + 1, 2, 14, 30, x % 3 ? "#81796b" : "#9d9380");
    rect(g, x + 2, 3, 13, 2, "#c6b89b");
    rect(g, x, 14, 16, 2, "#554c40");
    rect(g, x + 7, 16, 2, 17, "#4f453b");
    rect(g, x, 35, 16, 6, "#422b20");
    rect(g, x, 35, 16, 2, "#bb864e");
  }
  for (let x of [8, 142, 270, 406, 495]) {
    rect(g, x, 0, 12, 52, "#513526");
    rect(g, x + 1, 0, 6, 50, "#916243");
    rect(g, x, 28, 12, 4, "#3b3834");
    poly(g, ST().flag, x - 8, 0, x + 18, 0, x + 18, 42, x + 5, 50, x - 8, 42);
    rect(g, x + 3, 11, 4, 27, "#daba74");
    rect(g, x - 4, 20, 18, 4, "#f1d384");
  }
  for (let j = 0; j < 44; j++) rect(g, j * 12, 151, 8, 2, "#e6d294");
  const line = node("small", "", win);
  if (!speed) pace(1);
  function paint() {
    if (!win.isConnected) return;
    if (!formations().includes(u) || document.querySelector("dialog[open]")) {
      win.remove();
      yardView = null;
      return;
    }
    const team = roster(u).sort(
      (a, b) => Number(captain(b)) - Number(captain(a)),
    );
    page %= Math.max(1, Math.ceil(team.length / 4));
    c.drawImage(base, 0, 0);
    for (const [i, p] of team.slice(page * 4, page * 4 + 4).entries()) {
      const x = 48 + i * 128,
        y = 138;
      const inside = inYard(p),
        teach = captain(p),
        training = p.action === "훈련";
      if (inside)
        C.draw(c, uniform(p), x, y, {
          scale: 1.95,
          dir: 6,
          anim: training ? "work" : "idle",
          frame: Math.floor(wind / 125),
        });
      if (!teach) spar(c, p, x, y, wind, 1.95);
      if (inside && p.action === "환복")
        for (let j = 0; j < 7; j++)
          rect(
            c,
            x - 17 + j * 5,
            y - ((wind / 17 + j * 11) % 61),
            4,
            6,
            "#ffe6a7",
          );
      rect(c, x - 43, 158, 121, 50, "#10202df2");
      c.fillStyle = "#ffeecc";
      c.font = "14px Sovereign,sans-serif";
      c.textAlign = "center";
      c.fillText(p.name + " · " + militaryStatus(p), x + 17, 176, 114);
      c.fillStyle = "#c3dfcc";
      c.font = "12px Sovereign,sans-serif";
      c.fillText(
        teach
          ? "통솔 " + leadership(p.id)
          : "숙련 " + (p.drill || 0).toFixed(1),
        x + 17,
        192,
      );
      gauge(
        c,
        x - 31,
        198,
        96,
        5,
        teach ? leadership(p.id) / 10 : (p.drill || 0) / 100,
        teach ? "#ffcd70" : "#72ddbc",
      );
    }
    line.textContent =
      (!speed ? "일시 정지 · " : "") +
      (commander(u)
        ? "훈련 08~18시 · 식사와 휴식 후 복귀"
        : "지휘관 공석 · 훈련 중단") +
      "　" +
      (page + 1) +
      " / " +
      Math.max(1, Math.ceil(team.length / 4));
    requestAnimationFrame(paint);
  }
  requestAnimationFrame(paint);
}
