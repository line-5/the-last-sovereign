const goods = ["식량", "목재", "석재", "광물"],
  tasks = ["농사", "벌목", "채석", "채굴", "운송", "건설"],
  specialty = ["farmer", "lumberjack", "miner", "miner"];
let eco,
  castle,
  gate,
  terrainStock = [],
  pendingTrip = false,
  hoverTile = null,
  zone = [],
  zoneTime = -1,
  access = new Set();
const countB = (s) => houses.filter((b) => b.arch.includes("_" + s)).length;
function limits() {
  let n =
    countB("warehouse_00") +
    countB("warehouse_01") +
    countB("warehouse_02") * 2;
  return [90 + 120 * n, 120 + 150 * n, 120 + 150 * n, 80 + 100 * n];
}
function bill(id) {
  if (id === "building_noble_02") return [18, 10, 0];
  let k = id.slice(9).replace(/_0\d$/, "");
  return (
    {
      thatch: [8, 2, 0],
      wood: [15, 5, 0],
      stone: [12, 18, 2],
      farm: [14, 6, 0],
      lumber: [10, 5, 0],
      mine: [17, 12, 0],
      quarry: [12, 6, 0],
      warehouse: id.endsWith("02") ? [22, 26, 5] : [25, 10, 0],
      windmill: [20, 14, 4],
      well: [4, 8, 0],
      palace: [70, 80, 35],
      church: [35, 42, 12],
      noble: [29, 32, 10],
      barracks: [22, 17, 8],
      market: [20, 10, 1],
      smithy: [16, 15, 5],
      tavern: [19, 14, 3],
    }[k] || [16, 8, 0]
  );
}
function costText(id) {
  return bill(id)
    .map((v, i) => (v ? goods[i + 1] + " " + v : ""))
    .filter(Boolean)
    .join(" · ");
}
function shortage(id) {
  return bill(id)
    .map((v, i) =>
      v > eco.stock[i + 1]
        ? goods[i + 1] + " " + Math.ceil(v - eco.stock[i + 1])
        : "",
    )
    .filter(Boolean)
    .join(", ");
}
function benefits(id) {
  if (id === "building_noble_02") return "6~17세 교육 · 행정 능력 향상";
  let k = id.slice(9).replace(/_0\d$/, "");
  return (
    {
      farm: "농부 2명 추가 배치 가능",
      lumber: "벌목 수확 +50%",
      quarry: "채석 수확 +50%",
      mine: "광물 수확 +50%",
      windmill: "식량 수확 +25%",
      warehouse: "저장 한도 증가",
      thatch: "주거 +5명",
      wood: "주거 +5명",
      stone: "주거 +5명",
      noble: "주거 +5명",
      palace: "주거 +5명",
      market: "주민 식사 장소",
      tavern: "주민 식사 장소",
    }[k] || "마을 시설"
  );
}
function reach(blocked = new Set()) {
  let q = [gate],
    seen = new Set([gate.id]);
  for (let i = 0; i < q.length; i++)
    for (let l of neighbors(q[i]))
      if (l.walk && !blocked.has(l.id) && !seen.has(l.id)) {
        seen.add(l.id);
        q.push(l);
      }
  return seen;
}
