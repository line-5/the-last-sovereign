function node(tag, txt, parent, cls = "") {
  let n = document.createElement(tag);
  n.textContent = txt;
  n.className = cls;
  parent.append(n);
  return n;
}
function portrait(p, parent) {
  let c = node("canvas", "", parent);
  c.width = 48;
  c.height = 58;
  C.draw(c.getContext("2d"), appearance(p), 24, 52, { scale: 1.17 });
  return c;
}
function book(tab = 0, keep = false) {
  let win = $("book");
  keys = {};
  recordTab = tab;
  if (!keep) $("summary").textContent = "";
  if (!win.open) win.showModal();
  $("migration").checked = migration;
  $("pop").textContent =
    dateOf(day()) +
    "　·　주민 " +
    people.length +
    "명 / 주거 정원 " +
    capacity() +
    "명";
  $("timePanel").hidden = finished;
  $("booktitle").textContent = finished ? "마지막 세대" : "아르덴 주민부";
  let root = $("pages");
  root.replaceChildren();
  root.scrollTop = 0;
  [...$("tabs").children].forEach((b, i) =>
    b.classList.toggle("on", tab === i),
  );
  if (tab === 1) {
    if (!events.length)
      node(
        "p",
        "첫 기록을 기다리고 있습니다. 시간을 넘겨 다음 세대를 관찰하세요.",
        root,
      );
    for (let e of events) {
      let row = node("button", "", root, "entry");
      node("small", dateOf(e.d), row);
      node("span", e.msg, row);
      row.onclick = () => {
        if (e.ids.length) profile(e.ids[0]);
      };
    }
  } else {
    let wrap = node("div", "", root, "cards"),
      list =
        tab === 2 ? archive.filter((p) => p.died != null).reverse() : people;
    if (!list.length)
      node(
        "p",
        tab === 2 ? "아직 사망한 주민이 없습니다." : "생존자가 없습니다.",
        root,
      );
    for (let p of list) {
      let btn = node("button", "", wrap, "record");
      portrait(p, btn);
      let line = node("div", "", btn);
      node("b", p.name, line);
      node("small", age(p) + "세 · " + label(p), line);
      node("span", p.trait + " · " + statusOf(p), line);
      btn.onclick = () => profile(p.id);
    }
  }
}
function profile(id) {
  let p = archive[id],
    win = $("book");
  if (!win.open) {
    keys = {};
    win.showModal();
    recordTab = 0;
  }
  $("timePanel").hidden = true;
  $("summary").textContent = "";
  $("booktitle").textContent = "인물 기록";
  $("pop").textContent = dateOf(day());
  let root = $("pages");
  root.replaceChildren();
  root.scrollTop = 0;
  let r = node("div", "", root, "bio");
  portrait(p, r);
  radar(p, root);
  if (p.company) node("p", serviceLine(p), root);
  let meta = node("div", "", r);
  node("b", p.name + " · " + age(p) + "세 · " + label(p), meta);
  node(
    "small",
    dateOf(p.born) +
      " 출생" +
      (p.died == null ? "" : "　/　" + dateOf(p.died) + " 자연사"),
    meta,
  );
  if (p.died == null)
    node("button", "지도에서 보기", r, "on").onclick = () => {
      win.close();
      cancelBuild();
      if (scoped) lens();
      select(p, true);
      z = Math.max(z, 3.6);
    };
  node("b", p.trait + "　·　" + statusOf(p), root);
  node("div", traitsInfo[traits.indexOf(p.trait)], root);
  if (p.died == null) {
    {
      let members = familyUnits().find((a) => a.includes(p)) || [p],
        line = node("div", "", root, "line5");
      node("span", members.length > 1 ? "가족 이사" : "거주지", line);
      let pick = node("select", "", line);
      for (let [i, b] of dwellings().entries()) {
        let other = residentsOf(b).filter((q) => !members.includes(q)).length;
        let option = new Option(
          i +
            1 +
            " · " +
            A.meta(b.arch).name +
            " (" +
            residentsOf(b).length +
            "/5)",
          i,
        );
        option.disabled =
          other + members.length > 5 ||
          (b === castle && !members.includes(king));
        pick.add(option);
      }
      pick.disabled = members.includes(king) || members.length > 5;
      pick.value = p.res;
      pick.onchange = () => {
        let n = +pick.value;
        for (let q of members) {
          q.preferredHome = n;
          relocate(q, n);
        }
        profile(p.id);
      };
      node(
        "small",
        (members.includes(king)
          ? "왕실 · "
          : members.length > 5
            ? "분가 · "
            : members.length === 1
              ? "개인 가구 · "
              : "가족 · ") + members.map((q) => q.name).join(", "),
        root,
      );
      let shared = residentsOf(lotOf(p)).filter(
        (q) => q !== p && !members.includes(q),
      );
      if (shared.length)
        node(
          "small",
          "함께 거주 · " + shared.map((q) => q.name).join(", "),
          root,
        );
      uiBtn(line, "집 보기", () => {
        win.close();
        cancelBuild();
        let b = lotOf(p);
        cam.x = b.X;
        cam.y = b.Y;
        select(tiles[b.id], false);
      });
    }
    node("p", "“" + thought(p) + "”", root, "quote");
    for (let [k, n] of [
      ["food", "포만감"],
      ["energy", "활력"],
      ["social", "유대감"],
    ]) {
      let line = node("div", "", root, "meter");
      node("span", n, line);
      let bar = node("progress", "", line);
      bar.max = 100;
      bar.value = p[k];
      if (p[k] < 40) bar.classList.add("low");
      node("b", Math.round(p[k]), line);
    }
    if (p.due) node("small", dateOf(p.due) + " 출산 예정", root);
  }
  node("h3", "가족 관계", root);
  for (let [type, ids] of [
    ["부모", p.parents],
    ["배우자", p.partner == null ? [] : [p.partner]],
    ["사별", p.former],
    ["자녀", family(p).map((q) => q.id)],
    [
      "형제자매",
      archive
        .filter((q) => q !== p && q.parents.some((i) => p.parents.includes(i)))
        .map((q) => q.id),
    ],
  ]) {
    if (!ids.length && ["사별", "형제자매"].includes(type)) continue;
    let line = node("div", "", root, "kin");
    node("span", type, line);
    if (!ids.length)
      node("small", type === "부모" ? "기록 없음" : "없음", line);
    for (let i of ids) {
      let v = archive[i];
      node("button", v.name + (v.died != null ? " †" : ""), line).onclick =
        () => profile(i);
    }
  }
  let notes = events.filter((e) => e.ids.includes(p.id));
  if (notes.length) node("h3", "생애 기록", root);
  for (let e of notes) node("div", dateOf(e.d) + "　" + e.msg, root, "story");
}
function hook() {
  $("migration").onchange = (e) => (migration = e.target.checked);
  $("citizens").onclick = () => book();
  $("detail").onclick = () => profile(selected.id);
  $("bookClose").onclick = () => $("book").close();
  [...$("tabs").children].forEach((b, i) => (b.onclick = () => book(i)));
  [...$("timePanel").querySelectorAll("button")].forEach(
    (b) => (b.onclick = () => advance(+b.value)),
  );
}
function bound() {
  let x = (cam.x - 2048) / 32,
    y = (cam.y - 96) / 16,
    i = clamp(x + y, 0, 127),
    j = clamp(y - x, 0, 127);
  cam.x = 2048 + (i - j) * 16;
  cam.y = 96 + (i + j) * 8;
}
