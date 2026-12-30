function construction(c) {
  for (let b of projects) {
    let x = b.X,
      y = b.Y;
    for (let l of b.cells)
      poly(
        c,
        "#a78056dd",
        l.X - 16,
        l.Y,
        l.X,
        l.Y - 8,
        l.X + 16,
        l.Y,
        l.X,
        l.Y + 8,
      );
    A.draw(c, b.arch, x, y, {
      rot: b.rot,
      scale: 0.5,
      time: wind,
      alpha: 0.16 + 0.74 * b.progress,
      shadow: false,
    });
    for (let i of [-16, 0, 16]) rect(c, x + i, y - 19, 2, 25, "#674630");
    for (let j of [-16, -7, 1]) rect(c, x - 18, y + j, 37, 2, "#c89559");
    let ratio = projectRatio(b);
    rect(c, x - 21, y - 29, 42, 6, "#11242c");
    rect(
      c,
      x - 20,
      y - 28,
      40 * ratio,
      4,
      b.delivered < b.total ? "#f6c973" : "#62d6a5",
    );
  }
}
function piles(c) {
  let count = {};
  for (let q of eco.loads)
    if (!q.loaded && (q.kind === "goods" || q.dropped)) {
      let l = tiles[q.loc],
        n = count[q.loc] || 0;
      count[q.loc] = n + 1;
      if (n < 3)
        stack(
          c,
          l.X + (n === 0 ? 4 : n === 1 ? -6 : 0),
          l.Y + (n === 2 ? -4 : 3),
          q.items ? { i: q.items.indexOf(Math.max(...q.items)), n: q.n } : q,
        );
    }
}
function projectRatio(b) {
  return (b.delivered / b.total) * 0.3 + 0.7 * b.progress;
}
function siteStatus(b) {
  return (
    Math.floor(projectRatio(b) * 100) +
    "% · 자재 " +
    b.delivered +
    "/" +
    b.total +
    " · " +
    (b.delivered < b.total
      ? "운송 대기"
      : people.some((p) => p.build === b.id)
        ? "시공 중"
        : "인부 대기")
  );
}
function tracker() {
  let a = eco.loads.filter((q) => q.kind === "goods").length;
  $("traffic").textContent =
    "수레 " +
    people.filter((p) => p.cargo != null).length +
    " · 대기 " +
    a +
    " · 공사 " +
    projects.length;
}
function showLogistics(root, row, win) {
  node("h3", "물자 운송", root);
  row("오늘 완료한 운송", eco.trips + "회");
  row("운반 중인 수레", people.filter((p) => p.cargo != null).length + "대");
  for (let i = 0; i < 4; i++)
    row(goods[i] + " 입고 예정", Number(inbound(i).toFixed(1)));
  node(
    "small",
    "수레를 누르거나 추적 버튼을 선택하세요. 청록 점선은 수거 경로, 금색 점선은 배송 경로입니다. 식량이 하루치 미만이면 식량 수거를 우선합니다.",
    root,
  );
  for (let p of people) {
    let q = shipment(p);
    if (!q) continue;
    let line = row(p.name, statusOf(p));
    uiBtn(line, "추적", () => {
      win.close();
      cancelBuild();
      select(p, true);
      cam.x = p.X;
      cam.y = p.Y;
      z = 3.6;
    });
    node("small", itinerary(q), root);
  }
  let waiting = eco.loads.filter((q) => q.owner == null);
  row("배차 대기", waiting.length + "건");
  node("h3", "보관소별 가용 재고", root);
  node(
    "small",
    "건설 자재는 착공 시 확보됩니다. 도로 공사와 배급은 왕국 재고에서 바로 차감합니다.",
    root,
  );
  for (let b of stores()) {
    let line = row(
      depotName(b),
      b === castle ? "왕실 비축고" : A.meta(b.arch).name,
    );
    uiBtn(line, "위치", () => {
      win.close();
      select(tiles[b.id], false);
      cam.x = b.X;
      cam.y = b.Y;
    });
    node("small", inventory(b), root);
  }
  node("h3", "건설 현장", root);
  if (!projects.length) node("small", "진행 중인 공사가 없습니다.", root);
  for (let b of projects) {
    let line = row(A.meta(b.arch).name, siteStatus(b));
    uiBtn(line, "보기", () => {
      win.close();
      cancelBuild();
      select(tiles[b.id], false);
      cam.x = b.X;
      cam.y = b.Y;
    });
  }
  node("h3", "가족과 주거", root);
  node(
    "small",
    "부부와 미성년 자녀가 함께 살며 한 집에 최대 5명까지 입주합니다. 가족이 많으면 가까운 빈집에 나눠 살아요. ✓ 표시는 현재 집에 있는 주민입니다.",
    root,
  );
  for (let b of dwellings()) {
    let line = row(
      dwellings().indexOf(b) + 1 + " · " + A.meta(b.arch).name,
      houseStatus(b),
    );
    line.querySelector("b").style =
      "white-space:pre-line;font-size:12px;max-width:60%";
    uiBtn(line, "보기", () => {
      win.close();
      select(tiles[b.id], false);
      cam.x = b.X;
      cam.y = b.Y;
    });
  }
}
