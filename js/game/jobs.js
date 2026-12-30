function findBuild(p) {
  let b =
    projects.find(
      (k) => k.delivered >= k.total && !people.some((v) => v.build === k.id),
    ) || projects.find((k) => k.delivered >= k.total);
  if (!b || !go(p, beside(b))) return false;
  p.build = b.id;
  p.action = "시공";
  return true;
}
function manageActivity(p, dt) {
  if (
    p.duty === 4 &&
    p.action === "산책" &&
    !p.path.length &&
    age(p) >= 18 &&
    age(p) < 75 &&
    p.inside == null &&
    p.food >= 40 &&
    p.energy >= 35 &&
    p.social >= 19 &&
    (t / 60) % 24 >= 6 &&
    (t / 60) % 24 < 20.5 &&
    eco.loads.some((q) => q.owner == null) &&
    p.haulCheck !== Math.floor(t / 4)
  ) {
    p.haulCheck = Math.floor(t / 4);
    if (findHaul(p)) {
      p.X = tiles[p.loc].X;
      p.Y = tiles[p.loc].Y;
      return true;
    }
  }
  if (p === king) return false;
  let hour = (t / 60) % 24;
  if (p.inside != null) {
    p.energy = Math.min(100, p.energy + dt * 3);
    p.social = Math.min(100, p.social + dt * 0.65);
    if (hour >= 6 && hour < 20.5) {
      if (p.resting && p.energy < 92) return true;
      outside(p);
      return false;
    }
    p.action = "취침";
    p.resting = false;
    return true;
  }
  if ((hour >= 20.5 || hour < 6) && !p.returning && p.cargo == null)
    headHome(p);
  if (p.returning) {
    if (!p.path.length) enterHome(p);
    return true;
  }
  if (p.path.length) return false;
  if (p.pick != null || p.cargo != null) {
    transit(p);
    return true;
  }
  if (p.build != null) {
    let b = projects.find((k) => k.id === p.build);
    if (b) {
      b.progress = Math.min(1, b.progress + dt / (10 + b.total * 0.52));
      if (b.progress >= 1) finishSite(b);
    } else resetTask(p);
    return true;
  }
  return false;
}
function seekJob(p) {
  if (p.company || office(p) || age(p) < 18 || age(p) >= 75) return false;
  if (p.duty === 4 && findHaul(p)) return true;
  if (p.duty === 5 && (findBuild(p) || findHaul(p))) return true;
  if (p.duty < 0 || p.duty == null) {
    if (!staff(5).length && findBuild(p)) return true;
    if (!staff(4).length && findHaul(p)) return true;
  }
  return false;
}
function pickDestination(p) {
  let options = houses.filter((h) => beside(h).some((l) => access.has(l.id)));
  if (rand() < 0.52) return beside(chooseOne(options));
  let here = tiles[p.loc],
    pool = [];
  for (let i = 0; i < 16; i++) {
    let k = tiles[chooseOne(walkingArea)];
    if (k) pool.push(k);
  }
  pool.sort(
    (a, b) =>
      Math.hypot(a.X - here.X, a.Y - here.Y) -
      Math.hypot(b.X - here.X, b.Y - here.Y),
  );
  return [
    pool[p.trait === traits[5] ? Math.min(5, pool.length - 1) : 0] || gate,
  ];
}
function quickHaul() {
  for (let p of people)
    if (p.pick != null || p.cargo != null || p.build != null) release(p);
  if (
    staff(4).length + staff(5).length ||
    workers().some((p) => !(p.duty >= 0))
  ) {
    for (let q of eco.loads) {
      if (q.i >= 0) {
        let route = destination(q);
        if (route?.n === q.n) {
          put(q.i, q.n, tiles[route.to].structure);
          eco.ledger[q.i] += q.n;
        } else give(q.i, q.n);
      } else {
        let b = projects.find((b) => b.id === q.site);
        if (b) b.delivered += q.n;
      }
      eco.trips++;
    }
    eco.loads = [];
  }
  let available =
    staff(5).length || workers().filter((p) => !(p.duty >= 0)).length;
  for (let b of [...projects])
    if (b.delivered >= b.total && available > 0) {
      finishSite(b);
      available--;
    }
}
