function collect(p) {
  let i = p.duty,
    l = tiles[p.target],
    ore = l?.ore || null;
  if (!i && l) eco.tilled[l.id + "-" + p.lane] = true;
  p.X = tiles[p.loc].X;
  p.Y = tiles[p.loc].Y;
  p.haul = 0;
  p.target = p.stand = p.lane = null;
  p.crossing = false;
  if (!l || !(i >= 0 && i < 4)) return;
  let n = Math.min(
    allotment(p, i),
    Math.max(0, limits()[i] - eco.stock[i] - inbound(i)),
    Math.round([3, 5, 4, 3][i] * multiplier(i)),
  );
  if (!i) {
    if (!l.structure?.arch.includes("_farm")) return;
  } else n = extract(l, i, n, true);
  if (n <= 0) return;
  p.effort += n / outputLimit(i);
  let q = eco.loads.find(
    (v) =>
      v.kind === "goods" &&
      v.i === i &&
      v.ore === ore &&
      v.loc === p.loc &&
      v.owner == null &&
      v.n + n <= 18,
  );
  if (q) q.n += n;
  else
    eco.loads.push({
      key: ++haulId,
      kind: "goods",
      since: t,
      loc: p.loc,
      i,
      n,
      ore,
      owner: null,
      loaded: false,
    });
}
function reserveLot(b) {
  eco.orders[1] = eco.orders[1].filter(
    (id) => !b.cells.some((k) => k.id === id),
  );
  for (let k of b.cells) {
    k.site = b.id;
    k.walk = false;
    k.art = null;
    delete eco.changes[k.id];
  }
  objects = objects.filter((k) => k.site == null);
  projects.push(b);
  updateAccess();
  for (let q of eco.loads)
    if (
      !q.loaded &&
      q.owner != null &&
      q.preview?.some((i) => !tiles[i].walk)
    ) {
      let site = projects.find((k) => k.id === q.site),
        d = trip(q.loc, site ? beside(site) : doors(tiles[q.to].structure));
      if (d) {
        q.preview = d.path;
        q.end = d.end;
      }
    }
}
function queueSite(b) {
  b.total = bill(b.arch).reduce((a, v) => a + v, 0);
  b.delivered = 0;
  b.progress = 0;
  reserveLot(b);
  dispatchMaterials(b);
}
function finishSite(b) {
  if (!projects.includes(b)) return;
  projects.splice(projects.indexOf(b), 1);
  for (let l of b.cells) delete l.site;
  erect(b);
  if (b.arch.includes("_farm"))
    for (let n of [0, 1]) eco.tilled[b.id + "-" + n] = true;
  updateAccess();
  if (dwellings().includes(b)) settle();
  let msg = A.meta(b.arch).name + " 준공";
  writeLog(msg, []);
  notify(msg);
  for (let p of people) if (p.build === b.id) resetTask(p);
}
