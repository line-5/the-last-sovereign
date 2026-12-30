// v0.31: 낮 동안 연속 채집, 시작 저장고, 뒤돌아 내려놓기, 나무 교체
const gatherer=p=>p!==king&&p.duty>=0&&p.duty<4,sunUp=()=>{const h=t/60%24;return h>=6&&h<19};
allotment=(p,i)=>outputLimit(i);
{const f=decide;decide=p=>{if(gatherer(p)&&sunUp()&&age(p)>=18&&age(p)<65){p.energy=Math.max(p.energy,60);p.food=Math.max(p.food,50);p.goal=null;if(chooseWork(p))return}f(p)}}
{const f=manageActivity;manageActivity=(p,dt)=>{if(gatherer(p)&&sunUp()&&p.inside!=null)p.resting=false;return f(p,dt)}}
{const f=tend;tend=p=>{f(p);p.haul=0;if(!(p.duty>0))return;const q=phaseOf(p);if(q<.75)return;const l=tiles[p.target],k=tiles[p.stand],m=(p.duty===1?.51:.42)*Math.max(0,(.9-q)/.15);p.X=k.X+(l.X-k.X)*m;p.Y=k.Y+(l.Y-k.Y)*m;p.dir=C.dirOf(k.X-l.X,k.Y-l.Y);p.haul=q<.9?1:2}}
{const f=sparks;sparks=p=>{if(!(p.haul&&p.target!=null))f(p)}}
{const f=limits;limits=()=>{const n=countB('warehouse_00'),v=f();return v.map((x,i)=>x+[120,150,150,100][i]*n)}}
function addDepot(){if(houses.some(b=>b.arch.includes('warehouse_00')))return;updateAccess();
 for(const l of [...tiles].sort((a,b)=>distXY(a,gate)-distXY(b,gate))){if(distXY(l,gate)<48)continue;const b=lot('building_warehouse_00',l,null,0);
  if(problem(b,true)||access.size-reach(new Set(b.cells.map(k=>k.id))).size>b.cells.length)continue;
  erect(b);updateAccess();for(const p of people)if(!access.has(p.loc)){p.loc=gate.id;p.X=gate.X;p.Y=gate.Y;p.path=[]}return}}
{const f=initRealm;initRealm=()=>{f();addDepot()}}
if(houses)addDepot();
{const f=naturalArt;naturalArt=(c,l)=>{if(l.obj!=='tree'||l.ore)return f(c,l);const k=l.scale,a=c.globalAlpha;
 if([selected,king,...working].some(p=>p!==l&&p.target!==l.id&&Math.abs(l.X-p.X)<18&&l.Y>p.Y&&l.Y-p.Y<55))c.globalAlpha=.33;
 c.drawImage(TREE(l.id%6,season),l.X-64*k,l.Y-146*k,128*k,160*k);c.globalAlpha=a}}
