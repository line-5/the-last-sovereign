function addDepot() {
  if (houses.some((b) => b.arch.includes("warehouse_00"))) return;
  updateAccess();
  for (const l of [...tiles].sort(
    (a, b) => distXY(a, gate) - distXY(b, gate),
  )) {
    if (distXY(l, gate) < 48) continue;
    const b = lot("building_warehouse_00", l, null, 0);
    if (
      problem(b, true) ||
      access.size - reach(new Set(b.cells.map((k) => k.id))).size >
        b.cells.length
    )
      continue;
    erect(b);
    updateAccess();
    for (const p of people)
      if (!access.has(p.loc)) {
        p.loc = gate.id;
        p.X = gate.X;
        p.Y = gate.Y;
        p.path = [];
      }
    return;
  }
}
