// 청원 처리와 행정
const requests = [
  ['주민', '우물 보수 청원', '마을 우물의 석축을 고쳐 달라는 요청입니다.', 2, 3],
  ['외교', '북부 공국과의 교섭', '북부 사절단이 회담을 위한 식량 지원을 요청합니다.', 0, 4],
  ['주민', '농가 지붕 수리', '비가 새는 농가에 목재를 지원해 주세요.', 1, 4],
  ['외교', '항구 통행 협정', '이웃 영지가 공동 항로 표지판 제작을 제안했습니다.', 1, 3],
  ['주민', '겨울 구호 청원', '홀로 사는 노인들에게 식량을 전달해 주세요.', 0, 3],
  ['외교', '국경 장터 회의', '양국 상단이 저울 제작용 광물을 요청했습니다.', 3, 2],
];
function submitCase() {
  let id = eco.caseNo++,
    q = people[(id * 3 + 2) % people.length];
  eco.queue.push({
    id,
    type: id % requests.length,
    who: id % 2 ? '북부 공국' : q?.name || '마을 대표',
    since: Math.floor(t),
  });
}
function resolveCase(i, aid = false, manual = false) {
  if (!atDesk() || !eco.queue[i]) return;
  let r = eco.queue[i],
    a = requests[r.type],
    j = a[3],
    cost = a[4];
  if (aid && eco.stock[j] < cost) return;
  if (aid) withdraw(j, cost);
  let field = a[0] === '주민' ? 'trust' : 'ties';
  eco[field] = clamp(eco[field] + (aid ? 6 : eco[field] < 75 ? 1 : 0), 0, 100);
  eco.queue.splice(i, 1);
  eco.handled++;
  eco.log.unshift((aid ? '지원 승인' : manual ? '일반 결재' : '자동 처리') + ' · ' + a[1]);
  eco.log.length = Math.min(eco.log.length, 5);
  if (manual) council('desk');
}
function bureaucracy(minutes) {
  eco.minutes += minutes;
  while (eco.minutes >= 120) {
    eco.minutes -= 120;
    submitCase();
    if (eco.queue.length > 4) {
      eco.trust = Math.max(0, eco.trust - 1);
      eco.ties = Math.max(0, eco.ties - 1);
    }
  }
  if (atDesk()) {
    eco.work += minutes;
    while (eco.work >= 75 && eco.queue.length) {
      eco.work -= 75;
      resolveCase(0);
    }
    if (!eco.queue.length) eco.work = 0;
  }
}
function workers() {
  return people.filter((p) => p !== king && age(p) >= 18 && age(p) < 65);
}
function staff(i) {
  return workers().filter((p) => p.duty === i);
}
