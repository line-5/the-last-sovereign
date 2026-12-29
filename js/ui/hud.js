// 상단 정보 표시
function zones(c, cx, cy) {
  if (!plan) return;
  if (zoneTime < 0) {
    zoneTime = t;
    zone = [];
    let [w, h] = A.meta(plan).footprint.tiles;
    for (let l of tiles) {
      if (!access.has(l.id) && !neighbors(l).some((n) => access.has(n.id))) continue;
      let b = lot(plan, l, [w, h]);
      if (!problem(b, true)) zone.push(l);
    }
  }
  let taken = new Set([
      ...people.flatMap((p) => [p.loc, p.target, ...p.path]),
      ...eco.loads.map((q) => q.loc),
    ]),
    dim = !!shortage(plan),
    size = A.meta(plan).footprint.tiles;
  for (let l of zone) {
    if (Math.abs(l.X - cam.x) > cx / z + 18 || Math.abs(l.Y - cam.y) > cy / z + 12) continue;
    if (lot(plan, l, size).cells.some((k) => taken.has(k.id))) continue;
    let x = l.X,
      y = l.Y;
    poly(c, dim ? '#efab38ac' : '#37e9ac99', x - 15, y, x, y - 7, x + 15, y, x, y + 7);
    rect(c, x - 1, y - 1, 2, 2, dim ? '#fff4a0' : '#ddffed');
  }
}
function refreshHUD() {
  if (!eco) return;
  tracker();
  let cap = limits(),
    n = people.length;
  $('foodAmt').textContent = Math.floor(eco.stock[0]) + '/' + cap[0];
  for (let i = 1; i < 4; i++) $('amt' + i).textContent = Math.floor(eco.stock[i]);
  $('foodDay').textContent = finished
    ? '통치 종료'
    : eco.missing
      ? '배급 실패 ' + eco.missing + '/6'
      : (eco.stock[0] / Math.max(1, n * eco.ration)).toFixed(1) + '일분';
  $('supply').classList.toggle('alert', eco.stock[0] < n * 1.2 || finished);
  $('desk').textContent = finished
    ? '기록'
    : (atDesk() ? '집무 중' : eco.returning ? '귀성 중' : '부재 중') +
      ' · ' +
      eco.queue.length +
      '건';
  $('desk').classList.toggle('alert', eco.queue.length >= 5);
  $('travel').textContent = pendingTrip ? '이동 취소' : eco.away ? '왕궁 귀환' : '왕 외출';
  $('travel').disabled = finished;
  $('travel').classList.toggle('on', pendingTrip);
  $('travel').onclick = eco.away && !pendingTrip ? returnToCourt : toggleTrip;
  $('endGame').hidden = !finished;
  $('endGame').textContent =
    eco.missing >= 6 ? '배급 6회 연속 실패 · 왕국 해체' : '마지막 주민이 세상을 떠났습니다';
}
