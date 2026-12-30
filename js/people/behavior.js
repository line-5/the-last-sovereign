function decide(p) {
  let at = tiles[p.loc],
    hour = (t / 60) % 24,
    res = dwellings()[p.res] || houses[0],
    homeLots = beside(res);
  let hungry = p.food < 40 && p.fed !== false,
    tired =
      p.energy < (p.trait === traits[4] ? 58 : 34) || hour >= 22 || hour < 6;
  let company =
      p.social < (p.trait === traits[1] ? 64 : p.trait === traits[2] ? 55 : 35),
    dest = [],
    act = "산책";
  p.goal = null;
  if (hungry) {
    act = "식사";
    dest = beside(houses.find((b) => /market|tavern|farm/.test(b.arch)) || res);
  } else if (tired) {
    headHome(p, true);
    return;
  } else if (age(p) < 3) {
    act = "휴식";
    dest = homeLots;
  } else if (p.company) {
    muster(p, hour);
    return;
  } else if (attend(p, hour)) return;
  else if (seekJob(p)) return;
  else if (p.duty >= 0 && (p.social >= 19 || p.social < 5) && chooseWork(p))
    return;
  else if (company || p.social < 19) {
    let pals = people.filter((q) => p !== q && q !== king && q.inside == null),
      kin = pals.filter(
        (q) =>
          q.id === p.partner ||
          q.parents.includes(p.id) ||
          p.parents.includes(q.id) ||
          p.parents.some((i) => q.parents.includes(i)),
      );
    let friend = chooseOne(
      kin.length && (p.trait === traits[2] || rand() < 0.45) ? kin : pals,
    );
    if (friend) {
      act = "대화";
      p.goal = friend.id;
      dest = neighbors(tiles[friend.loc]);
    }
  } else if (
    !(p.duty >= 0) &&
    age(p) >= 18 &&
    !office(p) &&
    age(p) < 75 &&
    rand() <
      (p.trait === traits[0] ? 0.87 : p.trait === traits[5] ? 0.32 : 0.61)
  ) {
    let matching = {
      farmer: "farm",
      merchant: "market",
      lumberjack: "lumber",
      miner: "mine",
      guard: "barracks",
      smith: "smithy",
      architect: "warehouse",
      scholar: "church",
    };
    let work = houses.find((b) => b.arch.includes(matching[p.job]));
    act = "산책";
    dest = work ? beside(work) : pickDestination(p);
  }
  if (p.duty === 4 && act === "산책") {
    p.action = "산책";
    p.wait = 1.5;
    p.path = [];
    return;
  }
  if (!dest.length) {
    act = "산책";
    dest = pickDestination(p);
  }
  let free = dest.filter((l) => !people.some((k) => k.stand === l.id));
  p.path = route(p, free.length ? free : dest);
  p.action = act;
  p.wait =
    act === "산책"
      ? 1 + rand() * 2
      : act === "작업" && p.trait === traits[0]
        ? 12
        : 6 + rand() * 3;
}
function lifeStep(p, dt) {
  if (p.target != null && p.duty > 0 && !validSource(tiles[p.target], p.duty)) {
    release(p);
    p.path = [];
  }
  if (manageActivity(p, dt)) return;
  p.food = clamp(p.food - dt * 0.85, 0, 100);
  p.energy = clamp(p.energy - dt * (p.path.length ? 0.8 : 0.53), 0, 100);
  p.social = clamp(
    p.social -
      dt * (p.trait === traits[3] ? 0.28 : p.trait === traits[1] ? 1 : 0.56),
    0,
    100,
  );
  if (p === king) {
    if (p.food < 30 && p.fed !== false) p.food = 95;
    if (p.energy < 30) p.energy = 95;
    if (p.social < 30) p.social = 90;
    return;
  }
  if (p.path.length) return;
  if (inYard(p) && p.food >= 24 && p.energy >= 22) {
    p.social = Math.min(100, p.social + dt);
    return;
  }
  if (inYard(p)) {
    p.wait = 0;
    delete p.yard;
  }
  if (p.target != null) {
    tend(p);
    if (p.wait <= dt) collect(p);
  }
  if (
    p.action === "수업" &&
    p.schoolDay !== day() &&
    age(p) < 18 &&
    (t / 60) % 24 >= 8 &&
    (t / 60) % 24 < 15
  ) {
    p.schoolDay = day();
    p.study = (p.study || 0) + 1;
    p.education = Math.min(4, Math.floor(p.study / 5));
  }
  if (p.action === "식사" && p.fed !== false)
    p.food = clamp(p.food + dt * 12, 0, 100);
  if (p.action === "휴식") p.energy = clamp(p.energy + dt * 10, 0, 100);
  if (p.action === "대화") {
    let q = archive[p.goal];
    if (q && q.died == null && Math.hypot(q.X - p.X, q.Y - p.Y) < 42) {
      p.social = Math.min(100, p.social + dt * 12);
      q.social = Math.min(100, q.social + dt * 6);
    } else p.wait = 0;
  }
  p.wait -= dt;
  if (p.wait <= 0) decide(p);
}
function appearance(p) {
  let role =
      p === king || p.wasKing
        ? "ruler"
        : age(p) < 18
          ? "child"
          : age(p) >= 65
            ? "elder"
            : p.job,
    config = C.preset(role, p.look);
  if (p.target != null)
    config.item =
      p.duty === 0 && !p.path.length && (p.ripe || phaseOf(p) > 0.65)
        ? "sickle"
        : ["hoe", "axe", "pickaxe", "pickaxe"][p.duty];
  if (p.skin != null) config.skin = p.skin;
  if (age(p) >= 65) config.hairColor = 9;
  if (p === king && ST().look) Object.assign(config, ST().look);
  if (p.company) return uniform(p);
  return config;
}
function person(p) {
  if (p.inside != null || (p === king && atDesk()) || inYard(p)) return;
  let child = age(p) < 18,
    role =
      p === king ? "ruler" : child ? "child" : age(p) >= 65 ? "elder" : p.job;
  let config = appearance(p);
  let spy =
      p === king &&
      (scoped || Math.abs(cam.x - p.X) + Math.abs(cam.y - p.Y) > 10),
    dir = spy ? C.dirOf(cam.x - p.X, cam.y - p.Y) : p.dir;
  let anim =
    p.path.length || p.crossing
      ? "walk"
      : spy
        ? "spy"
        : p !== king && ["작업", "시공"].includes(p.action)
          ? "work"
          : "idle";
  if (p.haul === 1 && p.target != null && !p.path.length) {
    anim = "carry";
    config = { ...config, item: "none" };
  }
  let size = p === king ? 0.335 : age(p) < 3 ? 0.2 : child ? 0.265 : 0.305;
  if (p === selected || p === king) {
    ctx.strokeStyle = p === king ? "#ffe478" : "#fff";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(p.X, p.Y, 5, 2, 0, 0, 7);
    ctx.stroke();
  }
  let cart = p.cargo != null || p.pick != null;
  if (cart) {
    dir = cartPose(p).d;
    config.item = "none";
    cargoArt(p, true);
  }
  C.draw(ctx, config, p.X, p.Y, {
    scale: size,
    dir,
    anim,
    frame: Math.floor((wind + p.id * 153) / C.ANIMS[anim][2]),
  });
  if (cart) cargoArt(p, false);
  if (p.haul === 1 && p.target != null && !p.path.length)
    stack(
      ctx,
      p.X,
      p.Y - 3,
      { i: p.duty, n: 1, ore: tiles[p.target].ore },
      true,
    );
  sparks(p);
}
function statusOf(p) {
  if (p.died != null) return "자연사";
  if (p === king)
    return atDesk()
      ? "왕궁 집무"
      : eco.returning
        ? "왕궁 복귀 중"
        : p.path.length
          ? "이동 중"
          : "외출 중";
  if (p.inside != null) return "집 안 · " + p.action;
  if (p.returning) return "귀가 중";
  if (p.company) return militaryStatus(p);
  if (p.pick != null || p.cargo != null) {
    let q = shipment(p);
    return q
      ? (q.loaded ? "운반 중" : "수거 중") + " · " + manifest(q)
      : "배차 대기";
  }
  if (p.duty === 4 && p.action === "산책") return "배차 대기";
  if (p.build != null) return p.path.length ? "현장 이동" : "시공 중";
  if (p.duty >= 0 && p.target != null) return stage(p);
  if (p.duty >= 0 && p.duty < 4 && p.action === "산책") {
    if (eco.stock[p.duty] + inbound(p.duty) >= limits()[p.duty])
      return "비축 한도 도달 · 산책";
    if (
      !p.duty &&
      people.filter((q) => q.duty === 0 && q.target != null).length >=
        farmland().length * 2
    )
      return "빈 고랑 대기";
  }
  return p.path.length
    ? ({
        휴식: "귀가 중",
        식사: "식사하러 이동",
        작업: "일터로 이동",
        대화: "만나러 이동",
        산책: "산책 중",
      }[p.action] ?? p.action + " 이동 중")
    : p.action;
}
function thought(p) {
  if (p.inside != null) return "오늘은 집에서 쉬고 있어요.";
  if (p.died != null) return "가족의 기록에 남아 있습니다.";
  if (p.grief > day()) return "먼저 떠난 가족이 그리워요.";
  if (p.fed === false) return "배급이 끊겼어요. 비축고에 곡물이 필요해요.";
  if (p.food < 40) return "조금만 쉬면서 밥을 먹고 싶어요.";
  if (p.energy < 38) return "눈이 자꾸 감기네요.";
  if (p.due) return "아이가 태어날 날을 기다리고 있어요.";
  if (p.goal != null && p.action === "대화")
    return archive[p.goal].name + "에게 안부를 물어봐야지.";
  if (p.social < 35) return "누군가와 이야기를 나누고 싶어요.";
  return [
    "오늘 할 일을 미루고 싶지 않아요.",
    "광장에 누가 나왔을까요?",
    "가족과 함께하는 저녁이 좋아요.",
    "혼자 있는 시간도 좋아요.",
    "잠시 그늘에서 쉴까요?",
    "저 길 끝에는 뭐가 있을까요?",
  ][traits.indexOf(p.trait)];
}
