// 신규 오브제: 낮은 채도, 좌상단 광원, Canvas 2D 픽셀
const OBJ=(()=>{const O='#3b2a1c',S=['#9d9e90','#80837a','#4b5050'],W=['#9a7a56','#7b5e43','#453327'];
const r=(c,x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),w,h)};
const block=(c,x,y,w,h,p)=>{r(c,x-1,y-1,w+2,h+2,O);r(c,x,y,w,h,p[1]);r(c,x,y,w,2,p[0]);r(c,x+w*.7,y,w*.3,h,p[2])};
const art={
flag(c,x,y,col,t){block(c,x,y-42,2,42,W);for(let i=0;i<18;i++){const d=Math.round(Math.sin(t/220+i/3));r(c,x+2+i,y-41+d,1,12,col);r(c,x+2+i,y-36+d,1,2,'#d6a94a')}r(c,x-1,y-46,4,4,'#d6a94a')},
border(c,x,y,col){block(c,x-3,y-9,6,9,S);r(c,x-2,y-7,4,3,col)},
wall(c,x,y){block(c,x,y,22,30,S);for(let i=0;i<3;i++)block(c,x+i*8,y-6,5,6,S);for(let j=8;j<30;j+=8)r(c,x,y+j,22,1,S[2])},
gate(c,x,y){block(c,x,y,22,60,W);for(let j=6;j<60;j+=14)r(c,x,y+j,22,3,'#565b60')},
rubble(c,x,y){for(let i=0;i<9;i++)block(c,x+(i*7)%20,y+(i*13)%50,6,4,S)},
keep(c,x,y,col){block(c,x,y,44,56,S);for(let i=0;i<4;i++)block(c,x+i*12,y-8,8,8,S);r(c,x+16,y+34,12,22,W[2]);art.flag(c,x+20,y-6,col,0)},
catapult(c,x,y,col,t){block(c,x-14,y-4,28,6,W);for(const i of[-10,10]){block(c,x+i-4,y,8,8,W);r(c,x+i-1,y+3,2,2,O)}block(c,x-2,y-18,4,14,W);for(let i=0;i<20;i++)r(c,x-12+i,y-10-i*.6,3,3,W[1]);r(c,x+6,y-23,6,5,S[1]);r(c,x-14,y-9,5,4,col)},
tent(c,x,y,col){for(let i=0;i<16;i++){r(c,x-i,y-16+i,i+1,1,'#c6a474');r(c,x+1,y-16+i,i,1,'#8a6a43')}r(c,x-3,y-7,6,7,O);r(c,x,y-22,6,4,col);r(c,x,y-22,1,6,O)}};
return{draw:(c,n,x,y,col='#8e3438',t=0)=>art[n](c,x,y,col,t),names:Object.keys(art)}})();
