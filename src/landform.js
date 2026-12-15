// Planimetric relief. Only the painted hachures use randomness, never coordinates.
(()=>{
 'use strict';
 const d=ELEVATION, w=d.width, h=d.height;
 const limit=(n,a,b)=>Math.max(a,Math.min(b,n));
 const interp=(a,b,f)=>a+(b-a)*f;
 const H=(x,y)=>d.values[limit(y,0,h-1)*w+limit(x,0,w-1)];
 const palette=[[0,247,222,167],[140,235,211,153],[300,185,189,135],[650,111,162,128],[1100,68,135,119],[1700,50,112,107],[2600,43,91,93],[3800,104,143,131],[4700,182,184,143],[5500,250,241,209]];
 let relief=null;
 function paint(){
  const f=Math.max(2,Math.round(1800/(w-1))),W=(w-1)*f+1,T=(h-1)*f+1;
  const surface=document.createElement('canvas');surface.width=W;surface.height=T;
  const g=surface.getContext('2d',{alpha:false});
  const field=new Float32Array(W*T),sea=new Uint8Array(W*T);
  // A cubic reconstruction keeps gradients continuous at the edges of DEM cells.
  const cubic=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
  const row=(x,y,t)=>cubic(H(x-1,y),H(x,y),H(x+1,y),H(x+2,y),t);
  for(let j=0;j<T;j++){
   const y=Math.floor(j/f),v=j/f-y;
   for(let x=0;x<w;x++)for(let q=0;q<f&&x*f+q<W;q++){
    const t=q/f,u=x*f+q+j*W;
    field[u]=Math.max(0,cubic(row(x,y-1,t),row(x,y,t),row(x,y+1,t),row(x,y+2,t),v));
    if(interp(interp(+(H(x,y)<0),+(H(x+1,y)<0),t),interp(+(H(x,y+1)<0),+(H(x+1,y+1)<0),t),v)>.52)sea[u]=1
   }
  }
  const sheet=g.createImageData(W,T),pix=sheet.data;
  let seed=742;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const paper=[243,231,200],shadow=[10,47,55],gold=[254,244,196];
  for(let y=0;y<T;y++)for(let x=0;x<W;x++){
   const i=x+y*W,e=field[i],edge=Math.min(x,y,W-1-x,T-1-y),fade=limit(edge/48,0,1);
   const dx=field[i+(x<W-1?1:0)]-field[i-(x>0?1:0)];
   const dy=field[Math.min(W*T-1,i+W)]-field[Math.max(0,i-W)];
   const slope=Math.sqrt(dx*dx+dy*dy),shelter=field[Math.max(0,y-5)*W+Math.max(0,x-6)]-e;
   const ink=limit((dx*1.2+dy*.8+23)/Math.sqrt(dx*dx+dy*dy+900)*.51-.26-Math.max(shelter,0)*.00029,-.84,.65);
   const speck=(rand()-.5)*13;
   const line=e>160&&Math.abs(e/220-Math.round(e/220))<.02&&slope>6?10:0;
   let k=1;while(k<palette.length-1&&e>palette[k][0])k++;
   const a=palette[k-1],b=palette[k],t=limit((e-a[0])/(b[0]-a[0]),0,1);
   for(let j=0;j<3;j++){
    const tone=interp(a[j+1],b[j+1],t);
    const col=sea[i]?[119,175,174][j]+Math.sin(y*.5+x*.075)*2:interp(tone,ink>0?gold[j]:shadow[j],Math.abs(ink)*.76)-line;
    pix[4*i+j]=interp(paper[j],col,fade)+speck
   }
   pix[4*i+3]=255
  }
  g.putImageData(sheet,0,0);
  // Short downhill ink strokes follow the local aspect, like engraved hill shading.
  g.lineCap='round';
  for(let n=0;n<245000;n++){
   const x=(rand()*(W-10)|0)+5,y=(rand()*(T-10)|0)+5,i=y*W+x;
   const dx=field[i+2]-field[i-2],dy=field[i+2*W]-field[i-2*W],s=Math.hypot(dx,dy);
   if(sea[i]||s<34||field[i]<180)continue;
   const l=(rand()*5+2)/s;
   g.strokeStyle=dx+dy>0?'rgba(255,244,187,.25)':'rgba(15,51,56,.25)';
   g.lineWidth=rand()*.85+.35;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x-dx*l*.45+1,y-dy*l*.5,x-dx*l,y-dy*l);g.stroke()
  }
  return surface
 }
 // Watercolour symbols are anchored to settlements and actual local high points.
 const sheets={},crops=new Map();
 let recent;
 for(const name of ['landmarks','ridges']){
  const im=new Image();sheets[name]=im;
  im.onload=()=>{if(recent){key='';window.paintTerrain(...recent)}};
  im.src='assets/journey/'+name+'.webp'
 }
 function tile(name,i){
  const id=name+i;
  if(crops.has(id))return crops.get(id);
  const sheet=sheets[name];
  if(!sheet.naturalWidth)return null;
  const w=sheet.naturalWidth/3,h=sheet.naturalHeight/2;
  const cell=document.createElement('canvas');cell.width=cell.height=256;
  const c=cell.getContext('2d');
  c.drawImage(sheet,w*(i%3)+2,h*Math.floor(i/3)+3,w-4,h-6,0,0,256,256);
  if(name==='ridges'){
   c.globalCompositeOperation='destination-in';
   const blend=c.createRadialGradient(128,128,50,128,128,128);
   blend.addColorStop(0,'#000');blend.addColorStop(.6,'#000e');blend.addColorStop(1,'#0000');
   c.fillStyle=blend;c.fillRect(0,0,256,256)
  }
  crops.set(id,cell);return cell
 }
 // Vary the scale of the pictorial layer by latitude, elevation and local relief.
 const hills=[],step=(d.east-d.west)/(w-1),unitStep=Math.round(.1/step);
 for(let j=5*unitStep;j<h-5*unitStep;j++)for(let i=5*unitStep;i<w-5*unitStep;i++){
  const e=H(i,j);
  if(e<445)continue;
  let summit=true;
  for(let dy=-3*unitStep;dy<=3*unitStep;dy++)for(let dx=-4*unitStep;dx<=4*unitStep;dx++){
   if(H(i+dx,j+dy)>e)summit=false
  }
  if(!summit)continue;
  const lon=d.west+i*step,lat=d.north-j*(d.north-d.south)/(h-1);
  const r=5*unitStep,delta=e-Math.min(H(i+r,j),H(i-r,j),H(i,j-r),H(i,j+r));
  if(delta<230)continue;
  const form=e>3900?3:lat>36.3?2:e>1500&&delta>850?0:e>900&&lon>114?4:1;
  hills.push([lon,lat,form,Math.min(1.95,.73+delta*.00076)])
 }
 function symbols(g,X,Y,route){
  const unit=X(111)-X(110);
  const minimum=Math.max(.78,51/unit);
  g.save();
  g.fillStyle='#fff3cf';g.globalAlpha=.19;g.fillRect(0,0,g.canvas.width,g.canvas.height);
  const used=[];
  for(const [x,y,form,k] of hills){
   if(used.some(([u,v])=>Math.abs(y-v)<minimum*.57&&Math.abs(u-x)<minimum))continue;
   if(route.stops.some(s=>Math.abs(s.lon-x)<.73&&Math.abs(s.lat-y)<.53))continue;
   const seed=(Math.round(x*10)*23+Math.round(y*10)*41)%31;
   const pick=form===1&&seed<6?5:form;
   const pic=tile('ridges',pick);if(!pic)break;
   const size=Math.min(115,Math.max(24,k*unit*.84));
   g.save();
   g.globalAlpha=.44+.012*seed;
   g.translate(X(x),Y(y));g.scale(seed%2?-1:1,.65+seed*.014);
   g.drawImage(pic,-size*.52,-size*.62,size*1.04,size*.92);
   g.restore();used.push([x,y])
  }
  const lookup={'长安':[0,1.35],'黄鹤楼':[1,1.12],'凉州':[2,1.12],'成都':[3,1.12],'金陵':[4,1],'洛阳':[4,1],'鹳雀楼':[1,1],'白帝城':[2,.95],'岳阳':[1,.9],'宣州':[4,.83]};
  const landmarks=route.stops.filter(p=>lookup[p.place]).map(p=>[p.lon,p.lat,...lookup[p.place]]);
  g.globalAlpha=.98;
  for(const [x,y,i,k] of landmarks){
   const pic=tile('landmarks',i);
   if(!pic)break;
   const size=Math.min(108,Math.max(37,unit*1.3))*k;
   g.globalAlpha=.92;
   g.drawImage(pic,X(x)-size/2,Y(y)-size*.99,size,size)
  }
  g.restore()
 }
 let key='';
 window.paintTerrain=(canvas,view,rid)=>{
  if(!view.frame)return;recent=[canvas,view,rid];
  const {baseW,baseH,frame:{west,east,north,south}}=view;
  const signature=JSON.stringify([rid,view.frame,baseW,baseH]);
  if(signature===key)return;
  key=signature;
  if(!relief)relief=paint();
  const ratio=Math.min(2.2,2650/Math.max(baseW,baseH));
  canvas.width=Math.round(baseW*ratio);canvas.height=Math.round(baseH*ratio);
  const g=canvas.getContext('2d',{alpha:false});
  g.setTransform(canvas.width/baseW,0,0,canvas.height/baseH,0,0);g.fillStyle='#f3e7c8';g.fillRect(0,0,baseW,baseH);
  const X=x=>(x-west)/(east-west)*baseW,Y=y=>(north-y)/(north-south)*baseH;
  g.imageSmoothingQuality='high';
  g.drawImage(relief,.5,.5,relief.width-1,relief.height-1,X(d.west),Y(d.north),X(d.east)-X(d.west),Y(d.south)-Y(d.north));
  // Lake interiors and tributaries share the full DEM frame. Never stretch a
  // square symbol to suggest the shape of a lake or a bend in the main stream.
  function path(points){
   g.beginPath();points.forEach(([x,y],i)=>g[i?'lineTo':'moveTo'](X(x),Y(y)));
   g.lineJoin=g.lineCap='round'
  }
  for(const lake of d.lakes||[]){
   path(lake.path);g.fillStyle='#72b0a8';g.fill();
   g.strokeStyle='#fff0be';g.lineWidth=1.8;g.stroke();
   g.strokeStyle='#357774';g.lineWidth=.8;g.stroke()
  }
  for(const arm of d.tributaries||[]){
   path(arm.path);
   g.strokeStyle='#fff1bd9c';g.lineWidth=2.25;g.stroke();
   g.strokeStyle='#206266ce';g.lineWidth=1.2;g.stroke()
  }
  symbols(g,X,Y,JOURNEYS[rid]);
  const trace=(points,tones)=>{
   path(points);
   tones.forEach(([color,width])=>{g.strokeStyle=color;g.lineWidth=width;g.stroke()})
  };
  trace(d.rivers.yangtze,[['#18464d88',5],['#efe6b9',3.7],['#298083',2.45],['#a1d8c6',.75]]);
  const tail=JOURNEYS[1].eras[0].path;
  if(rid!==1)trace([...d.rivers.yellow.slice(0,d.rivers.yellow.findIndex(p=>p[0]>=tail[0][0])),...tail],[['#6e4a2488',4],['#fdf0b7',3],['#b38338',2],['#fed994',.9]]);
 };
})();
