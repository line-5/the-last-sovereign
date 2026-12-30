// Residents keep their identity and former duty throughout military service.
const formations = () => ST().formations || [],
  activeUnit = () =>
    formations().find((u) => u.id === ST().active) || formations()[0],
  roster = (u) => (u ? people.filter((p) => p.company === u.id) : []),
  wounded = (p) => (p.recover || 0) > day(),
  captain = (p) =>
    p.company &&
    formations().some((u) => u.id === p.company && u.lead === p.id),
  commander = (u) => roster(u).find((p) => p.id === u.lead && !wounded(p)),
  squads = () => houses.filter((b) => b.arch.includes("barracks")),
  fit = (p) =>
    age(p) < 25
      ? 1.12
      : age(p) < 36
        ? 1.2
        : age(p) < 46
          ? 1
          : age(p) < 56
            ? 0.88
            : age(p) < 65
              ? 0.73
              : 0.58,
  rankOf = (p) =>
    captain(p)
      ? "지휘관"
      : p.arm === "a"
        ? "궁병"
        : p.job === "guard"
          ? "경비병"
          : "창병",
  serviceLine = (p) =>
    rankOf(p) +
    " · 숙련 " +
    Math.floor(p.drill || 0) +
    " · 통솔 " +
    leadership(p.id) +
    " · 연령 보정 " +
    Math.round(fit(p) * 100) +
    "%",
  militaryStatus = (p) =>
    wounded(p)
      ? "치료 중 · " + (p.recover - day()) + "일"
      : p.path.length
        ? "이동 중"
        : p.action,
  combatFactor = (p) => fit(p) * (0.9 + (p.drill || 0) / 90);
function initCampaign(loading = false) {
  const s = ST();
  if (!s.formations) {
    let prior = s.army.s + s.army.a;
    s.formations = [{ id: 1, name: "왕실 수비대", lead: null }];
    s.active = 1;
    s.serial = 1;
    if (loading && prior) {
      s.gold += 3 * s.army.s + 4 * s.army.a;
      writeLog("이전 병력 기본 모집비 반환 · 군사에서 새로 선발하세요", []);
    }
    s.army.s = s.army.a = 0;
  }
  for (const [i, q] of s.rivals.entries()) {
    if (q.relation == null) {
      q.relation = 0;
      q.reserve = [60, 90, 110][i];
      q.policy = ["상업", "수성", "팽창"][i];
      q.news = "국경을 개방하고 사절을 기다립니다.";
      if (loading) q.power = Math.min(q.power, [4, 7, 10][i]);
    }
  }
  s.records ??= [];
  eco.walls ??= [];
  reconcileService();
}
function enlist(p, u, arm) {
  if (
    p.company ||
    p === king ||
    office(p) ||
    age(p) < 18 ||
    age(p) >= 75 ||
    wounded(p)
  )
    return;
  p.civilDuty = p.duty ?? -1;
  assign(p, -1);
  p.company = u.id;
  p.arm = arm;
  p.drill ??= p.job === "guard" ? 18 : 0;
}
function discharge(p) {
  delete p.company;
  delete p.yard;
  delete p.arrived;
  if (p.job === "guard") p.job = p.civilDuty === 5 ? "architect" : "farmer";
  for (const u of formations()) if (u.lead === p.id) u.lead = null;
  if (p !== king) assign(p, age(p) < 75 ? (p.civilDuty ?? -1) : -1);
  delete p.civilDuty;
}
function reconcileService() {
  if (!formations().length) return;
  for (const p of people) {
    if (p.company && (p === king || age(p) >= 75 || office(p))) discharge(p);
    if (p.job === "guard" && !p.company && !office(p))
      enlist(p, formations()[0], "s");
  }
  for (const u of formations())
    if (!roster(u).some((p) => p.id === u.lead)) u.lead = null;
  if (eco.autojobs && !staff(5).length) {
    const spare =
      workers().find((p) => p.duty < 0) ||
      (staff(4).length > 1 ? staff(4).at(-1) : null);
    if (spare) assign(spare, 5);
  }
}
function muster(p, h) {
  let b =
    squads()[
      Math.max(
        0,
        formations().findIndex((u) => u.id === p.company),
      ) % squads().length
    ];
  delete p.yard;
  if (wounded(p)) {
    p.action = "치료";
    p.wait = 10;
    go(p, [gate]);
    p.wait = 9;
    return;
  }
  if (h >= 8 && h < 18 && b) {
    let l = entrance(b);
    if (go(p, [l])) {
      p.yard = b.id;
      p.action = "병영 집결";
      p.wait = 14;
      return;
    }
  }
  const patrol = beside(castle).filter((l) => access.has(l.id));
  go(p, [patrol[(p.id + Math.floor(h)) % patrol.length] || gate]);
  p.wait = 12;
  p.action = "경계 근무";
}
function inYard(p) {
  return !!(
    p.company &&
    p.yard != null &&
    !p.path.length &&
    p.inside == null &&
    !p.returning &&
    ["병영 집결", "환복", "훈련", "지휘", "대기"].includes(p.action)
  );
}
function practice(p, lead, amount) {
  const lv = leadership(lead.id);
  p.drill = Math.min(
    100,
    (p.drill || 0) + amount * (0.65 + 0.095 * lv) * fit(p),
  );
  lead.commandXP = Math.min(10, (lead.commandXP || 0) + amount * 0.055);
  lead.drill = Math.min(100, (lead.drill || 0) + amount * 0.28 * fit(lead));
}
function trainStep(dt) {
  let hour = (t / 60) % 24;
  for (const p of people)
    if (inYard(p)) {
      if (hour >= 18 || hour < 8 || wounded(p)) {
        delete p.yard;
        p.wait = 0;
        continue;
      }
      if (p.action === "병영 집결") {
        p.action = "환복";
        p.arrived = t;
        p.wait = 60;
      }
      if (t - p.arrived >= 3) p.action = "대기";
    }
  for (const u of formations()) {
    const lead = commander(u);
    if (!lead || !inYard(lead) || lead.action === "환복") continue;
    for (const p of roster(u)) {
      if (
        p === lead ||
        p.yard !== lead.yard ||
        !inYard(p) ||
        p.action === "환복"
      )
        continue;
      p.action = "훈련";
      lead.action = "지휘";
      practice(p, lead, dt * 0.12);
    }
  }
}
function drillSkip() {
  if (!squads().length) return;
  for (const u of formations()) {
    const lead = commander(u);
    if (!lead) continue;
    for (const p of roster(u))
      if (p !== lead && !wounded(p)) practice(p, lead, 10);
  }
}
function warPanel(row, pick, again) {
  const s = ST(),
    u = activeUnit(),
    win = $("realm"),
    members = roster(u),
    b = squads()[formations().indexOf(u) % squads().length];
  const top = node("div", "", win, "recruit");
  let name = node("input", "", top);
  name.placeholder = "새 부대 이름";
  name.maxLength = 14;
  name.onkeydown = (e) => e.stopPropagation();
  function rename(create) {
    const n = name.value.trim();
    if (!n || formations().some((k) => k.name === n)) {
      name.placeholder = "새 이름을 입력하세요";
      name.value = "";
      return;
    }
    if (create) {
      s.active = ++s.serial;
      formations().push({ id: s.active, name: n, lead: null });
    } else u.name = n;
    again();
  }
  uiBtn(top, "창설", () => rename(true));
  uiBtn(top, "개명", () => rename(false));
  pick(
    "부대 선택",
    formations().map((k) => [k.id, k.name + " · " + roster(k).length + "명"]),
    u.id,
    (v) => (s.active = +v),
  );
  pick(
    "지휘관",
    [
      ["", "공석"],
      ...members
        .filter((p) => !wounded(p))
        .map((p) => [p.id, p.name + " · 통솔 " + leadership(p.id)]),
    ],
    u.lead ?? "",
    (v) => (u.lead = v === "" ? null : +v),
  );
  const hint = node(
    "div",
    !b
      ? "병영이 필요합니다. 목재 16 · 석재 8"
      : !commander(u)
        ? "지휘관이 없어 훈련이 중단됩니다."
        : members.length < 2
          ? "훈련할 병사를 추가하세요."
          : "08~18시 · 지휘관과 함께 병영에 도착하면 훈련합니다.",
    win,
    "hint",
  );
  uiBtn(hint, b ? "병영 보기" : "병영 건설", () => {
    win.close();
    if (!b) choose("building_barracks");
    else {
      following = null;
      cam.x = b.X;
      cam.y = b.Y;
      z = 5.7;
      select(tiles[b.id], false);
      if (!speed) pace(1);
    }
  });
  if (b && members.length)
    uiBtn(hint, "훈련 참관", () => {
      win.close();
      openDrill(u);
    });
  for (const p of members) {
    let r = row(
      p.name +
        " (" +
        age(p) +
        ") · " +
        serviceLine(p) +
        " · " +
        militaryStatus(p) +
        (captain(p)
          ? " · 지휘 경험 " + (Math.floor((p.commandXP || 0) * 100) % 100) + "%"
          : ""),
    );
    if (formations().length > 1) {
      const sel = node("select", "", r);
      sel.title = "부대 이동";
      for (const f of formations()) sel.add(new Option(f.name, f.id));
      sel.value = u.id;
      sel.onchange = () => {
        if (u.lead === p.id) u.lead = null;
        p.company = +sel.value;
        delete p.yard;
        assign(p, -1);
        again();
      };
    }
    uiBtn(
      r,
      "전역",
      () => {
        discharge(p);
        again();
      },
      wounded(p),
    );
  }
  const tools = node("div", "", win, "row");
  uiBtn(tools, "원정 지도", () => observe(0)).className = "on";
  uiBtn(
    tools,
    "투석기 " + s.army.c + "대 · 제작 80금",
    () => {
      s.gold -= 80;
      s.army.c++;
      again();
    },
    !b || s.gold < 80 || s.army.c >= 4,
  );
  uiBtn(tools, "성벽 연결", () => {
    win.close();
    wallStart();
  });
  if (formations().length > 1 && !members.length)
    uiBtn(tools, "빈 부대 해산", () => {
      s.formations = formations().filter((v) => v !== u);
      s.active = s.formations[0].id;
      again();
    });
  node("h3", "주민 선발", win);
  node(
    "small",
    "입대하면 현재 작업을 그만둡니다. 전역하면 원래 업무로 복귀합니다. 병사 1명당 하루 1금과 추가 식량 0.2가 듭니다.",
    win,
  );
  for (const p of workers()) {
    let r = row(
      p.name +
        " · " +
        age(p) +
        "세 · " +
        (tasks[p.duty] || label(p)) +
        " · 통솔 " +
        leadership(p.id),
    );
    for (const k of ["s", "a"]) {
      let price = k === "s" ? 3 : 4;
      uiBtn(
        r,
        UT[k].n + " " + price + "금",
        () => {
          s.gold -= price;
          enlist(p, u, k);
          again();
        },
        !b || s.gold < price || wounded(p),
      );
    }
  }
}
