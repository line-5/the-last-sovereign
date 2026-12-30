// PHASE 3 (v0.21~v0.30) 전쟁: 모병, 전술 전투, 공성, 점령
const UT = {
  s: { n: "창병", cost: 15, size: 5, hp: 100, dmg: 9, range: 20, v: 34 },
  a: { n: "궁병", cost: 20, size: 5, hp: 70, dmg: 6, range: 120, v: 30 },
  c: { n: "투석기", cost: 80, size: 1, hp: 90, dmg: 28, range: 180, v: 14 },
};
function battle(q, unit, team) {
  const s = ST(),
    win = $("war"),
    prev = speed;
  pace(0);
  win.replaceChildren();
  const ground = siegeMap(q);
  const bar = node("div", "", win, "row"),
    info = node(
      "p",
      "부대를 누르고, 이동할 곳이나 공격할 대상을 누르세요",
      win,
    ),
    cv = node("canvas", "", win);
  cv.width = 640;
  cv.height = 360;
  const g = cv.getContext("2d");
  g.imageSmoothingEnabled = false;
  const lead = leadership(unit.lead),
    units = [],
    add = (side, k, x, y, n) =>
      units.push({
        side,
        k,
        x,
        y,
        n,
        hp: UT[k].hp,
        mor: side ? 70 : (s.fed === false ? 50 : 75) + lead * 2,
        fat: 0,
        goal: null,
      });
  const equipment = s.army.c;
  for (let j = 0; j < team.length; j++) {
    const p = team[j];
    add(0, p.arm, 105 - 35 * Math.floor((j % 18) / 6), 55 + (j % 6) * 48, 1);
    const f = units.at(-1);
    f.person = p;
    f.factor = combatFactor(p);
    f.mor += Math.min(15, (p.drill || 0) / 6);
  }
  for (let j = 0; j < equipment; j++) add(0, "c", 18, 65 + j * 68, 1);
  const total = Math.max(1, Math.round(q.power)),
    foe = Math.min(6, Math.ceil(total / 2));
  for (let i = 0; i < Math.min(6, foe); i++)
    add(
      1,
      i % 2 ? "a" : "s",
      i % 2 ? 470 : 390,
      60 + i * 50,
      Math.floor(total / foe) + Number(i < total % foe),
    );
  let gateHp = q.wall * 90,
    sel = null,
    auto = false,
    done = false,
    last = performance.now(),
    shots = [];
  const gateT = { x: 430, y: 180, gate: true },
    alive = (side) =>
      units.filter((u) => u.side === side && u.hp > 0 && u.mor > 15),
    d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const end = (won) => {
    if (done) return;
    done = true;
    let injured = 0;
    s.army.c = units.filter((u) => !u.side && u.k === "c" && u.hp > 0).length;
    for (const f of units)
      if (f.person) {
        if (f.hp <= 0 || f.mor <= 15) {
          f.person.recover = day() + 3;
          injured++;
          assign(f.person, -1);
        } else if (f.hp < UT[f.k].hp || won)
          f.person.drill = Math.min(100, (f.person.drill || 0) + 2);
      }
    writeLog(
      unit.name +
        " · " +
        q.name +
        (won ? " 점령" : " 퇴각") +
        " · 부상 " +
        injured +
        "명",
      team.map((p) => p.id),
    );
    if (won) {
      q.owned = true;
      s.land++;
      s.gold += 150;
      writeLog(q.name + " 점령 완료", []);
    } else {
      const defenders = units.filter((u) => u.side);
      const losses = defenders.reduce(
        (sum, u) => sum + u.n * (1 - Math.max(0, u.hp) / UT[u.k].hp),
        0,
      );
      q.power = Math.max(1, q.power - Math.floor(losses));
    }
    win.close();
    pace(prev);
    notify(
      won ? q.name + " 점령! 영토가 넓어졌습니다" : "원정군이 물러났습니다",
    );
    if (s.rivals.every((r) => r.owned)) notify("군도 통일을 달성했습니다");
  };
  const autoBtn = uiBtn(bar, "자동 지휘", () => {
    auto = !auto;
    autoBtn.textContent = auto ? "직접 지휘" : "자동 지휘";
    for (let u of units) if (!u.side) u.goal = null;
    info.textContent = auto ? "자동 지휘 중" : "직접 지휘 중";
  });
  uiBtn(bar, "항복 권고", () => {
    const e = alive(1),
      m = e.reduce((a, u) => a + u.mor, 0) / (e.length || 1);
    if (gateHp <= 0 && m < 55) end(true);
    else info.textContent = "적이 거부했습니다. 성문을 부수고 사기를 꺾으세요";
  });
  uiBtn(bar, "퇴각", () => end(false));
  win.oncancel = (e) => {
    e.preventDefault();
    end(false);
  };
  cv.onpointerdown = (e) => {
    const b = cv.getBoundingClientRect(),
      p = {
        x: ((e.clientX - b.left) * 640) / b.width,
        y: ((e.clientY - b.top) * 360) / b.height,
      },
      hit = units.find((u) => u.hp > 0 && d(u, p) < 20);
    if (hit && !hit.side) {
      sel = hit;
      info.textContent = `${hit.person?.name || ""} ${UT[hit.k].n} ${hit.n} · 사기 ${hit.mor | 0} · 피로 ${hit.fat | 0}`;
    } else if (sel)
      sel.goal =
        hit ||
        (gateHp > 0 && Math.abs(p.x - 441) < 22 && Math.abs(p.y - 180) < 34
          ? gateT
          : p);
  };
  function tick(now) {
    if (done) return;
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    for (const u of units) {
      if (u.hp <= 0) continue;
      u.fighting = u.moving = false;
      const T = UT[u.k];
      if (u.mor <= 15) {
        u.x += (u.side ? 1 : -1) * 40 * dt;
        continue;
      }
      const near = alive(1 - u.side).sort((a, b) => d(u, a) - d(u, b))[0];
      if (u.goal && (u.goal.hp <= 0 || u.goal.mor <= 15)) u.goal = null;
      if (!u.side && auto && !u.goal)
        u.goal =
          gateHp > 0 && (!near || u.k === "c" || near.x > 418)
            ? gateT
            : near || { x: 580, y: 180 };
      let tg = u.goal;
      if (!u.side && auto && !near && gateHp <= 0)
        tg = u.goal = { x: 580, y: 180 };
      if (
        (!tg || (!tg.hp && !tg.gate)) &&
        near &&
        d(u, near) <= (u.side ? 150 : T.range)
      )
        tg = near;
      if (tg === gateT && gateHp > 0 && u.k === "s" && near && d(u, near) < 35)
        tg = near;
      if (tg === gateT && gateHp <= 0) tg = u.goal = null;
      if (!tg) continue;
      if (!u.side && gateHp > 0 && u.k === "s" && tg.x > 418) tg = gateT;
      const foeT = tg.gate || (tg.hp > 0 && tg.side !== u.side),
        reach = foeT ? (tg.gate ? Math.max(24, T.range) : T.range) : 3,
        dist = d(u, tg);
      if (dist > reach) {
        if (u.side && u.k === "a" && gateHp > 0) continue;
        const v = T.v * (u.person ? fit(u.person) : 1) * (1 - u.fat / 200) * dt;
        let nx = u.x + ((tg.x - u.x) / dist) * v,
          ny = u.y + ((tg.y - u.y) / dist) * v;
        if (!u.side && nx > 418 && u.x <= 418) {
          if (gateHp > 0) nx = 418;
          else if (Math.abs(u.y - 180) > 24) {
            nx = 418;
            ny = u.y + Math.sign(180 - u.y) * v;
          }
        }
        u.moving = true;
        u.x = nx;
        u.y = ny;
        u.fat = Math.min(100, u.fat + dt * 2);
      } else if (foeT) {
        u.fighting = true;
        const power =
          T.dmg *
          (u.person ? u.factor : Math.sqrt(u.n / 2)) *
          (1 - u.fat / 200) *
          dt;
        u.fat = Math.min(100, u.fat + dt * 3);
        if (T.range > 50 && Math.random() < dt * 3)
          shots.push({ x: u.x, y: u.y - 12, tx: tg.x, ty: tg.y, t: 0, k: u.k });
        if (tg.gate)
          gateHp -= power * (u.k === "c" ? 3 : u.k === "s" ? 1 : 0.2);
        else {
          const cover = tg.side && tg.x > 430 && gateHp > 0 ? 0.6 : 1;
          tg.hp -= power * cover;
          tg.mor -= power * cover * 0.6;
        }
      } else {
        u.goal = null;
        u.fat = Math.max(0, u.fat - dt * 5);
      }
    }
    g.drawImage(ground, 0, 0);
    OBJ.draw(g, gateHp > 0 ? "gate" : "rubble", 430, 150);
    OBJ.draw(g, "tent", 30, 30, s.flag);
    for (const u of [...units].sort((a, b) => a.y - b.y)) {
      if (u.hp <= 0 || u.x < -20 || u.x > 660) continue;
      const col = u.side ? q.col : s.flag;
      rect(g, u.x - 9, u.y - 30, 18, 4, col);
      if (u === sel) {
        g.strokeStyle = "#fff1ae";
        g.strokeRect(u.x - 18, u.y - 30, 36, 36);
      }
      if (u.k === "c") OBJ.draw(g, "catapult", u.x, u.y, col);
      else
        for (let i = 0; i < Math.min(3, u.n); i++)
          C.draw(
            g,
            {
              ...C.preset(
                u.k === "a" ? "archer" : "guard",
                u.person?.look ?? u.side * 9 + i + 1,
              ),
              item: u.k === "a" ? "bow" : "spear",
              cloak: u.side ? 3 : 1,
            },
            u.x - (Math.min(3, u.n) - 1) * 5 + i * 10,
            u.y + (i % 2) * 5,
            {
              anim: u.fighting ? "work" : u.moving ? "walk" : "idle",
              dir: u.side ? 2 : 6,
              frame: ((now / 110) | 0) % 4,
              scale: 0.55,
            },
          );
      g.fillStyle = col;
      g.fillRect(u.x - 15, u.y + 9, (30 * u.hp) / UT[u.k].hp, 3);
    }
    shots = shots.filter((o) => (o.t += dt * 2) < 1);
    for (const o of shots) {
      g.fillStyle = o.k === "c" ? "#4b5050" : "#eadfc4";
      g.fillRect(
        o.x + (o.tx - o.x) * o.t,
        o.y + (o.ty - o.y) * o.t - Math.sin(o.t * 3.14) * 40,
        o.k === "c" ? 6 : 2,
        o.k === "c" ? 6 : 2,
      );
    }
    g.fillStyle = "#fff1ae";
    g.fillText("성문 " + Math.max(0, gateHp | 0), 425, 140);
    if (!alive(0).some((u) => u.person)) return end(false);
    if (
      !alive(1).length &&
      gateHp <= 0 &&
      alive(0).some((u) => u.person && u.x > 550)
    )
      return end(true);
    if (!alive(1).length)
      info.textContent =
        gateHp > 0
          ? "수비대가 무너졌습니다. 성문을 부수세요."
          : "성문 돌파 · 왕궁으로 이동하세요.";
    requestAnimationFrame(tick);
  }
  win.showModal();
  requestAnimationFrame(tick);
}
