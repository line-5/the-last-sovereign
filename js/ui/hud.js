function zones(c, cx, cy) {
  if (!plan) return;
  if (zoneTime < 0) {
    zoneTime = t;
    zone = [];
    let [w, h] = A.meta(plan).footprint.tiles;
    for (let l of tiles) {
      if (!access.has(l.id) && !neighbors(l).some((n) => access.has(n.id)))
        continue;
      let b = lot(plan, l, [w, h]);
      if (!problem(b, true)) zone.push(l);
    }
  }
  let taken = new Set([
      ...people.flatMap((p) => [p.loc, p.target, ...p.path]),
      ...eco.loads.map((q) => q.loc),
    ]),
    dim = !!shortage(plan),
    size = A.meta(plan).footprint.tiles;
  for (let l of zone) {
    if (
      Math.abs(l.X - cam.x) > cx / z + 18 ||
      Math.abs(l.Y - cam.y) > cy / z + 12
    )
      continue;
    if (lot(plan, l, size).cells.some((k) => taken.has(k.id))) continue;
    let x = l.X,
      y = l.Y;
    poly(
      c,
      dim ? "#efab38ac" : "#37e9ac99",
      x - 15,
      y,
      x,
      y - 7,
      x + 15,
      y,
      x,
      y + 7,
    );
    rect(c, x - 1, y - 1, 2, 2, dim ? "#fff4a0" : "#ddffed");
  }
}
function refreshHUD() {
  if (!eco) return;
  tracker();
  let state = ST();
  $("treasury").textContent =
    Math.floor(state.gold) + " 금 · 영토 " + state.land;
  document.querySelector("#crownNav .on").textContent = state.dispute
    ? "국정 !"
    : "국정";
  $("arms").textContent = "군사 " + soldiers();
  $("landName").textContent = state.nation + " 군도";
  let cap = limits(),
    n = people.length;
  $("foodAmt").textContent = Math.floor(eco.stock[0]) + "/" + cap[0];
  for (let i = 1; i < 4; i++)
    $("amt" + i).textContent = Math.floor(eco.stock[i]);
  $("foodDay").textContent = finished
    ? "통치 종료"
    : eco.missing
      ? "배급 실패 " + eco.missing + "/6"
      : (eco.stock[0] / Math.max(1, n * eco.ration)).toFixed(1) + "일분";
  $("supply").classList.toggle("alert", eco.stock[0] < n * 1.2 || finished);
  $("desk").textContent = finished
    ? "기록"
    : (atDesk() ? "집무 중" : eco.returning ? "귀성 중" : "부재 중") +
      " · " +
      eco.queue.length +
      "건";
  $("desk").classList.toggle("alert", eco.queue.length >= 5);
  $("travel").textContent = pendingTrip
    ? "이동 취소"
    : eco.away
      ? "왕궁 귀환"
      : "왕 외출";
  $("travel").disabled = finished;
  $("travel").classList.toggle("on", pendingTrip);
  $("travel").onclick = eco.away && !pendingTrip ? returnToCourt : toggleTrip;
  $("endGame").hidden = !finished;
  $("endGame").textContent =
    eco.missing >= 6
      ? "배급 6회 연속 실패 · 왕국 해체"
      : "마지막 주민이 세상을 떠났습니다";
}
function uiBtn(parent, text, fn, disabled = false) {
  let b = node("button", text, parent);
  b.disabled = disabled;
  b.onclick = fn;
  return b;
}
function council(tab = "stock") {
  keys = {};
  let win = $("council"),
    root = $("content5"),
    pos = win.open && win.dataset.tab === tab ? root.scrollTop : 0;
  win.dataset.tab = tab;
  if (!win.open) win.showModal();
  root.replaceChildren();
  [...$("nav5").children].forEach((b) =>
    b.classList.toggle("on", b.value === tab),
  );
  let row = (name, value) => {
    let r = node("div", "", root, "line5");
    node("span", name, r);
    node("b", value, r);
    return r;
  };
  if (tab === "stock") {
    node("h3", "왕실 비축고", root);
    let cap = limits();
    goods.forEach((g, i) => {
      let r = row(g, Number(eco.stock[i].toFixed(2)) + " / " + cap[i]);
      let bar = node("progress", "", r);
      bar.max = cap[i];
      bar.value = eco.stock[i];
    });
    row("하루 배급량", people.length * eco.ration + " 식량");
    let r = row("하루 두 번 배급", "");
    for (let [n, k] of [
      ["정상", 1],
      ["절약", 0.75],
    ]) {
      let b = uiBtn(r, n, () => {
        eco.ration = k;
        council();
        refreshHUD();
      });
      b.classList.toggle("on", eco.ration === k);
    }
    node(
      "small",
      "정오와 자정에 주민당 0.5씩 소비합니다. 절약하면 매일 민심이 1 하락합니다. 배급이 여섯 번 연속 끊기면 통치가 끝납니다.",
      root,
    );
    node("h3", "오늘의 입출고", root);
    row(
      "입고량",
      eco.ledger
        .map((a, i) => goods[i] + " " + Number(a.toFixed(1)))
        .join(" · "),
    );
    row(
      "식량 소비 / 저장 초과",
      eco.used + " / " + Number(eco.wasted.toFixed(1)),
    );
    if (eco.report)
      row("어제의 식량 수지", (eco.report.got[0] - eco.report.used).toFixed(1));
    node(
      "small",
      "농장마다 두 고랑에서 농부가 한 명씩 경작합니다. 창고를 지으면 비축 한도가 늘어납니다. 벌목장·광산·채석장·풍차 보너스는 종류별로 한 번 적용됩니다.",
      root,
    );
    uiBtn(
      root,
      "생산 시설 짓기",
      () => {
        win.close();
        openBuild();
      },
      finished,
    );
  } else if (tab === "logistics") {
    showLogistics(root, row, win);
  } else if (tab === "crew") {
    node("h3", "생산 인력 배치", root);
    row(
      "농사 · 벌목 · 채석 · 채굴 · 운송 · 건설",
      tasks.map((n, i) => staff(i).length + "명").join(" / "),
    );
    node(
      "small",
      "성년 주민만 배치할 수 있습니다. 본업으로 돌아가면 생산에서 빠집니다. 운송 인력이 수레로 물자를 입고하고 건설 인력이 건물을 완성합니다. 건설 인력도 빈 시간에 운송을 돕습니다.",
      root,
    );
    let r = row("농장 일자리", staff(0).length + " / " + farmland().length * 2);
    let auto = uiBtn(
      r,
      eco.autojobs ? "자동 충원 켜짐" : "자동 충원 꺼짐",
      () => {
        eco.autojobs = !eco.autojobs;
        council(tab);
      },
    );
    node(
      "small",
      "자동 충원은 매일 자정에 농사 2명, 나머지 작업 각 1명까지 보충합니다. 직접 배치하면 자동 충원이 꺼집니다.",
      root,
    );
    node(
      "small",
      "시간 넘기기 · 하루 생산 기준　" +
        tasks
          .slice(0, 4)
          .map((k, i) => k + " " + outputLimit(i))
          .join(" · "),
      root,
    );
    for (let p of workers()) {
      let r = row(p.name + " · " + label(p), statusOf(p)),
        s = node("select", "", r);
      uiBtn(
        r,
        "관찰",
        () => {
          win.close();
          closeBrush();
          select(p, true);
          cam.x = p.X;
          cam.y = p.Y;
          z = Math.min(5.2, W / 80);
        },
        false,
      );
      ["본업", ...tasks].forEach((n, i) => s.add(new Option(n, i - 1)));
      s.value = p.duty ?? -1;
      s.disabled = finished;
      s.onchange = () => {
        assign(p, +s.value);
        eco.autojobs = false;
        council(tab);
      };
    }
    if (staff(0).length > farmland().length * 2)
      node("b", "농장 부족 · 초과 배치된 농부는 대기합니다.", root);
  } else {
    node(
      "h3",
      atDesk() ? "왕궁에서 집무 중" : "통치자가 자리를 비웠습니다",
      root,
    );
    row("민심 / 이웃 공국과의 관계", eco.trust + " / " + eco.ties);
    row("대기 / 처리 완료", eco.queue.length + "건 / " + eco.handled + "건");
    node(
      "small",
      "게임 시간 2시간마다 업무가 들어옵니다. 왕궁에 있으면 75분마다 1건을 자동 결재합니다. 5건 이상 쌓인 상태에서 새 업무가 들어오면 민심과 외교 관계가 하락합니다. 민심 40 미만이면 생산이 줄어듭니다.",
      root,
    );
    if (eco.away) uiBtn(root, "왕궁으로 복귀", returnToCourt, finished);
    let price = eco.ties >= 75 ? 3 : 5;
    node(
      "small",
      "공국과 관계 40 이상이면 식량 15를 수입할 수 있습니다. 75 이상이면 광물 가격이 5에서 3으로 내려갑니다.",
      root,
    );
    uiBtn(
      root,
      "곡물 수입 · 광물 −" + price + " / 식량 +15",
      () => {
        withdraw(3, price);
        put(0, 15);
        council("desk");
      },
      !atDesk() ||
        eco.ties < 40 ||
        eco.stock[3] < price ||
        limits()[0] - eco.stock[0] - inbound(0) < 15,
    );

    for (let [i, q] of eco.queue.entries()) {
      let a = requests[q.type],
        r = node("section", "", root, "petition");
      node("b", a[0] + " · " + a[1], r);
      node(
        "small",
        q.who + "　·　" + Math.floor((t - q.since) / 60) + "시간 대기",
        r,
      );
      node("div", a[2], r);
      uiBtn(r, "일반 결재", () => resolveCase(i, false, true), !atDesk());
      uiBtn(
        r,
        "지원 · " + goods[a[3]] + " −" + a[4] + " / 관계 +6",
        () => resolveCase(i, true, true),
        !atDesk() || eco.stock[a[3]] < a[4],
      );
    }
    if (eco.log.length) {
      node("h3", "최근 결재", root);
      for (let item of eco.log) node("small", item, root);
    }
  }
  root.scrollTop = pos;
  refreshHUD();
}
