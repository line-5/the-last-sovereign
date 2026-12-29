// 착공과 완공
function reserveLot(b) {
  eco.orders[1] = eco.orders[1].filter((id) => !b.cells.some((k) => k.id === id));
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
    if (!q.loaded && q.owner != null && q.preview?.some((i) => !tiles[i].walk)) {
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
  if (b.arch.includes('_farm')) for (let n of [0, 1]) eco.tilled[b.id + '-' + n] = true;
  updateAccess();
  if (dwellings().includes(b)) settle();
  let msg = A.meta(b.arch).name + ' 준공';
  writeLog(msg, []);
  notify(msg);
  for (let p of people) if (p.build === b.id) resetTask(p);
}
