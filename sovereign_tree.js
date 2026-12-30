// 새 오브제: 나무 자원 (활엽수·침엽수, 계절별, 좌상단 광원)
const TREE=(()=>{const P=[['#2f4a2c','#4d7038','#71964a','#a3bd62'],['#223c28','#39602f','#58823d','#88a852'],['#5e3320','#94502a','#c47c31','#e3b04a'],['#2c3b36','#465950','#8da39a','#e8eee6']],cache={};
return(v,s)=>cache[v+'-'+s]??=(()=>{const c=document.createElement('canvas');c.width=128;c.height=160;const g=c.getContext('2d'),p=P[s],R=(x,y,w,h,k)=>{g.fillStyle=k;g.fillRect(x|0,y|0,w|0,h)};
let n=v*977+13;const r=()=>(n=n*48271%2147483647)/2147483647;
g.fillStyle='#18302c50';g.beginPath();g.ellipse(70,146,30,8,0,0,7);g.fill();
R(56,90,16,56,'#33231a');R(58,90,12,54,'#6b4a2e');R(58,90,4,54,'#8d6a43');R(50,142,10,4,'#4a3322');R(68,142,12,4,'#33231a');
const leaf=(x,y,rx,ry,k)=>{for(let j=-ry;j<=ry;j+=2){const w=rx*Math.sqrt(1-(j/ry)**2)+r()*3;R(x-w,y+j,w*2,2,k)}};
if(v%2){for(let t=3;t>=0;t--){const top=18+t*24,half=18+t*7;for(let j=0;j<40;j+=2){const w=half*j/40+2;R(64-w-1,top+j,w*2+2,2,p[0]);if(j<34){R(64-w,top+j,w*2,2,p[1]);R(64-w,top+j,w*.8,2,p[2])}}for(let i=0;i<8;i++)R(64-r()*half*.7,top+14+r()*20,4,2,p[3])}}
else{const at=[[42,74],[86,76],[64,86],[48,50],[80,50],[64,34]];for(const[x,y]of at)leaf(x,y,24,20,p[0]);for(const[x,y]of at){leaf(x-2,y-3,20,16,p[1]);leaf(x-6,y-7,12,10,p[2]);for(let i=0;i<7;i++)R(x-18+r()*24,y-16+r()*20,4,2,p[3])}}
return c})()})();
