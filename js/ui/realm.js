function stateUI(tab = ST().dispute ? "정쟁" : "군주") {
  const s = ST(),
    win = $("realm");
  win.classList.remove("cartography");
  win.replaceChildren();
  if (!win.open) win.showModal();
  keys = {};
  node("h2", s.nation + " · 국정", win);
  const top = node("div", "", win, "row");
  for (const n of ["군주", "재정·법", "인사·세력", "정쟁", "군사", "외교"])
    uiBtn(top, n, () => (n === "외교" ? observe(0) : stateUI(n)), n === tab);
  uiBtn(top, "닫기", () => win.close());
  const metrics = node("div", "", win, "metrics");
  for (let [k, v] of [
    ["국고", s.gold],
    ["치안", s.order],
    ["부패", s.cor],
    ["영토", s.land],
  ]) {
    let m = node("div", "", metrics);
    node("small", k, m);
    node("b", Math.floor(v), m);
  }
  const row = (t) => {
      const d = node("div", "", win, "line5");
      node("span", t, d);
      return d;
    },
    again = () => stateUI(tab);
  const pick = (label, opts, val, fn) => {
    const e = node("select", "", row(label));
    opts.forEach(([v, n]) => e.add(new Option(n, v)));
    e.value = val;
    e.onchange = () => {
      fn(e.value);
      again();
    };
  };
  if (tab === "군주") {
    const look = (s.look ??= { skin: 1, hairColor: 2, cloak: 1 }),
      nums = (n) => [...Array(n).keys()].map((i) => [i, i + 1 + "번"]);
    let portraitBox = node("div", "", win, "row");
    portrait(king, portraitBox);
    node("b", king.name + " · " + age(king) + "세", portraitBox);
    for (const [k, l, n] of [
      ["skin", "피부", 8],
      ["hairColor", "머리색", 10],
      ["cloak", "망토", 8],
    ])
      pick(l, nums(n), look[k], (v) => (look[k] = +v));
    const i = node("input", "", row("국호"));
    i.value = s.nation;
    i.maxLength = 10;
    i.onkeydown = (e) => e.stopPropagation();
    i.onchange = () => {
      s.nation = i.value.trim() || s.nation;
      again();
    };
    pick(
      "국기 색",
      [
        ["#8e3438", "적색"],
        ["#2f4a7c", "청색"],
        ["#46603d", "녹색"],
        ["#a8823c", "황금"],
      ],
      s.flag,
      (v) => (s.flag = v),
    );
  }
  if (tab === "재정·법") {
    pick(
      "세율",
      [
        [0, "낮음"],
        [1, "보통"],
        [2, "높음"],
      ],
      s.tax,
      (v) => setTax(+v),
    );
    row("어제 세입 " + (s.income ?? 0) + "금");
    for (const k in LAWS)
      uiBtn(
        row(LAWS[k][0] + " — " + LAWS[k][1]),
        s.laws[k] ? "시행 중" : "시행",
        () => {
          s.laws[k] = !s.laws[k];
          again();
        },
      );
  }
  if (tab === "인사·세력") {
    for (const k in POSTS)
      pick(
        POSTS[k],
        [
          ["", "공석"],
          ...eligible().map((p) => [
            p.id,
            `${p.name} (능력 ${skill(p.id)}, 탐욕 ${greed(p.id)}, 호감 ${s.mem[p.id]?.like ?? 50})`,
          ]),
        ],
        s.min[k] ?? "",
        (v) => appoint(k, v),
      );
    for (const k in s.fac) {
      const group = people.filter((p) => faction(p) === k);
      node(
        "h3",
        k + " · " + group.length + "명　지지 " + Math.round(s.fac[k]),
        win,
      );
      for (const p of group)
        uiBtn(row(p.name + " · " + age(p) + "세 · " + label(p)), "인물", () =>
          profile(p.id),
        );
    }
    for (const id of Object.values(s.min))
      row(archive[id].name + "의 기억: " + (s.mem[id]?.log.join(" / ") || ""));
    row(
      s.order >= 70 && s.cor <= 20 && Object.values(s.fac).every((v) => v >= 50)
        ? "안정 국가 달성"
        : "안정 국가 조건: 치안 70↑, 부패 20↓, 모든 세력 50↑",
    );
  }
  if (tab === "정쟁") courtPanel(win, again);
  if (tab === "군사") warPanel(row, pick, again);
}
