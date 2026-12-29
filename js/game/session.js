// 화면 크기, 새 게임, 선택, 카메라
function resize() {
  v.width = W = innerWidth;
  v.height = H = innerHeight;
  ctx.imageSmoothingEnabled = false;
}
onresize = resize;
resize();
function pace(n) {
  if (finished) n = 0;
  if (n) prev = n;
  speed = n;
  [...$('times').children].forEach((e) => e.classList.toggle('on', +e.value === n));
}
for (let n of [0, 1, 2, 5, 10, 50]) {
  let b = document.createElement('button');
  b.textContent = n ? n + '×' : 'Ⅱ';
  b.value = n;
  b.onclick = () => pace(n);
  $('times').append(b);
}
function start(s) {
  seed = s;
  seedInput.value = s;
  world();
  bakeRoads(a);
  water = tiles.filter((l) => l.h < 3 && l.id % 7 === 0);
  cancelBuild();
  houses = [];
  tiles
    .filter((l) => l.obj === 'house')
    .forEach((l, i) => {
      let id = 'building_' + ['wood_04', 'thatch_01', 'stone_02', 'wood_01', 'thatch_02'][i];
      let b = lot(id, l);
      if (b.cells.some((k) => k.obj === 'road')) {
        let [w, h] = A.meta(id).footprint.tiles;
        b = lot(id, get(l.x === 63 ? 64 - w : l.x, l.y === 63 ? 64 - h : l.y));
      }
      erect(b);
    });
  t = 540;
  finished = false;
  pace(1);
  scoped = false;
  people = [
    '라인 5세',
    '엘리나',
    '로웬',
    '테오',
    '마렌',
    '유나',
    '레온',
    '이안',
    '아델',
    '벨',
    '루카',
    '노아',
    '리사',
    '밀로',
  ].map((name, i) => {
    let l = i
      ? tiles.filter((l) => l.walk && l.id !== 8256 && Math.hypot(l.x - 64, l.y - 64) < 6)[i * 3]
      : get(64, 64);
    return { name, id: i, loc: l.id, X: l.X, Y: l.Y, path: [], wait: rand() * 4, face: 1 };
  });
  king = people[0];
  founders();
  initRealm();
  for (let p of people)
    if (p !== king && !access.has(p.loc)) {
      let k =
        tiles.find(
          (k) =>
            access.has(k.id) &&
            Math.hypot(k.x - 64, k.y - 64) < 6 &&
            !people.some((q) => q.loc === k.id),
        ) || gate;
      p.X = k.X;
      p.Y = k.Y;
      p.loc = k.id;
    }
  refreshHUD();
  cam = { x: king.X, y: king.Y };
  home();
  notify(
    W < 690
      ? '드래그로 관찰 · 두 손가락으로 확대 · ? 도움말'
      : 'WASD 시점 이동　·　우클릭 통치자 이동　·　Q 망원경　·　F 복귀',
  );
}
function move(id) {
  if (finished) return notify('새 세계를 생성하세요');
  let end = tiles[id],
    q = [king.loc],
    from = new Int32Array(16384).fill(-1);
  from[king.loc] = king.loc;
  if (end.walk)
    for (let i = 0; i < q.length && from[id] < 0; i++) {
      let l = tiles[q[i]];
      for (let k of neighbors(l))
        if (k.walk && from[k.id] < 0) {
          q.push(k.id);
          from[k.id] = l.id;
        }
    }
  if (from[id] < 0) return notify('이곳까지 걸어갈 수 없습니다.');
  let path = [];
  for (let k = id; k !== king.loc; k = from[k]) path.push(k);
  king.path = path.reverse();
  if (!path.length) {
    let l = tiles[id];
    king.X = l.X;
    king.Y = l.Y;
  }
  select(king, false);
  notify('통치자 이동 · ' + path.length + '칸');
}
function neighbors(l) {
  return [get(l.x + 1, l.y), get(l.x - 1, l.y), get(l.x, l.y - 1), get(l.x, l.y + 1)].filter(
    Boolean,
  );
}
function step(dt) {
  if (finished) return;
  let half = Math.floor(t / 720);
  t += dt * 3;
  bureaucracy(dt * 3);
  if (half !== Math.floor(t / 720)) {
    eat();
    if (finished) return;
    if ((half + 1) % 2 === 0) closeDay();
    if ((half + 1) % 60 === 0) {
      monthly();
      settle();
      successionJobs();
    }
  }
  for (let p of people) {
    lifeStep(p, dt);
    if (p.path.length) {
      let k = tiles[p.path[0]],
        dx = k.X - p.X,
        dy = k.Y - p.Y,
        dist = Math.hypot(dx, dy),
        u =
          dt *
          (isRoad(k) ? 1.8 : 1) *
          (p.duty >= 4 ? 1.32 : 1) *
          (p.returning
            ? 17
            : p === king
              ? 27
              : age(p) < 5 || age(p) > 65
                ? 8
                : p.trait === traits[0]
                  ? 16
                  : p.trait === traits[4]
                    ? 10
                    : 13);
      if (dist) {
        p.dir = C.dirOf(dx, dy);
        roll(p, dx, dy, Math.min(dist, u));
      }
      if (dist <= u) {
        p.loc = k.id;
        p.X = k.X;
        p.Y = k.Y;
        p.path.shift();
        if (p === king && !p.path.length) {
          if (eco.returning) {
            enthrone();
            notify('왕궁 복귀 · 집무 재개');
          } else notify('통치자가 도착했습니다');
        }
      } else {
        p.X += (dx * u) / dist;
        p.Y += (dy * u) / dist;
      }
    }
  }
}
function select(p, follow) {
  selected = p;
  following = follow ? p : null;
  panel();
}
function panel() {
  let p = selected,
    l = p.name ? tiles[p.loc] : p;
  $('detail').hidden = !p.name;
  $('prioritize').hidden =
    p.name != null ||
    !(
      l.structure?.arch.includes('_farm') ||
      (!l.structure && (l.obj === 'tree' || l.obj === 'rock') && l.site == null)
    );
  $('prioritize').textContent = eco.orders.some((a) => a.includes(l.structure?.id ?? l.id))
    ? '우선 지정 해제'
    : '우선 작업지 지정';
  if (l.site != null && !p.name) {
    let b = projects.find((v) => v.id === l.site);
    $('kind').textContent = '공사 현장';
    $('who').textContent = A.meta(b.arch).name;
    $('desc').textContent = siteStatus(b);
    $('stats').textContent = degree(b) + ' · ' + b.cells.length + '칸';
    return;
  }

  if (p.name) {
    $('kind').textContent =
      (p.duty >= 0 ? tasks[p.duty] + ' · ' : '') + label(p) + ' · ' + age(p) + '세 · ' + p.trait;
    $('who').textContent = p.name;
    $('desc').textContent =
      p === king
        ? king.path.length
          ? '목적지까지 ' + king.path.length + '칸'
          : '왕국 인구 ' + people.length + '명 · ' + statusOf(p)
        : statusOf(p) + (shipment(p) ? '\n' + itinerary(shipment(p)) : ' · ' + thought(p));
    $('stats').textContent =
      p === king
        ? 'X ' + l.x + '　Y ' + l.y + '　·　' + (p.died != null ? '기록' : '왕실')
        : '포만 ' +
          Math.round(p.food) +
          '　활력 ' +
          Math.round(p.energy) +
          '　유대 ' +
          Math.round(p.social);
    return;
  }
  $('kind').textContent = '지형 조사  ·  #' + l.id;
  $('who').textContent =
    p.name ||
    (l.structure && A.meta(l.structure.arch).name) ||
    l.ore ||
    (l.river ? '강' : l.art?.name) ||
    { tree: '침엽수림', rock: '바위 지대', house: '민가', road: '마을길' }[l.obj] ||
    (l.h < 3 ? '바다' : l.h === 3 ? '모래 해안' : l.h > 8 ? '산맥' : '초원');
  $('desc').innerHTML =
    l.structure === castle
      ? '<button onclick="council(\'desk\')">집무실 열기</button>'
      : l.structure
        ? benefits(l.structure.arch) + ' · ' + l.structure.cells.length + '칸'
        : l.walk
          ? '<button onclick="dispatch(selected.id)">통치자 이동</button>'
          : l.ore
            ? '매장량 ' + l.stock + ' 단위'
            : l.obj === 'tree'
              ? '목재 ' + (l.stock ?? 12)
              : l.obj === 'rock'
                ? '석재 ' + (l.stock ?? 48)
                : '도보 이동 불가';
  if (!l.structure && (l.obj === 'tree' || l.obj === 'rock')) {
    let v = l.stock ?? fullStock(l);
    $('desc').textContent =
      (l.ore ? '매장량' : l.obj === 'tree' ? '목재' : '석재') +
      ' ' +
      v +
      ' / ' +
      fullStock(l) +
      ' · ' +
      Math.ceil(resourceLeft(l) * 100) +
      '%';
    let bar = document.createElement('progress');
    bar.max = fullStock(l);
    bar.value = v;
    bar.style = 'display:block;width:100%;height:7px;margin:6px 0;accent-color:#e0ba6c';
    $('desc').append(bar);
  }
  if (l.structure && stores().includes(l.structure))
    $('desc').append(
      document.createTextNode('\n' + depotName(l.structure) + ' · ' + inventory(l.structure)),
    );
  if (l.structure && dwellings().includes(l.structure)) {
    if (l.structure === castle)
      $('desc').append(document.createTextNode('\n' + houseStatus(l.structure)));
    else $('desc').textContent = houseStatus(l.structure);
  }
  let team = people.filter((k) => k.target != null && k.target === (l.structure?.id ?? l.id));
  if (team.length)
    $('desc').append(
      document.createTextNode('\n' + team.map((k) => k.name + ' · ' + stage(k)).join('\n')),
    );
  let piles = eco.loads.filter((q) => !q.loaded && q.kind === 'goods' && q.loc === l.id);
  if (piles.length)
    $('desc').append(
      document.createTextNode(
        '\n수거 대기 · ' + piles.map((q) => (q.ore || goods[q.i]) + ' ' + q.n).join(' · '),
      ),
    );
  if (l.paved) $('who').textContent = '포장도로';
  $('stats').textContent =
    'X ' + l.x + '　Y ' + l.y + '　·　' + ('고도 ' + Math.max(0, l.h - 3) * 10 + ' m');
}
function home() {
  scoped = false;
  $('scope').classList.remove('on');
  z = W < 690 ? 1.65 : 2.45;
  select(king, false);
  cam.x = king.X;
  cam.y = king.Y;
}
function lens() {
  scoped = !scoped;
  $('scope').classList.toggle('on', scoped);
  if (scoped) {
    oldZ = z;
    zoom(z * 1.85);
  } else zoom(oldZ);
}
function zoom(n, x = W / 2, y = H / 2) {
  let k = clamp(n, 0.32, 6);
  if (!following) {
    cam.x += (x - W / 2) * (1 / z - 1 / k);
    cam.y += (y - H / 2) * (1 / z - 1 / k);
  }
  z = k;
}
