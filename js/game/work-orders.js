// 우선 작업 구역 지정
let brush = null,
  boxDrag = null;
function kindOf(l) {
  if (l?.structure) return l.structure.arch.includes('_farm') ? 0 : -1;
  if (!l || l.site != null) return -1;
  return l.obj === 'tree' ? 1 : l.ore ? 3 : l.obj === 'rock' ? 2 : -1;
}
function markWork(l) {
  let i = kindOf(l);
  if (i < 0) return;
  let id = l.structure?.id ?? l.id,
    q = eco.orders[i],
    at = q.indexOf(id);
  if (at < 0) q.push(id);
  else q.splice(at, 1);
  notify(tasks[i] + (at < 0 ? ' 우선 지정' : ' 지정 해제') + ' · ' + q.length + '곳');
  panel();
}
function closeBrush() {
  brush = boxDrag = null;
  $('brush').hidden = true;
  $('workbtn').classList.remove('on');
  v.style.cursor = '';
}
function setBrush(i) {
  if (i == null) return closeBrush();
  if (survey) scan();
  if (scoped) lens();
  following = null;
  pendingTrip = false;
  cancelBuild();
  brush = i;
  $('brush').hidden = false;
  $('workbtn').classList.add('on');
  v.style.cursor = 'crosshair';
  for (let e of $('brush').querySelectorAll('[data-i]'))
    e.classList.toggle('on', Number(e.dataset.i) === i);
  updateBrush();
}
function updateBrush() {
  if (brush == null) return;
  $('bHint').textContent =
    (brush === 4 ? '지정 해제' : tasks[brush] + ' ' + eco.orders[brush].length + '곳') +
    ' · 지도를 누르거나 드래그';
}
function watchField() {
  let fields = farmland();
  if (!fields.length) return notify('먼저 농장을 건설하세요');
  let b = fields[(fields.indexOf(selected.structure) + 1) % fields.length];
  following = null;
  select(tiles[b.id], false);
  cam.x = b.X;
  cam.y = b.Y;
  z = Math.min(W / 74, 6);
  closeBrush();
}
function boxPick(e) {
  let { x, y } = boxDrag,
    X = e.clientX,
    Y = e.clientY,
    small = Math.hypot(X - x, Y - y) < 9;
  boxDrag = null;
  let pool = [...farmland(), ...terrainStock],
    matches = [];
  for (let k of pool) {
    let i = kindOf(tiles[k.id]);
    if (i < 0 || (brush !== 4 && i !== brush) || (brush === 4 && !eco.orders[i].includes(k.id)))
      continue;
    let a = W / 2 + (k.X - cam.x) * z,
      b = H / 2 + (k.Y - cam.y) * z;
    if (small) {
      let d = Math.hypot((X - a) / z, (Y - b) / z + (i === 1 ? 7 : 3));
      if (d < (i === 0 ? 24 : 15)) matches.push({ d, k, i });
    } else if ((a - x) * (a - X) <= 0 && (b - y) * (b - Y) <= 0) matches.push({ k, i });
  }
  if (small) matches = matches.sort((a, b) => a.d - b.d).slice(0, 1);
  let n = 0;
  for (let { k, i } of matches) {
    let q = eco.orders[i],
      at = q.indexOf(k.id);
    if (brush === 4) {
      if (at >= 0) {
        q.splice(at, 1);
        n++;
      }
    } else if (at < 0) {
      q.push(k.id);
      n++;
    }
  }
  updateBrush();
  panel();
  notify(
    !matches.length
      ? '닿을 수 있는 작업지가 없어요'
      : brush === 4
        ? n + '곳 해제'
        : tasks[brush] + ' ' + n + '곳 추가 · 다음 작업부터 우선 배정',
  );
}
function drawBox(c) {
  if (brush == null) return;
  let color = brush === 4 ? '#ff9675' : '#fff1ae';
  c.save();
  c.strokeStyle = color;
  c.lineWidth = 1.5;
  if (brush !== 4)
    for (let l of brush ? terrainStock : farmland()) {
      if (kindOf(tiles[l.id]) !== brush) continue;
      let x = W / 2 + (l.X - cam.x) * z,
        y = H / 2 + (l.Y - cam.y) * z;
      if (x < 0 || x > W || y < 0 || y > H) continue;
      c.beginPath();
      c.ellipse(x, y, 9 * z, 4 * z, 0, 0, 7);
      c.stroke();
    }
  if (boxDrag) {
    let { x, y, X, Y } = boxDrag;
    c.fillStyle = color + '35';
    c.fillRect(x, y, X - x, Y - y);
    c.strokeRect(x, y, X - x, Y - y);
  }
  c.restore();
}
function collect(p) {
  let i = p.duty,
    l = tiles[p.target],
    ore = l?.ore || null;
  if (!i && l) eco.tilled[l.id + '-' + p.lane] = true;
  p.X = tiles[p.loc].X;
  p.Y = tiles[p.loc].Y;
  p.target = p.stand = p.lane = null;
  p.crossing = false;
  if (!l || !(i >= 0 && i < 4)) return;
  let n = Math.min(
    allotment(p, i),
    Math.max(0, limits()[i] - eco.stock[i] - inbound(i)),
    Math.round([3, 5, 4, 3][i] * multiplier(i)),
  );
  if (!i) {
    if (!l.structure?.arch.includes('_farm')) return;
  } else n = extract(l, i, n, true);
  if (n <= 0) return;
  p.effort += n / outputLimit(i);
  let q = eco.loads.find(
    (v) =>
      v.kind === 'goods' &&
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
      kind: 'goods',
      since: t,
      loc: p.loc,
      i,
      n,
      ore,
      owner: null,
      loaded: false,
    });
}
