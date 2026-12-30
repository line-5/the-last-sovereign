// PHASE 2 (v0.11~v0.20) 국가와 정치. 상태는 eco.p2에 담겨 기존 저장에 포함
const ST=()=>eco.p2??={look:null,nation:'아르덴',flag:'#8e3438',gold:200,tax:1,laws:{},order:60,fac:{귀족:50,상인:50,노동자:50},cor:10,min:{},mem:{},army:{s:0,a:0,c:0},land:1,days:0,
 rivals:[['벨로르','#2f4a7c',30,1],['카르한','#46603d',55,2],['모르덴','#4d2e5c',90,3]].map(([name,col,power,wall])=>({name,col,power,wall,owned:false}))};
const LAWS={curfew:['야간 통금','치안 상승, 노동자 반발'],market:['자유 시장','세입 증가, 귀족 반발'],audit:['감찰 제도','부패 감소, 하루 5금'],relief:['빈민 구제','노동자 지지, 하루 8금']};
const POSTS={finance:'재무 장관',police:'치안 장관',region:'지방 관리'};
const skill=id=>id*37%10,greed=id=>id*53%10,clampP=v=>Math.max(0,Math.min(100,v));
const remember=(id,text,d)=>{const m=ST().mem[id]??={like:50,log:[]};m.like=clampP(m.like+d);m.log=[day()+'일 '+text,...m.log].slice(0,5)};
const soldiers=()=>{const a=ST().army;return a.s+a.a+a.c*4};
function appoint(k,id){const s=ST(),old=s.min[k];if(old!=null)remember(old,POSTS[k]+'에서 해임됨',-25);if(id==='')delete s.min[k];else{s.min[k]=+id;remember(+id,POSTS[k]+'에 임명됨',20)}}
function setTax(n){const s=ST(),d=n-s.tax;s.tax=n;if(d)people.forEach(p=>remember(p.id,d>0?'세금이 올랐다':'세금이 내렸다',-6*d))}
function stateDay(){const s=ST(),m=s.min,L=s.laws;s.days++;for(const k in m)if(archive[m[k]]?.died!=null)delete m[k];if(s.gen!=null&&archive[s.gen]?.died!=null)s.gen=null;
 const guards=staffGuards();
 const income=Math.round((people.length*[.6,1.2,2][s.tax]*(L.market?1.2:1)*(1+(m.finance!=null?skill(m.finance)/40:0))+(s.land-1)*15)*(1-s.cor/150));
 s.gold=Math.max(0,s.gold+income-guards*2-soldiers()-(L.audit?5:0)-(L.relief?8:0));s.income=income;
 const goal=clampP(50+guards*6+(L.curfew?12:0)+(m.police!=null?skill(m.police):0)-s.tax*8-s.cor/4);s.order+=(goal-s.order)*.2;
 s.cor=clampP(s.cor+s.tax*.4+Object.values(m).reduce((a,id)=>a+greed(id)/20,0)-(L.audit?2:.3));
 const want={귀족:55-(L.market?15:0)-(L.audit?5:0)+s.cor/8,상인:65-s.tax*15+(L.market?15:0)-s.cor/5,노동자:65-s.tax*15+(L.relief?20:0)-(L.curfew?12:0)};
 for(const k in s.fac)s.fac[k]+=(clampP(want[k]+(m.region!=null?skill(m.region):0))-s.fac[k])*.15;
 const angry=Object.keys(s.fac).find(k=>s.fac[k]<30);
 if(angry&&rand()<.2){s.gold=Math.floor(s.gold*.85);s.order=clampP(s.order-10);writeLog(angry+' 세력이 소요를 일으켰습니다',[]);notify(angry+' 소요 발생')}
 if(soldiers()){const n=soldiers()*.2;s.fed=eco.stock[0]>=n;withdraw(0,Math.min(n,eco.stock[0]))}
 for(const q of s.rivals)if(!q.owned){q.power+=rand()*.8;if(rand()<.03&&q.power>soldiers()*2+guards*5+20){s.gold=Math.floor(s.gold*.8);notify(q.name+'의 약탈! 국고의 20%를 잃었습니다')}}}
const staffGuards=()=>Math.min(countB('barracks')*3+1,Math.floor(ST().order<40?4:2));
{const f=closeDay;closeDay=function(){f.apply(this,arguments);stateDay()}}
{const f=appearance;appearance=function(p){const c=f(p);return p===king&&ST().look?{...c,...ST().look}:c}}
function stateUI(tab='군주'){const s=ST(),win=$('realm');win.replaceChildren();if(!win.open)win.showModal();
 const top=node('div','',win,'row');for(const n of['군주','재정·법','인사·세력','군사'])uiBtn(top,n,()=>stateUI(n),n===tab);uiBtn(top,'닫기',()=>win.close());
 node('p',`${s.nation} · 금 ${Math.floor(s.gold)} · 치안 ${Math.round(s.order)} · 부패 ${Math.round(s.cor)} · 영토 ${s.land}`,win);
 const row=t=>{const d=node('div','',win,'line5');node('span',t,d);return d},again=()=>stateUI(tab);
 const pick=(label,opts,val,fn)=>{const e=node('select','',row(label));opts.forEach(([v,n])=>e.add(new Option(n,v)));e.value=val;e.onchange=()=>{fn(e.value);again()}};
 if(tab==='군주'){const look=s.look??={skin:1,hairColor:2,cloak:1},nums=n=>[...Array(n).keys()].map(i=>[i,i+1+'번']);
  for(const[k,l,n]of[['skin','피부',8],['hairColor','머리색',10],['cloak','망토',8]])pick(l,nums(n),look[k],v=>look[k]=+v);
  const i=node('input','',row('국호'));i.value=s.nation;i.maxLength=10;i.onkeydown=e=>e.stopPropagation();i.onchange=()=>{s.nation=i.value.trim()||s.nation;again()};
  pick('국기 색',[['#8e3438','적색'],['#2f4a7c','청색'],['#46603d','녹색'],['#a8823c','황금']],s.flag,v=>s.flag=v)}
 if(tab==='재정·법'){pick('세율',[[0,'낮음'],[1,'보통'],[2,'높음']],s.tax,v=>setTax(+v));row('어제 세입 '+(s.income??0)+'금');
  for(const k in LAWS)uiBtn(row(LAWS[k][0]+' — '+LAWS[k][1]),s.laws[k]?'시행 중':'시행',()=>{s.laws[k]=!s.laws[k];again()})}
 if(tab==='인사·세력'){for(const k in POSTS)pick(POSTS[k],[['','공석'],...workers().map(p=>[p.id,`${p.name} (능력 ${skill(p.id)}, 탐욕 ${greed(p.id)}, 호감 ${s.mem[p.id]?.like??50})`])],s.min[k]??'',v=>appoint(k,v));
  for(const k in s.fac)row(k+' 지지 '+Math.round(s.fac[k]));
  for(const id of Object.values(s.min))row(archive[id].name+'의 기억: '+(s.mem[id]?.log.join(' / ')||''))
  row(s.order>=70&&s.cor<=20&&Object.values(s.fac).every(v=>v>=50)?'안정 국가 달성':'안정 국가 조건: 치안 70↑, 부패 20↓, 모든 세력 50↑')}
 if(tab==='군사')warPanel(row,pick,again)}
document.head.insertAdjacentHTML('beforeend','<style>#realm,#war{background:#2b241c;color:#eadfc4;border:2px solid #a8823c;max-width:min(680px,94vw)}#realm select{max-width:55vw}#war canvas{width:100%;touch-action:none;background:#5f7444}</style>');
document.body.insertAdjacentHTML('beforeend','<dialog id=realm></dialog><dialog id=war></dialog>');
uiBtn($('bar'),'국정',()=>stateUI());
{const f=draw;draw=function(now){f(now);if(!eco?.p2&&!castle)return;const s=ST(),c=ctx;c.save();c.setTransform(z,0,0,z,W/2-cam.x*z,H/2-cam.y*z);
 const R=10+s.land*4;for(let i=-R;i<=R;i+=4)for(const[x,y]of[[64+i,64-R],[64+i,64+R],[64-R,64+i],[64+R,64+i]]){const l=get(x,y);if(l?.walk)OBJ.draw(c,'border',l.X,l.Y,s.flag)}
 OBJ.draw(c,'flag',gate.X+18,gate.Y,s.flag,now);if(soldiers())OBJ.draw(c,'tent',gate.X-40,gate.Y+6,s.flag);
 for(let i=0;i<staffGuards();i++)C.draw(c,C.preset('guard',i+3),gate.X-16+i*11,gate.Y+10,{scale:.3});c.restore()}}
