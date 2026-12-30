function observe(i) {
  const s = ST(),
    q = s.rivals[i],
    win = $("realm"),
    u = activeUnit();
  keys = {};
  win.classList.add("cartography");
  win.replaceChildren();
  if (!win.open) win.showModal();
  const top = node("div", "", win, "row");
  node("b", "세계 지도", top);
  uiBtn(top, "군사", () => stateUI("군사"));
  uiBtn(top, "닫기", () => win.close());
  const cv = node("canvas", "", win, "sea");
  cv.width = 760;
  cv.height = 440;
  cv.onpointerdown = (e) => {
    const r = cv.getBoundingClientRect(),
      x = ((e.clientX - r.x) * 760) / r.width,
      y = ((e.clientY - r.y) * 440) / r.height;
    capitals.slice(1).forEach(([a, b], j) => {
      if (Math.hypot(a - x, b - y) < 90) observe(j);
    });
  };
  const tabs = node("div", "", win, "nations");
  s.rivals.forEach((v, j) =>
    uiBtn(tabs, v.name + " · " + attitude(v), () => observe(j), i === j),
  );
  node(
    "p",
    q.policy +
      " 중심　·　호감 " +
      q.relation +
      "　·　병력 " +
      Math.round(q.power) +
      "　·　성벽 " +
      q.wall +
      "　·　" +
      (i ? "해로" : "육로"),
    win,
  );
  node("div", q.owned ? "왕국 직할령 · 매일 세입 +15금" : q.news, win, "hint");
  if (!q.owned) {
    node(
      "small",
      "호감 20부터 교역, 55부터 동맹 지원 · −20부터 군비 확장, −55부터 습격",
      win,
    );
    const bar = node("div", "", win, "treaties");
    if (q.sent === day())
      node("span", "오늘 사절을 보냈습니다. 내일 다시 교섭하세요.", bar);
    else
      ["선물 15금", "교역 목재 4", "조공 강요", "휴전 25금"].forEach((n, j) =>
        uiBtn(
          bar,
          n,
          () => {
            diplomacy(q, j);
            observe(i);
          },
          [
            s.gold < 15,
            eco.stock[1] < 4 || q.relation <= -20,
            false,
            s.gold < 25 || q.relation >= 0,
          ][j],
        ),
      );
    const team = roster(u).filter((p) => !wounded(p)),
      cost = team.length + (i ? 4 : 1);
    const bottom = node("div", "", win, "row");
    node(
      "b",
      u.name +
        " " +
        team.length +
        "명 · 식량 " +
        cost +
        " / " +
        Math.floor(eco.stock[0]),
      bottom,
    );
    const ready =
      commander(u) && team.length && eco.stock[0] >= cost && !finished;
    uiBtn(
      bottom,
      "원정 준비",
      () => {
        bottom.replaceChildren();
        node(
          "span",
          "선전포고 시 호감 −100으로 전환되며 식량을 소모합니다.",
          bottom,
        );
        uiBtn(bottom, "취소", () => observe(i));
        uiBtn(bottom, "출정", () => {
          withdraw(0, cost);
          q.relation = -100;
          q.news = "전쟁 상태";
          for (const a of s.rivals) if (a !== q && !a.owned) relation(a, -10);
          bar.replaceChildren();
          tabs.replaceChildren();
          for (const el of [...win.children])
            if (![top, cv].includes(el)) el.remove();
          bottom.replaceChildren();
          top.replaceChildren();
          cv.onpointerdown = null;
          const info = node("b", "출정", top);
          win.scrollTop = 0;
          win.oncancel = (e) => e.preventDefault();
          let started = false;
          function arrive() {
            if (started) return;
            started = true;
            win.oncancel = null;
            win.close();
            battle(q, u, team);
          }
          uiBtn(top, "전장으로", arrive);
          animateAtlas(replaceChart(cv), i, { team, unit: u, info, arrive });
        }).className = "danger";
      },
      !ready,
    ).className = "danger";
    if (!ready)
      node("small", "군사에서 지휘관을 지정하고 식량을 확보하세요.", win);
  }
  animateAtlas(cv, i);
  win.scrollTop = 0;
}
function replaceChart(cv) {
  const next = cv.cloneNode();
  cv.replaceWith(next);
  return next;
}
