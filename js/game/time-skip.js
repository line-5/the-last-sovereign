function skipShift() {
  quickHaul();
  if (
    !staff(4).length &&
    !staff(5).length &&
    !workers().some((p) => !(p.duty >= 0))
  )
    return;
  for (let i = 0; i < 4; i++) {
    let team = staff(i);
    if (!i) team = team.slice(0, farmland().length * 2);
    if (eco.stock[i] >= limits()[i]) continue;
    let pool = i
        ? sources(i).sort(
            (a, b) =>
              +eco.orders[i].includes(b.id) - eco.orders[i].includes(a.id),
          )
        : [],
      limit = outputLimit(i);
    for (let p of team) {
      let amount = Math.min(allotment(p, i), Math.ceil(limit / 2)),
        was = eco.stock[i];
      if (!i) give(0, amount);
      else
        for (let l of pool) {
          if (amount <= 0 || eco.stock[i] >= limits()[i]) break;
          amount -= extract(l, i, amount);
        }
      p.effort += (eco.stock[i] - was) / limit;
    }
  }
}
function skipTime(target) {
  let skipped = 0;
  while (!finished && !eco.petition && t < target) {
    let next = Math.min(target, (Math.floor(t / 720) + 1) * 720),
      delta = next - t;
    if (eco.returning) {
      enthrone();
    } else if (eco.away && king.path.length) {
      let dest = tiles[king.path.at(-1)];
      king.loc = dest.id;
      king.X = dest.X;
      king.Y = dest.Y;
      king.path = [];
    }
    // Vacant offices and supply shortages stop the jump for a player decision.
    for (let n = delta; n > 0; n -= 60) bureaucracy(Math.min(n, 60));
    if (next % 720 === 0) skipShift();
    if (next % 1440 === 720) drillSkip();
    if (next % 1440 === 720 && houses.some(school)) {
      for (const p of people)
        if (age(p) >= 6 && age(p) < 18 && p.schoolDay !== day()) {
          p.schoolDay = day();
          p.study = (p.study || 0) + 1;
          p.education = Math.min(4, Math.floor(p.study / 5));
        }
    }
    t = next;
    if (t % 720 === 0) {
      eat();
      skipped++;
      if (t % 1440 === 0) closeDay();
      if (!finished && t % 43200 === 0) {
        monthly();
        settle();
        successionJobs();
      }
      if (eco.petition || ST().dispute || eco.missing || eco.queue.length > 15)
        break;
    }
  }
  if (skipped)
    for (let p of people)
      if (p !== king) {
        release(p);
        p.inside = null;
        p.path = [];
        p.X = tiles[p.loc].X;
        p.Y = tiles[p.loc].Y;
        p.food = eco.missing ? 12 : 65;
        p.energy = 70;
        p.social = 62;
        p.target = null;
      }
}
