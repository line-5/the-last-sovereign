const issues = [
  {
    title: "사라진 공사비",
    desc: "석재 대금에 허위 영수증이 섞였습니다. 귀족들은 장부를 봉인하라고 압박합니다.",
    opts: [
      ["공개 조사", -12, -12, 3, -12, 3, 8],
      ["비밀 합의", 18, 12, -4, 8, 1, -10],
      ["공사 중단", 0, -3, -5, 1, -8, 2],
    ],
  },
  {
    title: "항구의 독점권",
    desc: "상인 조합이 외국 선박의 하역권을 독점하는 대가로 왕실에 돈을 내겠다고 합니다.",
    opts: [
      ["독점 허가", 25, 9, -2, 4, 12, -14],
      ["자유 경쟁", 0, -4, 1, -3, -6, 9],
      ["공영 부두", -18, -7, 5, -8, 4, 12],
    ],
  },
  {
    title: "경비대의 밀고",
    desc: "관료가 사병을 동원했다는 탄원이 올라왔습니다. 치안관은 탄원인의 이름을 요구합니다.",
    opts: [
      ["증인 보호", -10, -8, 5, -9, 1, 8],
      ["명단 인계", 0, 7, 6, 12, -4, -13],
      ["청문회", -4, -3, -2, -4, 6, 5],
    ],
  },
  {
    title: "곡물세 저항",
    desc: "노동자들이 세금 경감을 요구하며 광장에 모였습니다. 상단은 당장 시장을 열라고 합니다.",
    opts: [
      ["세금 환급", -20, -4, 6, -6, -3, 18],
      ["강제 해산", 4, 4, 5, 7, 6, -19],
      ["세력 간 중재", -6, -1, 1, -4, 4, 6],
    ],
  },
];
function politicsDay() {
  const s = ST();
  s.records ??= [];
  const suspects = Object.values(s.min).sort((a, b) => greed(b) - greed(a));
  const id = suspects[0];
  if (
    id != null &&
    rand() < (greed(id) / 30 + s.cor / 250) * (s.laws.audit ? 0.3 : 1)
  ) {
    const lost = Math.min(Math.floor(s.gold), 2 + greed(id));
    s.gold -= lost;
    s.cor = clampP(s.cor + 2);
    s.evidence = {
      id,
      lost: lost + (s.evidence?.id === id ? s.evidence.lost : 0),
    };
    writeLog("회계 불일치 · " + lost + "금 누락", [id]);
  }
  if (s.dispute && day() >= s.dispute.due) {
    s.order = clampP(s.order - 8);
    s.cor = clampP(s.cor + 5);
    s.records.unshift(
      "기한 만료 · " + issues[s.dispute.i].title + " · 치안 −8",
    );
    delete s.dispute;
  }
  if (!s.dispute && (s.days === 1 || s.days % (s.cor >= 40 ? 3 : 6) === 0)) {
    const i = (s.issueNo || 0) % issues.length;
    s.issueNo = (s.issueNo || 0) + 1;
    s.dispute = { i, due: day() + 4 };
    notify("국정 · 정쟁　" + issues[i].title + " · 4일 안에 결정");
  }
  if (s.cor >= 60) {
    s.order = clampP(s.order - 3);
    s.fac.노동자 = clampP(s.fac.노동자 - 3);
  }
  s.records.length = Math.min(8, s.records.length);
}
function courtPanel(win, again) {
  const s = ST(),
    d = s.dispute;
  node(
    "p",
    "부패가 높아지면 세입이 줄고 60부터 매일 치안과 노동자 지지가 3씩 감소합니다. 재정·법에서 감찰 제도를 시행할 수 있습니다.",
    win,
    "hint",
  );
  if (s.evidence) {
    const { id, lost } = s.evidence;
    node("h3", archive[id].name + " · 횡령 증거 " + lost + "금", win);
    uiBtn(win, "환수 및 해임", () => {
      const k = office(archive[id]);
      if (k) appoint(k, "");
      s.gold += lost;
      s.cor = clampP(s.cor - 8);
      s.fac.귀족 = clampP(s.fac.귀족 - 10);
      delete s.evidence;
      again();
    });
    uiBtn(win, "묵인 · 귀족 +5, 부패 +5", () => {
      s.cor = clampP(s.cor + 5);
      s.fac.귀족 = clampP(s.fac.귀족 + 5);
      delete s.evidence;
      again();
    });
  }
  if (d) {
    const v = issues[d.i];
    node("h3", v.title + "　·　" + (d.due - day()) + "일 남음", win);
    node("p", v.desc, win);
    node("small", "기한을 넘기면 치안 −8 · 부패 +5", win);
    for (const [name, ...a] of v.opts) {
      const btn = uiBtn(
        win,
        name,
        () => {
          s.gold += a[0];
          s.cor = clampP(s.cor + a[1]);
          s.order = clampP(s.order + a[2]);
          Object.keys(s.fac).forEach((k, j) => {
            s.fac[k] = clampP(s.fac[k] + a[j + 3]);
            for (const p of people.filter((p) => faction(p) === k))
              remember(p.id, name, a[j + 3]);
          });
          s.records.unshift(dateOf(day()) + " · " + v.title + " / " + name);
          writeLog(s.records[0], []);
          delete s.dispute;
          again();
        },
        s.gold + a[0] < 0,
      );
      btn.className = "ruling";
      node(
        "small",
        a
          .map(
            (x, i) =>
              ["국고", "부패", "치안", "귀족", "상인", "노동자"][i] +
              (x >= 0 ? "+" : "") +
              x,
          )
          .join("　"),
        btn,
      );
    }
  } else node("h3", "계류 중인 안건 없음", win);
  for (let msg of s.records) node("p", msg, win, "hint");
}
const attitude = (q) =>
  q.owned
    ? "점령지"
    : q.relation >= 55
      ? "동맹"
      : q.relation >= 20
        ? "우호"
        : q.relation <= -55
          ? "교전"
          : q.relation <= -20
            ? "경계"
            : "중립";
function relation(q, d) {
  q.relation = clamp(q.relation + d, -100, 100);
}
function diplomacy(q, k) {
  if (q.owned || q.sent === day()) return;
  const s = ST();
  if (k === 0 && s.gold >= 15) {
    s.gold -= 15;
    q.reserve += 15;
    relation(q, q.policy === "상업" ? 26 : 20);
    q.news = "사절의 선물을 받아들였습니다.";
  } else if (k === 1 && eco.stock[1] >= 4 && q.relation > -20) {
    withdraw(1, 4);
    s.gold += 8;
    relation(q, 10);
    q.news = "목재 무역이 성사되었습니다.";
  } else if (k === 2) {
    relation(q, -30);
    const payment = Math.min(q.reserve, 12);
    q.reserve -= payment;
    s.gold += payment;
    q.news = "조공 강요에 반발하며 " + payment + "금을 내주었습니다.";
  } else if (k === 3 && s.gold >= 25 && q.relation < 0) {
    s.gold -= 25;
    relation(q, 35);
    q.news = "휴전 교섭으로 긴장이 완화됐습니다.";
  } else return;
  q.sent = day();
  writeLog(q.name + " · " + q.news, []);
}
function foreignDay() {
  const s = ST();
  for (const [i, q] of s.rivals.entries()) {
    if (q.owned) continue;
    q.reserve += q.policy === "상업" ? 6 : 4;
    const recruit = q.relation <= -20 ? 2 : q.policy === "팽창" ? 5 : 9;
    if (q.reserve >= 12 && s.days % recruit === 0 && q.power < 12 + i * 4) {
      q.reserve -= 12;
      q.power++;
      q.news = "변경 수비대에 병사 1명을 충원했습니다.";
    }
    if (
      q.relation <= -20 &&
      q.wall < 4 &&
      q.reserve >= 45 &&
      s.days % (q.policy === "수성" ? 3 : 6) === 0
    ) {
      q.wall++;
      q.reserve -= 45;
      q.news = "국경 성벽을 증축했습니다.";
    }
    if (q.relation >= 20 && q.reserve >= 6 && s.days % 2 === 0) {
      q.reserve -= 6;
      s.gold += 6;
      q.news = "상단 방문 · 관세 6금";
      if (q.relation >= 55) {
        give(0, 5);
        q.news += " · 식량 5 지원";
      }
    }
    if (q.relation <= -55 && s.days % 3 === 0) {
      const defense =
        people
          .filter((p) => p.company && !wounded(p))
          .reduce((v, p) => v + combatFactor(p), 0) +
        Math.min(12, eco.walls.length * 0.65) +
        s.order / 35;
      let loss = Math.min(
        Math.floor(s.gold),
        Math.ceil(Math.max(0, q.power - defense) * 3),
      );
      s.gold -= loss;
      q.reserve += loss;
      q.news = loss
        ? "국경 습격 · " + loss + "금 약탈"
        : "성벽과 수비대가 습격을 격퇴했습니다.";
      if (!loss) q.power = Math.max(1, q.power - 1);
      notify(q.name + " · " + q.news);
      writeLog(q.name + " · " + q.news, []);
    }
  }
}
