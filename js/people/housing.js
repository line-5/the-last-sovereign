function familyUnits() {
  let roots = new Map(people.map((p) => [p, p]));
  function root(p) {
    while (p !== roots.get(p)) p = roots.get(p);
    return p;
  }
  function link(a, b) {
    if (roots.has(b)) roots.set(root(a), root(b));
  }
  for (let p of people) {
    if (p.partner != null) link(p, archive[p.partner]);
    if (age(p) < 18) {
      let parent = p.parents.map((i) => archive[i]).find((q) => roots.has(q));
      if (parent) link(p, parent);
      else if (p.parents.length) {
        let sib = people
          .filter(
            (q) => q !== p && q.parents.some((i) => p.parents.includes(i)),
          )
          .sort((a, b) => age(b) - age(a))[0];
        if (sib) link(p, sib);
      }
    }
  }
  let groups = new Map();
  for (let p of people) {
    let k = root(p);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(p);
  }
  return [...groups.values()];
}
function residentsOf(b) {
  return people.filter((p) => lotOf(p) === b);
}
function houseStatus(b) {
  let a = residentsOf(b),
    inside = a.filter((p) => (p === king ? atDesk() : p.inside === b.id));
  return (
    "거주 " +
    a.length +
    "/5 · 재실 " +
    inside.length +
    "명" +
    (a.length
      ? "\n" +
        a.map((p) => p.name + (inside.includes(p) ? " ✓" : "")).join(" · ")
      : " · 빈집")
  );
}
function relocate(p, i) {
  if (p.res === i) return;
  p.res = i;
  if (p === king) return;
  if (p.inside != null || p.returning) {
    let rest = p.resting;
    if (p.inside != null) outside(p);
    p.returning = false;
    headHome(p, rest);
  }
}
function settle() {
  if (finished || !people.length) return;
  let homes = dwellings(),
    palace = homes.indexOf(castle),
    groups = homes.map(() => []),
    units = familyUnits(),
    assigned = new Map();
  let rank = (p) =>
    p === king ? 0 : p.partner != null ? 1 : age(p) < 18 ? 2 : 3;
  units.sort(
    (a, b) =>
      Number(b.includes(king)) - Number(a.includes(king)) ||
      b.length - a.length,
  );
  for (let unit of units) {
    let left = unit
        .slice()
        .sort((a, b) => rank(a) - rank(b) || age(a) - age(b)),
      anchor = null;
    while (left.length) {
      let best = -Infinity,
        idx = -1;
      for (let i = 0; i < homes.length; i++) {
        let placed = groups[i],
          room = 5 - placed.length;
        if (!room) continue;
        if (left.includes(king) && i !== palace) continue;
        let same = left.filter((p) => p.res === i).length,
          kin = placed.some((q) =>
            unit.some(
              (p) =>
                q.parents.includes(p.id) ||
                p.parents.includes(q.id) ||
                p.parents.some((id) => q.parents.includes(id)),
            ),
          );
        let score =
          Math.min(room, left.length) * 1e6 +
          (i === palace && !unit.includes(king) ? -50000 : 0) +
          (placed.length ? (kin ? (unit.length > 1 ? -750 : 600) : -1800) : 0) +
          same * 90;
        if (left.some((p) => p.preferredHome === i)) score += 5000;
        if (
          placed.length &&
          unit.length > 1 &&
          homes.some((b, j) => !groups[j].length && b !== castle)
        )
          score -= 650;
        if (!anchor && left.length > 1)
          for (let p of left)
            for (let parent of p.parents)
              for (let sibling of people)
                if (
                  sibling.parents.includes(parent) &&
                  assigned.has(sibling.id)
                )
                  score -=
                    distXY(homes[i], homes[assigned.get(sibling.id)]) * 0.75;
        if (anchor) score -= distXY(homes[i], anchor) * 20;
        for (let p of left)
          for (let id of p.parents)
            if (assigned.has(id))
              score -= distXY(homes[i], homes[assigned.get(id)]) * 0.15;
        if (score > best) {
          best = score;
          idx = i;
        }
      }
      if (idx < 0) break;
      anchor ??= homes[idx];
      for (let p of left.splice(0, 5 - groups[idx].length)) {
        groups[idx].push(p);
        assigned.set(p.id, idx);
        relocate(p, idx);
      }
    }
  }
}
