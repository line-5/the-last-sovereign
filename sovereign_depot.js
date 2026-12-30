// 새 오브제: 기본 저장고 (ArchLib이 만들어질 때 등록)
window.SOV_BUILD=(add,house)=>add('warehouse_00','저장고',b=>{house(b,{w:44,d:34,h:18,rh:16,wall:'plank',roof:'thatch',chim:0});b.crate(26,4);b.barrel(-26,22)});
