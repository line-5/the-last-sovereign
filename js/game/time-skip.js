// 시간 넘기기
function skipTime(target) {
  let skipped = 0;
  while (!finished && t < target) {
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
      if (eco.missing || eco.queue.length > 15) break;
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
