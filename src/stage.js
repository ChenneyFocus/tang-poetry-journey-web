// Calibrated relief in camera space. The unturned view reprojects each depth
// sample exactly to its original pixel. Mesh, gold and poem pins share the camera.
function createTheatre(surface,air){
 'use strict';
 const c=air.getContext('2d'),main=air.closest('main');
 const mergeLayers=navigator.vendor==='Apple Computer, Inc.';
 let gl=surface.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});
 let w=1,h=1,pixel=1,frame=0,clock=0,prev=0,auto=!matchMedia('(prefers-reduced-motion: reduce)').matches,bitmap,record=null,poem=null;
 let turnX=0,turnY=0,aimX=0,aimY=0,mode=0,scatter=0,focus=[.5,.5],target=[.5,.5],zoom=0,zoomTo=0,manual=false,particles=[],motes=[],weather={},goals={},lastKey='',sky,field,art,program,vao;
 let magnify=1,desiredScale=1,depth,softDepth,view,grains,goldInk,wash,mountedInk,mountedGold,quality=1,navHeight=0;
 const TAU=Math.PI*2,lerp=(a,b,k)=>a+(b-a)*k,wrap=(v,n)=>((v%n)+n)%n,unit=x=>Math.max(0,Math.min(1,x));
 const clamp=(x,l,r)=>Math.max(l,Math.min(x,r)),radian=Math.PI/180;
 let rng=5;const rand=()=>((rng=Math.imul(rng,1664525)+1013904223>>>0)/4294967296);
 const touches=new Map();
 function init(){
  surface.style.display=gl?'block':'none';
  if(!gl)return;
  function shader(type,source){
   const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s
  }
  program=gl.createProgram();
  gl.attachShader(program,shader(gl.VERTEX_SHADER,`#version 300 es
precision highp float;
precision highp int;
layout(location=0) in vec2 grid;
uniform vec4 rect;       // left, top, projected width and height
uniform vec4 axis;       // cos yaw, sin yaw, cos pitch, sin pitch
uniform vec4 lens;       // aspect, focal length, relief height, magnification
uniform vec2 center;
uniform float dust;
uniform float t;
uniform float px;
uniform ivec2 lattice;
uniform sampler2D depthMap;
uniform float reliefMix;
uniform int pass;
out vec2 uv;
out float dist;
out vec2 rnd;
out float edge;
out float gain;
out vec3 pos;
out vec3 sight;
vec3 hash(float index){
 vec3 v = fract(vec3(index)*vec3(.1031,.1030,.0973));
 v+=dot(v,v.yxz+33.33);
 return fract((v.xxy+v.yzz)*v.zyx);
}
void main(){
 edge=1.;rnd=vec2(.5);gain=1.;dist=0.;pos=vec3(0.);sight=vec3(0.);
 if(pass==2){
  vec2 p=vec2(float(gl_VertexID%2),float(gl_VertexID/2))*2.;
  gl_Position=vec4(p*vec2(2.,-2.)+vec2(-1.,1.),.999,1.);
  uv=(p-rect.xy)/rect.zw;return;
 }
 uv=grid;
 vec3 seed=vec3(.5);
 if(pass==1){
  seed=hash(float(gl_VertexID));
  vec2 ix=vec2(float(gl_VertexID%lattice.x),float(gl_VertexID/lattice.x));
  uv=(ix+.5+(seed.xy-.5)*.92)/vec2(lattice);
  rnd=seed.xz;
 }
 vec2 h=textureLod(depthMap,uv,0.).rg;
 dist=mix(h.r,h.g,reliefMix);
 // Let a small share of grains settle behind the nearest surface. Looking
 // across the scroll reveals this volume in the occluded gaps of the relief.
 float side=0.;
 if(pass==1&&dist>.31){
  float angled=smoothstep(.08,.67,length(axis.yw));
  side=smoothstep(.77,.994,fract(seed.x*87.))*angled;
  dist=mix(dist,.19,side);
 }
 float f=lens.y;
 float z=(dist-.44)*lens.z;
 vec2 a=(rect.xy+uv*rect.zw-center)*vec2(lens.x,1.);
 vec3 p=vec3(a*(1.-z/f),z);
 if(pass==1){
  // Small groups of grains drift off the face of the relief. The front
  // remains registered to the painting as the pigment reassembles.
  float halo=smoothstep(.948,1.,seed.z);
  float pulse=sin(3.14159*dust)*seed.y;
  float wind=t*.43+seed.x*6.28318;
  p.z+=dust*(halo*.104+.004*(seed.z-.2))+.14*pulse;
  p.xy+=(halo*.012*dust+pulse*.12)*vec2(sin(wind+uv.y*7.),cos(wind+uv.x*8.));
  gain=(1.-halo*.71)*(1.-.24*side);
 }
 p.xz=vec2(axis.x*p.x+axis.y*p.z,-axis.y*p.x+axis.x*p.z);
 p.yz=vec2(axis.z*p.y-axis.w*p.z,axis.w*p.y+axis.z*p.z);
 pos=p;
 sight=vec3(0.,0.,f)-p;
 float d=f-p.z;
 vec2 q=p.xy*f*lens.w/vec2(lens.x,1.)+center*d;
 gl_Position=vec4(q.x*2.-d,d-q.y*2.,.64*(d-f)-(pass==1?.008:0.),d);
 float radius=px*mix(.86,1.3,seed.y)*f/d;
 gl_PointSize=clamp(radius,1.,8.);
 vec2 rim=min(uv,1.-uv)*vec2(rect.z/rect.w,1.);
 edge=smoothstep(0.,.064,min(rim.x,rim.y));
}`));
  gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`#version 300 es
precision highp float;
precision highp int;
uniform sampler2D ink;
uniform vec4 rect;
uniform vec4 axis;
uniform float t;
uniform float dust;
uniform float water;
uniform int card;
uniform int pass;
uniform float opacity;
uniform int mounted;
uniform vec2 uvPixels;
in vec2 uv;
in float dist;
in vec2 rnd;
in float edge;
in float gain;
in vec3 pos;
in vec3 sight;
out vec4 color;
const vec3 lacquer=vec3(.014,.061,.079);
const vec3 luma=vec3(.26,.63,.11);
// Extend only the low spatial frequencies of the paint into the silk above
// and below the scroll. No repeated horizon or mirrored figures in the margins.
vec3 silk(vec2 st){
 float v=clamp(st.y,0.,1.);
 float away=abs(st.y-v);
 vec3 band=textureLod(ink,vec2(clamp(st.x,.015,.985),mix(.055,.945,v)),5.1).rgb;
 vec3 tone=mix(band,vec3(.62,.425,.195)*dot(band,luma),dust*.38);
 return lacquer+tone*mix(.50,.28,v)*exp(-5.45*away);
}
void main(){
 if(pass==2){
  if(mounted==1){color=vec4(silk(uv),1.);return;}
  // Soft wash behind the edges of the turning sheet.
  vec3 wash=textureLod(ink,clamp(uv,.008,.992),5.).rgb;
  vec3 haze=vec3(.015,.044,.047)*exp(-4.*abs(uv.y-.52));
  if(uv.y>1.&&rect.y+rect.w<.98)wash=vec3(0.);
  color=vec4(mix(wash*.49+lacquer,lacquer+haze, dust),1.);return;
 }
 vec2 dp=1./vec2(textureSize(ink,0));
 if(pass==1){
  // Use explicit LOD for point sprites, whose UV derivatives are undefined.
  vec2 v=gl_PointCoord-.5;
  float d2=dot(v,v);
  if(d2>.25)discard;
  vec3 rgb=textureLod(ink,uv,0.).rgb;
  float lum=dot(rgb,luma);
  float ridge=abs(lum-dot(textureLod(ink,uv+dp*vec2(1.8,-1.35),0.).rgb,luma));
  float flash=pow(max(0.,sin(6.28318*rnd.x+t*.9+12.*uv.x+7.*uv.y)),18.)*smoothstep(.86,.999,rnd.y);
  float lit=smoothstep(.12,.88,lum+.33*ridge);
  float gild=smoothstep(.21,.57,lum+ridge*.45+(rnd.x-.5)*.23+rgb.r*.17-rgb.b*.15);
  vec3 pigment=mix(vec3(.055,.33,.343),vec3(.97,.56,.18),gild);
  pigment=mix(pigment,vec3(1.,.89,.61),lit*.84);
  float core=exp(-16.*d2);
  float falloff=(.26+.74*core)*(1.-smoothstep(.06,.25,d2));
  // Retain a few real sparks above the sheet. Leave the wide, even
  // surfaces alone instead of covering skies and faces in white noise.
  float a=(.02+.092*lum+.36*ridge+.42*flash)*(.24+.89*rnd.x)*gain;
  color=vec4(pigment*falloff*a*opacity*edge*smoothstep(.02,.63,dust),1.);
  return;
 }
 vec3 rgb=texture(ink,uv).rgb;
 float lum=dot(rgb,luma);
 vec3 avg=(texture(ink,uv+vec2(dp.x,0.)).rgb+texture(ink,uv-vec2(dp.x,0.)).rgb+texture(ink,uv+vec2(0.,dp.y)).rgb+texture(ink,uv-vec2(0.,dp.y)).rgb)*.25;
 rgb=clamp(rgb+.29*(rgb-avg),0.,1.);
 if(card==0){
  rgb=clamp((rgb-.42)*1.09+.42,0.,1.);
  rgb=mix(vec3(lum),rgb,1.10);
  rgb=mix(vec3(.01,.095,.105),rgb,.96);
 }
 float river=smoothstep(.56,.77,uv.y);
 if(card==2) river=smoothstep(.45,.58,uv.y)*smoothstep(.63,.9,min(rgb.r,rgb.g))*(1.-smoothstep(.6,.74,uv.x));
 if(card==20) river=smoothstep(.638,.70,uv.y);
 if(card==39)river=smoothstep(.4,.58,uv.y)*(1.-smoothstep(.52,.7,uv.x));
 if(card==40)river=smoothstep(.66,.75,uv.y);
 if(card==68)river=smoothstep(.62,.69,uv.y)*(1.-smoothstep(.59,.73,uv.x));
 if(card==101)river=smoothstep(.47,.72,uv.y)*smoothstep(.55,.72,uv.x);
 if(card==89)river=smoothstep(.53,.65,uv.y)*smoothstep(.5,.63,uv.x);
 float glint=pow(max(0.,sin(uv.y*538.+sin(uv.x*97.+t*.86)*.95+t*1.9+sin(uv.x*47.+uv.y*78.+t*1.2))),6.);
 rgb+=river*water*glint*vec3(.16,.13,.07)*smoothstep(.32,.92,lum);
 if(card==2){
  float ray=distance((uv-vec2(.575,.293))*vec2(1.78,1.),vec2(0));
  rgb+=vec3(.11,.055,.01)*exp(-ray*11.)*(.45+.46*sin(t*.68));
 }
 // Retain the contour and distant fog under the point field, without painting
 // long false walls between the depth layers at very oblique angles.
 vec3 normal=normalize(cross(dFdx(pos),dFdy(pos)));
 float oblique=smoothstep(.06,.42,length(axis.yw));
 float light=.89+.11*abs(dot(normal,normalize(vec3(.23,-.54,.81))));
 // A continuous jade-to-amber underpainting carries the drawing at any
 // distance. The pigment keeps the dark calligraphic marks and warm whites.
 vec3 patina=mix(vec3(.018,.070,.097),vec3(.085,.31,.314),smoothstep(.0,.37,lum));
 patina=mix(patina,vec3(.90,.635,.293),smoothstep(.26,.68,lum));
 patina=mix(patina,vec3(1.,.916,.67),smoothstep(.62,.97,lum));
 // On steep sides interpolate a soft pigment wash, never stretch the face
 // texture into streaks or leave a black gap between two sharp depth layers.
 float facing=abs(dot(normal,normalize(sight)));
 // A steep depth jump can pull one texel across dozens of pixels at
 // oblique angles. Measure the inverse area stretch and wash those facets
 // in nearby pigment, leaving unmagnified brush strokes untouched.
 vec2 dx=dFdx(uv)*uvPixels,dy=dFdy(uv)*uvPixels;
 float density=abs(dx.x*dy.y-dx.y*dy.x);
 float face=smoothstep(.018,.22,facing)*smoothstep(.16,.66,density);
 float coverage=mix(1.,face,oblique);
 vec3 broad=textureLod(ink,uv+vec2(.038,-.052)*(dist-.38),5.).rgb;
 float shade=dot(broad,luma);
 float fleck=fract(52.982*fract(dot(pos.xy+vec2(pos.z,-pos.z),vec2(79.91,255.31))));
 vec3 side=mix(vec3(.039,.205,.195),vec3(.78,.45,.15),smoothstep(.1,.82,shade));
 vec3 nearWash=textureLod(ink,uv,3.1).rgb;
 side=side*(.25+.45*shade)*(.93+.14*fleck)+nearWash*.41;
 float crest=smoothstep(.014,.195,dot(rgb-avg,luma));
 vec3 gilding=mix(patina,rgb,.29)*mix(1.,light,oblique)+vec3(.121,.078,.019)*crest;
 vec3 base=mix(nearWash*.84+lacquer,rgb,coverage);
 if(mounted==1){
  float front=smoothstep(0.,.057,uv.y)*(1.-smoothstep(.897,1.,uv.y));
  float fade=front*smoothstep(0.,.023,min(uv.x,1.-uv.x));
  vec3 paint=mix(base,mix(side,gilding,coverage),smoothstep(.01,.94,dust));
  color=vec4(fade>.999?paint:mix(silk(uv),paint,fade),1.);return;
 }
 if(rect.x>0.)base=mix(textureLod(ink,vec2(.008,uv.y),5.).rgb*.49+lacquer,base,smoothstep(0.,.095,uv.x));
 if(rect.y+rect.w<.98)base=mix(base,lacquer,smoothstep(.865,1.,uv.y));
 color=vec4(mix(base,lacquer+mix(side,gilding,coverage)*edge,smoothstep(.01,.94,dust)),1.);
}`));
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);vao=gl.createVertexArray();gl.bindVertexArray(vao);
  let vertices=[],indices=[];
  for(let j=0;j<128;j++)for(let i=0;i<210;i++){
   vertices.push(i/209,j/127);let k=j*210+i;
   if(i<209&&j<127)indices.push(k,k+210,k+1,k+210,k+211,k+1)
  }
  const make=(type,values)=>{let b=gl.createBuffer();gl.bindBuffer(type,b);gl.bufferData(type,values,gl.STATIC_DRAW)};
  make(gl.ARRAY_BUFFER,new Float32Array(vertices));make(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices));
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  sky={};for(let key of ['rect','axis','center','lens','dust','t','px','depthMap','pass','lattice','opacity','ink','water','card','mounted','reliefMix','uvPixels'])sky[key]=gl.getUniformLocation(program,key);
  function texture(index,loc){
   const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE0+index);gl.bindTexture(gl.TEXTURE_2D,tex);
   for(let arg of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,arg,gl.CLAMP_TO_EDGE);
   for(let arg of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,arg,gl.LINEAR);
   gl.uniform1i(loc,index);return tex
  }
  art=texture(0,sky.ink);field=texture(1,sky.depthMap);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
  gl.clearColor(.014,.061,.079,1)
 }
 function initialize(){
  try{init()}catch(e){
   console.warn('三维着色器不可用，改用兼容画布',e.message);
   gl=null;surface.style.display='none'
  }
 }
 initialize();
 function upload(){
  if(!gl||!depth)return;
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,art);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bitmap);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,field);
  const pair=new Uint8Array(depth.length*2);
  for(let i=0;i<depth.length;i++){pair[i*2]=softDepth[i];pair[i*2+1]=depth[i]}
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,210,128,0,gl.RG,gl.UNSIGNED_BYTE,pair);
 }
 surface.addEventListener('webglcontextlost',e=>{
  e.preventDefault();gl=null;surface.style.display='none';wake()
 });
 surface.addEventListener('webglcontextrestored',()=>{
  gl=surface.getContext('webgl2');initialize();upload();sizing();wake()
 });
 function sizing(){
  w=air.clientWidth;h=air.clientHeight;if(!w||!h)return;
  navHeight=main.querySelector('header').offsetHeight;
  // Keep retina phones at their real backing resolution. An area cap
  // bounds memory use when rotating to a large tablet or desktop display.
  pixel=Math.min(innerWidth<=760?3:2,devicePixelRatio||1,Math.sqrt(3600000/(w*h)));
  air.width=Math.round(w*pixel);air.height=Math.round(h*pixel);
  c.setTransform(air.width/w,0,0,air.height/h,0,0);
  surface.width=air.width;surface.height=air.height;
  if(gl)gl.viewport(0,0,surface.width,surface.height);
  paint()
 }
 new ResizeObserver(sizing).observe(air);
 // Keep both the measured field and its low-pass surface. As the camera
 // turns, ease into the smoother field before a depth seam becomes a wall.
 function smoothField(source){
  const tmp=new Float32Array(source.length),dest=new Uint8Array(source.length);
  const coeff=[1,4,7,10,7,4,1];
  for(let j=0;j<128;j++)for(let i=0;i<210;i++){
   let x=0;for(let k=-3;k<=3;k++)x+=source[j*210+clamp(i+k,0,209)]*coeff[k+3];
   tmp[j*210+i]=x/34
  }
  for(let j=0;j<128;j++)for(let i=0;i<210;i++){
   let x=0;for(let k=-3;k<=3;k++)x+=tmp[clamp(j+k,0,127)*210+i]*coeff[k+3];
   dest[j*210+i]=Math.round(x/34)
  }
  return dest
 }
 // Limit the slope of the oblique surface in both directions. A near tree
 // against a far sky can otherwise pull one texel into a long horizontal
 // smear. The midline of the lower and upper slope envelopes preserves the
 // large-scale relief without favouring either foreground or background.
 function turnField(source){
  const value=smoothField(source),low=value.slice(),high=value.slice();
  const n=value.length;
  function extend(i,j){
   low[i]=Math.min(low[i],low[j]+3);
   high[i]=Math.max(high[i],high[j]-3)
  }
  for(let i=0;i<n;i++){
   if(i%210)extend(i,i-1);
   if(i>=210)extend(i,i-210)
  }
  for(let i=n-1;i>=0;i--){
   if(i%210<209)extend(i,i+1);
   if(i+210<n)extend(i,i+210);
   value[i]=(low[i]+high[i]+1)>>1
  }
  return smoothField(value)
 }
 function camera(){
  const ratio=bitmap.width/bitmap.height,aspect=w/h,mobile=h<innerHeight*.75;
  const top=mobile?clamp(navHeight/h-.01,0,.29):0;
  // A widescreen plate cannot fill a portrait display without losing most
  // of its story. Mount it between the controls and the caption instead.
  // Large-format paintings may occupy more of the height. Smaller ones
  // keep a wider field of view. Both modes share the same initial framing.
  const mounted=isPure()&&aspect<.94&&ratio>aspect*1.25;
  const cover=Math.max(1,ratio*(1-top)/aspect);
  const limit=lerp(1.30,1.58,unit((bitmap.width/w-1.3)/.7));
  const dw=mounted?clamp(ratio*.595/aspect,1.045,limit):lerp(cover*1.046,Math.min(2.05,cover*1.03),scatter);
  const dh=dw*aspect/ratio;
  const tracking=moments[poem.id]||![11,18,20,89].includes(poem.id);
  const [fx,fy]=tracking?focus:record.focalUV||[.61,.5];
  // When the poet turns from the figure to a lamp or moon on the left,
  // move the subject clear of the typeset verse. Extend the ink underneath.
  const shift=moments[poem.id]&&!mobile&&!isPure()?unit((.515-fx)*3.2)*.42:0;
  const anchor=mounted&&poem.id===101?clamp(fx,.60,.71):fx;
  const rx=clamp((mounted||aspect<.82?.5:mobile?.54:.65)-anchor*dw,1.015-dw,shift-.015);
  const baseY=dh<1.03-top?(1+top-dh)*.5:clamp((mobile?.46:.49)+top*.5-fy*dh,1.015-dh,top-.015);
  // Low subjects (a departing boat, the needle or a pouch) must clear
  // the mobile action bar. The upper moon should clear the desktop header.
  const trim=tracking&&!isPure()?(mobile?-unit((fy-.5)*3.45)*.245:unit((.31-fy)*7)*navHeight/h*.84):0;
  let ry=mounted?.396-dh*.5+(.5-fy)*.048:baseY+trim*(1-scatter*.34);
  if(mobile&&poem.id===101){
   // Keep the small departing sail above the caption controls on short screens.
   const bottom=innerHeight<711?.584:.635;
   ry=lerp(ry,Math.min(ry,bottom-.77*dh),unit((fy-.5)*9))
  }
  const yaw=turnX*radian,pitch=turnY*radian;
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const cx=mounted?.5:lerp(clamp(rx+focus[0]*dw,.3,.83),mobile||isPure()?.5:.625,scatter);
  const cy0=mounted?.396:lerp(clamp(ry+focus[1]*dh,.23,.78),.50,scatter);
  const fit=1+(.52*Math.abs(sy)+.39*Math.abs(sp))*(mounted?.18:1)*(1-scatter);
  const tilt=unit((Math.hypot(sy,sp)-.045)/.285);
  const depthBlend=scatter*.74*(1-tilt*tilt*(3-2*tilt));
  return {mounted,depthBlend,rx,ry,dw,dh,cy,sy,cp,sp,cx,cy0,aspect,f:2.17+.16*aspect,
          elevation:lerp(.33,.65,scatter)*Math.min(1,dh),
          scale:fit*magnify*(1+zoom*(mounted?.24:.72)*(1-scatter))}
 }
 function sample(x,y){
  const u=clamp(x*210-.5,0,209),v=clamp(y*128-.5,0,127),i=Math.floor(u),j=Math.floor(v);
  const l=210*j+i,r=l+(i<209?1:0),d=j<127?210:0;
  const bilinear=field=>lerp(lerp(field[l],field[r],u-i),lerp(field[l+d],field[r+d],u-i),v-j)/255;
  return lerp(bilinear(softDepth),bilinear(depth),view.depthBlend)
 }
 function project(u,v,z=sample(u,v),lift=0){
  const {rx,ry,dw,dh,cy,sy,cp,sp,cx,cy0,aspect,f,elevation,scale}=view;
  const p=(z-.44)*elevation;
  const x=(rx+u*dw-cx)*aspect*(1-p/f),y=(ry+v*dh-cy0)*(1-p/f),z1=-sy*x+cy*(p+lift);
  const perspective=f/(f-sp*y-cp*z1)*scale;
  return [cx+(cy*x+sy*(p+lift))*perspective/aspect,cy0+(cp*y-sp*z1)*perspective]
 }
 function sampleGrains(){
  // One colour and depth lookup per seed, not per animation frame.
  const sw=288,sh=Math.round(sw*bitmap.height/bitmap.width);
  const tmp=document.createElement('canvas');tmp.width=sw;tmp.height=sh;
  const ctx=tmp.getContext('2d',{willReadFrequently:true});ctx.drawImage(bitmap,0,0,sw,sh);
  let rgba;
  try{rgba=ctx.getImageData(0,0,sw,sh).data}catch{return []}
  let points=[];
  for(let y=0;y<sh;y++)for(let x=0;x<sw;x++){
   let u=(x+rand())/sw,v=(y+rand())/sh,k=(y*sw+x)*4;
   let lum=(.26*rgba[k]+.63*rgba[k+1]+.11*rgba[k+2])/255;
   points.push({u,v,z:sample(u,v),tone:lum,seed:rand(),size:rand()})
  }
  return points
 }
 // Build the fallback tone from the same UVs as the colour image. This is
 // cached once per poem and is never read back during a drag or animation.
 function makeGold(){
  const img=document.createElement('canvas'),k=Math.min(1,1500/bitmap.width);
  img.width=Math.round(bitmap.width*k);img.height=Math.round(bitmap.height*k);
  const ctx=img.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(bitmap,0,0,img.width,img.height);
  let pixels;
  try{pixels=ctx.getImageData(0,0,img.width,img.height)}catch{return bitmap}
  const rgba=pixels.data;
  function step(a,b,x){let u=unit((x-a)/(b-a));return u*u*(3-2*u)}
  const palette=Array.from({length:256},(_,i)=>{
   let x=i/255;
   return [5,18,25].map((v,ch)=>{
    v=lerp(v,[22,79,80][ch],step(0,.37,x));
    v=lerp(v,[230,162,75][ch],step(.26,.68,x));
    return lerp(v,[255,234,171][ch],step(.62,.97,x))
   })
  });
  for(let i=0;i<rgba.length;i+=4){
   const tone=palette[Math.round(rgba[i]*.26+rgba[i+1]*.63+rgba[i+2]*.11)];
   for(let ch=0;ch<3;ch++)rgba[i+ch]=lerp(tone[ch],rgba[i+ch],.29)
  }
  ctx.putImageData(pixels,0,0);return img
 }
 // Feather the plate itself, so that its ends stay soft even when the
 // perspective camera tilts and a horizontal mask would cut across the art.
 function mountImage(src){
  const plate=document.createElement('canvas');plate.width=src.width;plate.height=src.height;
  const ctx=plate.getContext('2d');ctx.drawImage(src,0,0);
  ctx.globalCompositeOperation='destination-in';
  for(const [x,y,first,last] of [[0,plate.height,.057,.897],[plate.width,0,.023,.977]]){
   const fade=ctx.createLinearGradient(0,0,x,y);
   fade.addColorStop(0,'transparent');fade.addColorStop(first,'black');
   fade.addColorStop(last,'black');fade.addColorStop(1,'transparent');
   ctx.fillStyle=fade;ctx.fillRect(0,0,plate.width,plate.height)
  }
  ctx.globalCompositeOperation='destination-over';ctx.fillStyle='#0b2022';
  ctx.fillRect(0,0,plate.width,plate.height);return plate
 }
 function margins(){
  if(!wash){
   wash=document.createElement('canvas');wash.width=18;wash.height=2;
   const ctx=wash.getContext('2d');
   for(let i=0;i<2;i++)ctx.drawImage(bitmap,0,i*bitmap.height*.9,bitmap.width,bitmap.height*.1,0,i,18,1)
  }
  c.save();c.globalAlpha=.32;c.drawImage(wash,0,0,w,h);
  const silk=c.createLinearGradient(0,0,0,h);
  silk.addColorStop(0,'#05151b66');silk.addColorStop(.5,'#05151b00');silk.addColorStop(.88,'#05151bef');
  c.globalAlpha=1;c.fillStyle=silk;c.fillRect(0,0,w,h);c.restore()
 }
 function canvasRelief(){
  c.save();c.fillStyle='#06181d';c.fillRect(0,0,w,h);
  const {rx,ry,dw,dh,mounted,scale,cx,cy0}=view;
  if(mounted)margins();
  if(scatter>.01&&!goldInk)goldInk=makeGold();
  if(mounted&&!mountedInk)mountedInk=mountImage(bitmap);
  if(mounted&&goldInk&&!mountedGold)mountedGold=mountImage(goldInk);
  function stamp(x,y,dw,dh){
   if(scatter<.999)c.drawImage(mounted?mountedInk:bitmap,x,y,dw,dh);
   if(scatter>.01){
    c.globalAlpha=scatter;c.drawImage(mounted?mountedGold:goldInk,x,y,dw,dh);c.globalAlpha=1
   }
  }
  // Piecewise affine triangles rather than axis-aligned tiles. The geometry
  // and all interactive targets use the same pinhole projection as WebGL.
  const cols=34,rows=20,verts=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   const u=i/cols,v=j/rows,[x,y]=project(u,v);
   verts.push({x:x*w,y:y*h,u:u*bitmap.width,v:v*bitmap.height,z:sample(u,v)})
  }
  function triangle(a,b,d){
   let x=(a.x+b.x+d.x)/3,y=(a.y+b.y+d.y)/3;
   c.save();c.beginPath();
   for(const p of [a,b,d]){let n=1+.88/Math.max(1,Math.hypot(p.x-x,p.y-y));c.lineTo(x+(p.x-x)*n,y+(p.y-y)*n)}
   c.closePath();c.clip();
   c.translate(a.x,a.y);
   c.transform((b.x-a.x)/(b.u-a.u),(b.y-a.y)/(b.u-a.u),(d.x-a.x)/(d.v-a.v),(d.y-a.y)/(d.v-a.v),0,0);
   stamp(-a.u,-a.v,bitmap.width,bitmap.height);c.restore()
  }
  if(Math.abs(turnX)+Math.abs(turnY)<.05){
   c.imageSmoothingQuality='high';
   stamp(w*(cx+(rx-cx)*scale),h*(cy0+(ry-cy0)*scale),dw*w*scale,dh*h*scale)
  }
  else{
   let cells=[];
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    let a=j*(cols+1)+i,b=a+cols+1;
    cells.push([a,b,verts[a].z+verts[b+1].z])
   }
   cells.sort((a,b)=>a[2]-b[2]);
   for(let [a,b] of cells){triangle(verts[a],verts[a+1],verts[b]);triangle(verts[b+1],verts[b],verts[a+1])}
  }
  if(scatter>.01){
   if(!grains)grains=sampleGrains();
   c.globalAlpha=scatter*.045;c.fillRect(0,0,w,h);
   c.globalCompositeOperation='screen';
   const palette=['#124145','#287b76','#96622c','#e19238','#f0b75f','#ffde86','#fff3c2'];
   const size=clamp(w*dw/288*.55*view.scale,.92,1.68);
   for(const p of grains){
    if(p.tone<.11&&p.seed<.45)continue;
    const [x,y]=project(p.u,p.v,p.z,p.size>.9?p.seed*.12:0);
    if(x<0||x>1||y<0||y>1)continue;
    const r=size*(.34+p.size*.52);
    c.globalAlpha=scatter*(.048+.212*p.tone)*(.71+.29*Math.sin(clock+p.seed*63));
    c.fillStyle=palette[Math.min(6,Math.floor((p.tone+.11*p.seed)*7))];
    c.fillRect(x*w-r*.5,y*h-r*.5,r,r)
   }
  }
  if(!mounted&&ry+dh<.98){
   c.globalCompositeOperation='source-over';c.globalAlpha=1;
   const wash=c.createLinearGradient(0,(ry+dh*.86)*h,0,(ry+dh)*h);
   wash.addColorStop(0,'#06181d00');wash.addColorStop(1,'#06181d');
   c.fillStyle=wash;c.fillRect(0,0,w,h)
  }
  c.restore()
 }
 function relief(){
  view=camera();
  if(!gl){canvasRelief();return}
  const {rx,ry,dw,dh,cy,sy,cp,sp,cx,cy0,aspect,f,elevation,scale}=view;
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniform4f(sky.rect,rx,ry,dw,dh);gl.uniform4f(sky.axis,cy,sy,cp,sp);
  gl.uniform4f(sky.lens,aspect,f,elevation,scale);gl.uniform2f(sky.center,cx,cy0);
  gl.uniform1f(sky.t,clock);gl.uniform1f(sky.dust,scatter);gl.uniform1i(sky.mounted,view.mounted?1:0);
  gl.uniform1f(sky.reliefMix,view.depthBlend);
  gl.uniform2f(sky.uvPixels,surface.width*dw*scale,surface.height*dh*scale);
  gl.uniform1i(sky.card,record.hero?poem.id:0);gl.uniform1f(sky.water,weather.water||0);
  if(rx>0||ry>0||scatter>.01||Math.abs(turnX)+Math.abs(turnY)>2){
   gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(null);gl.uniform1i(sky.pass,2);
   gl.drawArrays(gl.TRIANGLES,0,3)
  }
  gl.bindVertexArray(vao);gl.uniform1i(sky.pass,0);gl.enable(gl.DEPTH_TEST);
  gl.drawElements(gl.TRIANGLES,209*127*6,gl.UNSIGNED_SHORT,0);
  if(scatter>.018){
   // Bound fragment and vertex load on low-power devices. Unbind the mesh
   // VAO so a procedural point draw never reads beyond its 26,880 vertices.
   const ratio=bitmap.width/bitmap.height,cap=w<760?342000:1080000;
   const nx=Math.round(Math.sqrt(clamp(surface.width*surface.height*dw*dh*.92,138000,cap)*quality*ratio));
   const ny=Math.round(nx/ratio);
   const px=Math.min(pixel*1.38,surface.width*dw*1.37/nx*scale);
   gl.bindVertexArray(null);gl.uniform1i(sky.pass,1);gl.uniform2i(sky.lattice,nx,ny);
   gl.uniform1f(sky.px,px);gl.uniform1f(sky.opacity,clamp(1.28-.37*Math.abs(sy),.67,1.28));
   gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_COLOR);
   gl.drawArrays(gl.POINTS,0,nx*ny);
   gl.disable(gl.BLEND);gl.depthMask(true)
  }
 }
 // UV camera marks follow the actual depicted object in each reading plate.
 // Each row corresponds to one line: u, v, amount of push, then light cues.
 const moments={
  4:[[.59,.50,.025,'beans'],[.46,.20,.14,'bloom'],[.585,.34,.23,'beans'],[.578,.725,.13,'pouch','beans']],
  6:[[.52,.40,.025,'mist'],[.395,.495,.07,'mist'],[.327,.24,.12,'sunbeam'],[.583,.685,.21,'moss','sunbeam']],
  7:[[.668,.45,.025,'bamboo'],[.535,.605,.17,'qin'],[.365,.46,.062,'bamboo'],[.505,.114,.078,'moonbeam','qin']],
  39:[[.685,.39,.03,'mist'],[.72,.56,.12,'petal'],[.526,.53,.18,'sail','water'],[.495,.434,.015,'water','mist']],
  40:[[.74,.24,.065,'mist'],[.49,.6,.04,'water'],[.36,.41,.122,'mist'],[.683,.725,.14,'rapids','water']],
  46:[[.64,.52,.03,'windowRain'],[.407,.47,.139,'windowRain','pool'],[.193,.454,.155,'candle'],[.47,.525,.032,'windowRain','candle']],
  68:[[.355,.285,.04,'mist'],[.44,.592,.135,'fisher','water'],[.409,.225,.18,'temple'],[.756,.676,.102,'cabin','water']],
  101:[[.65,.61,.03,'mist'],[.81,.68,.13,'water'],[.48,.49,.09,'mist'],[.79,.395,.07,'water'],[.81,.604,.18,'water'],[.74,.17,.04,'mist'],[.657,.74,.12,'water'],[.835,.735,.03,'water','mist']],
  294:[[.705,.42,.023,'dew'],[.505,.726,.13,'dew'],[.51,.48,.19,'beads'],[.20,.16,.095,'autumnMoon','beads']],
  313:[[.588,.455,.04,'thread'],[.55,.68,.13,'cloth'],[.53,.55,.23,'thread','lamp'],[.19,.56,.058,'pack'],[.504,.58,.07,'cloth'],[.74,.34,.095,'lamp']]
 };
 // Long poems hold one visual idea over a couplet. Between keyed verses
 // glide from one landmark to the next instead of resetting every four lines.
 function sequence(id,marks){
  const track=[];
  marks.forEach(([line,u,v,z,...keys],n)=>{
   if(n){
    const [prev,x,y,zoom,...last]=marks[n-1];
    for(let i=prev+1;i<line;i++){
     const k=(i-prev)/(line-prev);
     track.push([lerp(x,u,k),lerp(y,v,k),lerp(zoom,z,k),...(k<.5?last:keys)])
    }
   }
   track.push([u,v,z,...keys])
  });
  moments[id]=track
 }
 // Chang'an and the river towns. Point to the drape, peonies and cups in
 // these plates rather than supplying a second cast of foreground figures.
 sequence(258,[[1,.57,.37,.02,'willowLight'],[2,.804,.674,.12,'jar'],[3,.697,.692,.072],[4,.676,.795,.176,'jar'],[5,.737,.52,.113,'skiff'],[6,.663,.446,.01,'skiff']]);
 sequence(287,[[1,.793,.57,.046,'peony'],[2,.76,.756,.165,'peony'],[3,.48,.419,.074,'palace'],[4,.629,.392,.018,'palace']]);
 sequence(255,[[1,.676,.404,.058,'sunset'],[2,.82,.495,.112,'banner'],[3,.559,.337,.152,'sunset'],[4,.816,.394,.097,'banner'],[6,.578,.557,.132],[8,.611,.25,.021,'sunset'],[10,.756,.694,.123,'leaf'],[12,.436,.568,.017,'mist']]);
 sequence(256,[[1,.605,.43,.012,'mist'],[3,.855,.55,.135],[4,.718,.421,.067,'mist'],[6,.43,.32,.012,'mist'],[7,.54,.184,.044],[9,.55,.715,.126,'cascade'],[10,.677,.234,.069],[11,.745,.334,.182,'cascade'],[12,.658,.543,.144,'cascade'],[13,.558,.41,.062,'mist'],[15,.452,.163,.01],[17,.377,.52,.036,'mist'],[19,.606,.691,.163,'cascade'],[21,.725,.469,.041,'rainbow'],[23,.818,.68,.117],[25,.596,.652,.072,'rainbow'],[27,.798,.179,.142],[29,.578,.135,.014,'mist']]);
 // The Yellow River reading route includes the frontier and a mountain
 // banquet. The sunset, snow and moon are distinct scenes, not one channel.
 sequence(277,[[1,.572,.348,.023,'mist'],[2,.797,.326,.119,'watch'],[3,.833,.548,.152,'willowWind'],[4,.617,.624,.055,'caravan']]);
 sequence(59,[[1,.713,.47,.016,'mist','snow'],[2,.79,.746,.15,'snow'],[3,.704,.592,.087,'snow','mist'],[4,.536,.341,.017,'mist','snow']]);
 sequence(69,[[1,.669,.358,.017,'mist'],[2,.736,.751,.147,'cloak'],[3,.604,.565,.117,'water'],[4,.635,.118,.037,'moon']]);
 sequence(2,[[1,.653,.354,.017,'mist','water'],[2,.532,.698,.106,'water','mist'],[3,.726,.407,.074,'mist'],[4,.821,.292,.124,'water']]);
 sequence(203,[[1,.66,.314,.034,'mist'],[2,.599,.255,.127,'cloudbreak'],[3,.855,.264,.16,'mist'],[4,.667,.413,.071,'cloudbreak'],[5,.439,.418,.038,'mist'],[6,.814,.659,.109],[7,.88,.578,.162],[8,.63,.332,.014,'cloudbreak']]);
 sequence(263,[[1,.616,.342,.034],[2,.773,.186,.121],[3,.43,.384,.044,'mist'],[4,.631,.511,.024],[6,.806,.396,.083,'sunsetFord'],[8,.731,.483,.023],[10,.668,.622,.103],[12,.498,.239,.037,'mist'],[13,.492,.745,.159,'water'],[14,.703,.656,.169,'water'],[16,.814,.562,.068],[17,.745,.398,.11,'sunsetFord'],[18,.629,.531,.012,'water']]);
 sequence(293,[[1,.51,.416,.01,'mist'],[2,.38,.568,.079,'mist'],[4,.648,.324,.021,'banquetMoon'],[5,.732,.58,.067,'cups'],[6,.686,.152,.123,'banquetMoon'],[8,.595,.439,.022],[10,.745,.659,.135,'cups'],[12,.787,.603,.112,'cups'],[14,.706,.63,.173,'cups'],[16,.723,.56,.058,'feastLight'],[18,.589,.632,.115],[19,.383,.427,.062,'mist'],[20,.614,.573,.019,'cups'],[22,.716,.664,.138,'feastLight'],[24,.757,.591,.165,'cups'],[26,.81,.436,.089,'feastLight'],[27,.669,.649,.172,'cups'],[28,.654,.386,.012,'banquetMoon']]);
 // Du Fu. The tree, oriole, unopened letter, deserted city and boat carry
 // the narrative. Do not animate additional figures over these subjects.
 sequence(227,[[1,.672,.335,.016,'mist'],[2,.421,.437,.047,'mist'],[3,.58,.276,.124,'summit'],[4,.517,.216,.149,'summit'],[5,.479,.533,.085,'mist'],[6,.631,.387,.048,'bird'],[7,.794,.154,.173,'summit'],[8,.584,.335,.004,'mist']]);
 sequence(117,[[1,.702,.445,.036,'mist'],[2,.503,.655,.084],[3,.82,.744,.176,'petal'],[4,.454,.206,.119],[5,.579,.41,.043,'mist'],[6,.81,.485,.166],[7,.75,.564,.095],[8,.616,.476,.024,'mist']]);
 sequence(114,[[1,.714,.315,.053,'watchLight'],[2,.475,.375,.043,'mist'],[3,.55,.55,.094],[4,.662,.151,.156,'homeMoon'],[5,.491,.616,.044,'mist'],[6,.686,.625,.103,'letterLamp'],[7,.7,.793,.181,'letterLamp'],[8,.673,.377,.018,'watchLight']]);
 sequence(192,[[1,.738,.477,.011],[2,.393,.377,.071],[3,.588,.734,.15,'grass'],[4,.861,.234,.169,'oriole'],[5,.765,.614,.094],[6,.715,.522,.133,'grass'],[7,.629,.406,.067],[8,.492,.611,.025,'grass']]);
 sequence(189,[[1,.679,.468,.02,'homeSun'],[2,.639,.711,.105],[3,.421,.446,.055],[4,.358,.727,.164,'scroll'],[5,.663,.347,.038,'homeSun'],[6,.726,.542,.113],[7,.659,.322,.09],[8,.755,.391,.024,'homeSun']]);
 sequence(190,[[1,.642,.296,.028,'mist'],[2,.611,.48,.098,'water'],[3,.822,.439,.13,'leaf'],[4,.517,.663,.113,'water'],[5,.5,.735,.179,'water'],[6,.767,.67,.106,'leaf'],[7,.661,.569,.071,'mist'],[8,.571,.519,.012,'water']]);
 sequence(109,[[1,.466,.586,.027,'water'],[2,.804,.294,.149],[3,.563,.512,.043,'mist'],[4,.541,.632,.097,'water'],[5,.584,.543,.068],[6,.638,.751,.184,'water'],[7,.464,.388,.061,'mist'],[8,.76,.333,.036]]);
 sequence(49,[[1,.485,.468,.022,'house'],[2,.857,.638,.158,'pipa'],[3,.62,.484,.061,'bridge'],[4,.758,.589,.037,'petal','pipa']]);
 // Local highlights stay on the pictured prop. UV coordinates are measured
 // against the uncropped original so the light also tracks a portrait crop.
 const lights={
  258:{willowLight:[.625,.251,.14],jar:[.869,.59,.127],skiff:[.747,.534,.07]},
  287:{peony:[.773,.788,.17,'#ffb799'],palace:[.524,.277,.185]},
  255:{sunset:[.713,.431,.151],banner:[.814,.348,.111]},
  256:{cascade:[.661,.488,.233,'#c6f5ff'],rainbow:[.602,.656,.154,'#ffe4bc']},
  277:{watch:[.78,.293,.111],willowWind:[.857,.534,.17],caravan:[.582,.687,.086]},
  69:{cloak:[.667,.777,.12,'#d4937c']},
  203:{cloudbreak:[.551,.161,.216,'#fff6d2']},
  263:{sunsetFord:[.804,.373,.16]},
  293:{banquetMoon:[.677,.152,.15,'#fff5d2'],cups:[.669,.651,.084],feastLight:[.919,.254,.134]},
  227:{summit:[.51,.21,.18]},
  114:{watchLight:[.715,.254,.06],homeMoon:[.662,.157,.17,'#deebff'],letterLamp:[.778,.601,.143]},
  192:{grass:[.612,.785,.186,'#fff6ac'],oriole:[.896,.192,.082]},
  189:{homeSun:[.703,.319,.286,'#fffadc'],scroll:[.393,.719,.158]},
  49:{house:[.32,.49,.115],pipa:[.883,.719,.093],bridge:[.676,.546,.096]}
 };
 // For unmarked plates, keep the chosen centre and make small excursions
 // suggested by the poem. Never treat a word match as a surveyed location.
 function verseFocus(p,i){
  const [u,v]=record.focalUV||[.61,.5],line=p.lines[i]||'';
  if(!i)return [u,v,.023];
  let x=0,y=0,z=0;
  if(/[遥远阔尽望去千里]/.test(line)){x=-.068;y=-.057;z=.019}
  else if(/[月星日天峰高空云霞鸟燕雁]/.test(line)){x=.032;y=-.122;z=.076}
  else if(/[舟帆渡水岸溪江湖潭浪流]/.test(line)){x=.044;y=.102;z=.095}
  else if(/[衣书信琴杯灯烛手箫镜酒]/.test(line)){x=-.033;y=.059;z=.118}
  else if(/[梦愁心忆思人君离别]/.test(line)){x=.023;y=-.014;z=.083}
  else{x=i%2?.031:-.036;y=.021;z=.042}
  const breathe=.014*Math.sin((i+1)*1.53);
  return [clamp(u+x+breathe,.22,.81),clamp(v+y,.21,.74),z+breathe]
 }
 // Project effects from coordinates on the same relief as the ink. In
 // particular, the rain stays behind the window and light follows the needle.
 function accents(){
  if(!moments[poem.id]||scatter>.98)return;
  const t=clock,d=Math.min(h,w)*view.scale*view.dh;
  const active=key=>(weather[key]||0)*(1-scatter);
  const pulse=(n,s=1)=>.55+.45*Math.sin(n+t*s);
  c.save();c.globalCompositeOperation='lighter';
  function glow(u,v,size,opacity,tint='#ffcb73'){
   if(opacity<.009)return;
   const [sx,sy]=project(u,v),x=sx*w,y=sy*h,r=Math.max(1.2,size*d);
   if(x<-r||x>w+r||y<-r||y>h+r)return;
   const g=c.createRadialGradient(x,y,0,x,y,r);
   g.addColorStop(0,tint);g.addColorStop(.37,tint+'67');g.addColorStop(1,tint+'00');
   c.fillStyle=g;c.globalAlpha=unit(opacity);c.fillRect(x-r,y-r,r*2,r*2)
  }
  function gleam(key,points,color,size=.022){
   const level=active(key);if(level<.01)return;
   points.forEach(([x,y],i)=>glow(x,y,size,level*Math.pow(pulse(5.42*i,2.15),3)*.78,color))
  }
  function light(key,x,y,r,color='#ffd17f'){
   glow(x,y,r,active(key)*(.17+.13*pulse(1.7,2.6)+.065*pulse(3.6,7.4)),color)
  }
  const local=lights[poem.id];
  if(local)for(const key in local)light(key,...local[key]);
  if(poem.id===294){
   gleam('dew',[[.236,.793],[.257,.815],[.363,.844],[.279,.925],[.48,.91],[.403,.866]],'#bcf9ff');
   gleam('beads',[[.42,.31],[.506,.158],[.547,.387],[.523,.65],[.442,.52],[.462,.814],[.403,.604],[.48,.39]],'#ffe7b3',.028);
   light('autumnMoon',.20,.16,.19,'#b0dbff')
  }else if(poem.id===4){
   gleam('beans',[[.506,.103],[.54,.164],[.506,.24],[.536,.304],[.548,.474],[.527,.637],[.603,.564]],'#ffba7a');
   light('bloom',.417,.141,.118,'#ffcab2');gleam('pouch',[[.589,.808],[.625,.80],[.46,.825]],'#ffcf92')
  }else if(poem.id===7){
   const u=wrap(t*.35,1);
   glow(.46+.336*u,.566+.058*u,.033,active('qin')*Math.sin(Math.PI*u)*.64,'#fbeebd');
   light('moonbeam',.36,.091,.20,'#b7e5ff');gleam('bamboo',[[.187,.23],[.29,.6],[.418,.275],[.56,.176]],'#d4ffa6',.012)
  }else if(poem.id===46){
   const wet=active('windowRain');
   if(wet>.012){
    c.strokeStyle='#c5ecff';c.lineWidth=clamp(d/745,.65,1.6);
    for(const p of particles.slice(0,82)){
     const x=.243+p.u*.356,y=.015+wrap(t*(.51+.32*p.z)+p.v,.574);
     const [a,b]=project(x,y),[f,g]=project(x-.001,y+.018*p.z+.013);
     c.globalAlpha=wet*(.08+.32*p.z);c.beginPath();c.moveTo(a*w,b*h);c.lineTo(f*w,g*h);c.stroke()
    }
   }
   light('candle',.194,.467,.156);
   gleam('pool',[[.31,.552],[.439,.615],[.392,.538],[.497,.592]],'#ace3ff',.021)
  }else if(poem.id===68){
   for(const x of [.061,.107,.277,.357,.544,.65])glow(x,.64,.069,active('fisher')*(.15+.28*pulse(x*25,3.2)));
   light('cabin',.736,.644,.114);light('temple',.415,.181,.16)
  }else if(poem.id===313){
   const u=wrap(t*.42,1);
   glow(.505+.105*u,.429+.205*u,.019,active('thread')*.83*Math.sin(Math.PI*u),'#fff6de');
   light('lamp',.94,.58,.19);light('cloth',.562,.666,.185);light('pack',.163,.439,.172)
  }else if(poem.id===6){
   light('sunbeam',.33,.207,.23);light('moss',.56,.664,.18,'#f6ee97')
  }else if(poem.id===39)light('sail',.526,.535,.08,'#fff8c3');
  else if(poem.id===40)gleam('rapids',[[.442,.871],[.59,.83],[.286,.937],[.696,.788]],'#d5fcff',.046);
  c.restore()
 }
 function floaters(){
  const t=clock;
  c.save();
  function pos(p,k,u,v){
   let depth=1.8-1.23*p.z,sz=1.15/depth;
   let x=wrap(u+turnX*.85/depth+55,w+110)-55,y=wrap(v+turnY*.80/depth+55,h+110)-55;
   return [x,y,sz]
  }
  const weatherTypes=['snow','rain','petal','leaf','bird','song','mist','moon'];
  for(let kind of weatherTypes){
   let power=(weather[kind]||0)*(1-scatter);
   if(power<.016)continue;
   if(kind==='bird'){
    if([18,20].includes(poem.id))continue;
    c.fillStyle='#172a29';c.globalAlpha=.67*power;
    for(let i=0;i<6;i++){
     let x=w*(.35+wrap(t*.026+i*.022+.05, .73)),y=h*(.23+.03*Math.sin(t*.44+i*.2)+.012*i);
     c.save();c.translate(x,y);let n=1-i*.08;c.scale(n,n);c.rotate(-.2);
     let dy=6*Math.cos(t*4+i*1.22);c.beginPath();c.moveTo(-12,dy);c.quadraticCurveTo(-5,dy*.7-4,0,0);c.quadraticCurveTo(6,dy*.7-4,12,dy);c.quadraticCurveTo(5,dy*.7-2,0,2);c.quadraticCurveTo(-5,dy*.7-2,-12,dy);c.fill();c.restore()
    }continue
   }
   if(kind==='song'){
    for(let j=0;j<3;j++){let phase=wrap(t*.38+j/3,1);c.strokeStyle='#ffda91';c.globalAlpha=(1-phase)*power*.68;c.beginPath();c.ellipse(.712*w,h*.58,phase*w*.14,phase*h*.028,0,0,TAU);c.stroke()}continue
   }
   if(kind==='mist'){
    for(let j=0;j<7;j++){
     const p=particles[j],x=wrap(p.u*w+t*8*(1+p.z),w*1.56)-.28*w,y=h*(.4+p.v*.36);
     c.save();c.translate(x,y);c.scale(w*.22,h*(.03+p.z*.05));c.globalAlpha=.24*power;
     const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'#fff4d8');g.addColorStop(1,'#fff4d800');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
    }continue
   }
   let isRain=kind==='rain',isSnow=kind==='snow',isMoon=kind==='moon';
   for(let i=0;i<(isRain?390:isSnow?265:isMoon?76:42);i++){
    const p=particles[i],vel=isRain?430:isSnow?38:isMoon?-9:32;
    let [x,y,scale]=pos(p,kind,p.u*(w+110)+t*(isRain?-90:isMoon?5:18)*(p.z+.4)+Math.sin(t*.93+p.a)*(isRain?0:23),p.v*(h+110)+t*vel*(.49+p.z));
    c.globalAlpha=unit(power*(.26+.67*p.z)*(.71+.3*Math.sin(p.a+t)));
    if(isRain){c.strokeStyle='#e9faff';c.lineWidth=scale*.93;c.beginPath();c.moveTo(x,y);c.lineTo(x-3*scale,y+14*scale);c.stroke()}
    else if(isMoon||isSnow){
     c.fillStyle=isSnow?'#ffffff':'#fcf5ad';c.beginPath();c.arc(x,y,(.6+p.z*1.6)*scale,0,TAU);c.fill()
    }else{
     c.save();c.translate(x,y);c.rotate(t*.8+p.a+Math.sin(p.a+t*.9));c.scale(scale*.86,scale*(.3+.7*Math.cos(p.a+t*1.35)));
     c.fillStyle=kind==='leaf'?(p.u>.5?'#dd8630':'#ecc462'):(p.u>.5?'#ffe3d9':'#ffafa9');
     c.beginPath();c.moveTo(-7,0);c.bezierCurveTo(-2,-7,7,-6,8,0);c.bezierCurveTo(5,4,-4,6,-7,0);c.fill();c.restore()
    }
   }
  }
  c.globalCompositeOperation='lighter';
  for(let p of motes){
   const [x,y,s]=pos(p,0,p.u*(w+110)+Math.sin(t*.51+p.a)*32+(p.v*17+3)*t,p.v*(h+110)-t*(6+11*p.z)+10*Math.cos(t*.48+p.a));
   let a=(.27+.72*Math.pow(Math.max(0,Math.sin(t*.8+p.a)),2))*unit(x/w*2.2);
   c.globalAlpha=a*.83;c.fillStyle='#ffca6b';let r=.56*s+.65*p.z;
   c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
   if(p.z>.6){
    let g=c.createRadialGradient(x,y,.15,x,y,r*5);g.addColorStop(0,'#ffbc43c5');g.addColorStop(1,'#ffad1600');c.fillStyle=g;c.fillRect(x-r*5,y-r*5,10*r,10*r)
   }
  }
  c.restore()
 }
 function paint(){
  if(!bitmap||!w||!h)return;
  c.clearRect(0,0,w,h);relief();
  // WebKit can keep presenting the previous WebGL layer (or an empty one)
  // after the reader switches to full-height art. Composite before discard.
  if(gl&&mergeLayers)c.drawImage(surface,0,0,w,h);
  accents();floaters();renderControls();
  if(skyPins)skyPins(project)
 }
 const controls=document.createElement('span');
 controls.className='orbitTools';
 controls.setAttribute('role','group');
 controls.setAttribute('aria-label','画面视角，拖动旋转，双指缩放，双击复位');
 const meter=document.createElement('span');
 meter.setAttribute('aria-hidden','true');meter.className='orbitMeter';controls.append(meter);
 function control(key,label,mark,fn){
  const button=document.createElement('button');button.type='button';button.id='orbit'+key;
  button.title=label;button.setAttribute('aria-label',label);button.textContent=mark;
  button.addEventListener('click',fn);controls.append(button);return button
 }
 const smaller=control('Out','拉远画面','−',()=>scaleBy(1/1.2));
 const reset=control('Reset','画面视角复位','复位',()=>resetView());
 const larger=control('In','拉近画面','＋',()=>scaleBy(1.2));
 document.getElementById('sceneButtons').prepend(controls);
 const isPure=()=>document.body.classList.contains('pure');
 const minScale=()=>mode?(isPure()&&w<h?.47:.68):1;
 function renderControls(){
  const msg=Math.round(turnX)+'° · '+Math.round(magnify*100)+'%';
  if(msg!==meter.textContent)meter.textContent=msg;
  smaller.disabled=desiredScale<=minScale()+.001;larger.disabled=desiredScale>=2.69
 }
 function engage(){
  if(!manual){manual=true;aimX=turnX;aimY=turnY}
  document.body.classList.add('turned')
 }
 function scaleBy(factor){
  engage();desiredScale=clamp(desiredScale*factor,minScale(),2.7);wake()
 }
 function orbit(x,y){
  engage();
  const halfX=mode?66:22,halfY=mode?39:13;
  aimX=clamp(aimX+x,-halfX,halfX);aimY=clamp(aimY+y,-halfY,halfY);wake()
 }
 function resetView(instant=false){
  aimX=aimY=0;desiredScale=1;manual=false;
  if(instant||!auto){turnX=turnY=0;magnify=1}
  document.body.classList.remove('turned','orbitDrag');
  touches.clear();wake()
 }
 function targetable(e){
  if(main.inert||!record||e.target.closest('button,input,header,footer,#reading,#sceneButtons,#markers'))return false;
  const r=air.getBoundingClientRect();
  return e.clientY>=r.top&&e.clientY<=r.bottom
 }
 let tap=null;
 const span=()=>{
  const [a,b]=touches.values();return b?Math.hypot(a.x-b.x,a.y-b.y):0
 };
 main.addEventListener('pointerdown',e=>{
  if(e.button!==0||touches.size>=2||!targetable(e))return;
  touches.set(e.pointerId,{x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,time:e.timeStamp,drag:false});
  if(touches.size===2){tap=null;for(const t of touches.values())t.drag=true}
  if(main.hasPointerCapture(e.pointerId)||e.isTrusted)main.setPointerCapture(e.pointerId)
 });
 main.addEventListener('pointermove',e=>{
  const pt=touches.get(e.pointerId);if(!pt)return;
  if(!pt.drag&&Math.hypot(e.clientX-pt.startX,e.clientY-pt.startY)<3)return;
  pt.drag=true;document.body.classList.add('orbitDrag');
  const dx=e.clientX-pt.x,dy=e.clientY-pt.y,oldSpan=span();pt.x=e.clientX;pt.y=e.clientY;
  if(touches.size===2){if(oldSpan>12)scaleBy(span()/oldSpan);return}
  orbit(dx*(mode?116:46)/Math.min(w,960),-dy*(mode?82:32)/Math.min(h,730))
 });
 function release(e){
  const pt=touches.get(e.pointerId);if(!pt)return;
  touches.delete(e.pointerId);
  if(!touches.size)document.body.classList.remove('orbitDrag');
  if(e.type==='pointerup'&&!pt.drag&&e.timeStamp-pt.time<350){
   if(tap&&e.timeStamp-tap.time<355&&Math.hypot(tap.x-pt.x,tap.y-pt.y)<26){tap=null;resetView()}
   else tap=pt
  }else tap=null
 }
 for(const key of ['pointerup','lostpointercapture','pointercancel'])main.addEventListener(key,release);
 main.addEventListener('wheel',e=>{
  if(e.ctrlKey||e.metaKey||!targetable(e))return;
  e.preventDefault();scaleBy(Math.exp(-clamp(e.deltaY*(e.deltaMode?16:1)*.0016,-.36,.36)))
 },{passive:false});
 document.addEventListener('keydown',e=>{
  if(main.inert||(!mode&&!isPure()&&!manual)||e.ctrlKey||e.altKey||e.metaKey||e.target.matches('input,textarea,select'))return;
  const action={a:()=>orbit(-7,0),d:()=>orbit(7,0),w:()=>orbit(0,5),s:()=>orbit(0,-5),
    '+':()=>scaleBy(1.2),'=':()=>scaleBy(1.2),'-':()=>scaleBy(1/1.2),'0':()=>resetView()}[e.key.toLowerCase()];
  if(action){e.preventDefault();action()}
 });
 let skyPins,late=0;
 const visible=()=>!document.hidden&&(!main.inert||document.getElementById('drawer')?.matches('.open.dockSettings'));
 function loop(now){
  frame=0;
  if(!visible()||!record)return;
  if(now-prev<(gl?23:49)){wake();return}
  // Select a sparser lattice only after sustained slow frames, avoiding
  // flicker during the opening transition or while a tab is out of focus.
  const elapsed=now-prev;
  if(auto&&gl&&mode&&scatter>.98&&elapsed<240){
   late=clamp(late+(elapsed>58?1:-1),0,14);
   if(late===14&&quality>.40){quality=Math.max(.40,quality*.72);late=0}
  }
  let dt=Math.min(.07,Math.max(.002,elapsed*.001));prev=now;
  if(auto)clock+=dt;
  const move=auto?1-Math.exp(-dt*5):1,slow=auto?1-Math.exp(-dt*1.25):1;
  const follow=auto?(manual||touches.size?1-Math.exp(-dt*18):move):1;
  const sway=auto&&!manual?(mode?1:.12):0;
  const sweep=18*Math.sin(Math.PI*scatter)**2;
  turnX=lerp(turnX,aimX+sway*(sweep+5*Math.sin(clock*.44)),follow);
  turnY=lerp(turnY,aimY+sway*2.8*Math.sin(clock*.31),follow);
  magnify=lerp(magnify,desiredScale,follow);
  scatter=lerp(scatter,mode,move);
  if(Math.abs(scatter-mode)<.001)scatter=mode;
  for(let k of new Set([...Object.keys(weather),...Object.keys(goals)]))weather[k]=lerp(weather[k]||0,goals[k]||0,move);
  zoom=lerp(zoom,manual?0:zoomTo+(auto?.005*Math.sin(clock*.61):0),slow);
  if(!manual)for(let j=0;j<2;j++)focus[j]=lerp(focus[j],target[j],slow);
  paint();
  if(auto)wake()
 }
 function wake(){if(!frame&&visible())frame=requestAnimationFrame(loop)}
 function pointer(x,y){
  if(!auto||manual||touches.size)return;
  aimX=x*(mode?15:1.65);aimY=-y*(mode?8:1.15);wake()
 }
 function setMode(n){
  mode=Number(!!n);resetView();
  if(!mode)document.getElementById('message')?.classList.remove('on')
 }
 // A drawer temporarily makes the theatre inert. Resume rendering on return.
 new MutationObserver(wake).observe(main,{attributes:true,attributeFilter:['inert']});
 new MutationObserver(()=>{
  if(desiredScale<minScale())desiredScale=minScale();wake()
 }).observe(document.body,{attributes:true,attributeFilter:['class']});
 function cue(index,scene,place){
  if(!poem)return;
  let p=poem,keys=p.fx[index].slice(),k=index%4;
  if(p.id===18)keys=[['sun','mist'],['bird','petal'],['rain','mist'],['petal']][k];
  if(!moments[p.id]){
   const verse=p.lines.join('');
   if(!/[鸟雀燕雁鸥鹤鹭乌鸦鸿莺]/.test(verse))keys=keys.filter(k=>k!=='bird');
   if(!/[江河舟岸水溪浪海帆潭湖池浦]/.test(verse))keys=keys.filter(k=>k!=='water');
   if(!/[雪霜]/.test(verse)||/似雪|暮成雪/.test(verse))keys=keys.filter(k=>k!=='snow')
  }
  if(p.id===20)keys=['snow','mist','water'];
  if(p.id===89)keys=[['mist','water'],['mist','leaf'],['moon','mist'],['water','moon'],['leaf','water'],['water','mist'],['petal'],['moon','mist']][index%8];
  if(p.id===11)keys=['moon','mist'];
  if(scene&&p.scenes.includes(scene))keys.push(({'雨后':'mist','赏月':'moon','听雨':'rain','春日':'petal','泛舟':'water','风雪':'snow','听音':'song'})[scene]);
  if(place&&p.places.includes(place))keys.push(({'山林':'mist','江湖':'water','田园':'leaf'})[place]);
  if(record?.indoor&&p.id!==18)keys=keys.filter(k=>k==='moon'||k==='song');
  const shot=moments[p.id]?.[index];
  if(shot)keys=shot.slice(3);
  goals={};keys.filter(Boolean).forEach((k,j)=>{if(!goals[k])goals[k]=j===0?1:j===1?.70:.50});
  let points={2:[[.57,.31],[.52,.7],[.72,.41],[.87,.30]],18:[[.7,.2],[.72,.5],[.57,.6],[.8,.7]],20:[[.53,.28],[.77,.34],[.72,.6],[.63,.67]],11:[[.68,.7],[.65,.83],[.65,.19],[.78,.49]],89:[[.54,.38],[.68,.34],[.72,.13],[.67,.71],[.85,.5],[.92,.63],[.77,.73],[.68,.44]]};
  target=points[p.id]?.[index]||record?.focalUV||[.54+.31*Math.abs(Math.sin(p.id+index*2.1)),.26+.39*(keys.includes('water')?.94:Math.abs(Math.sin(p.id*index+index)))];
  const mark=shot||(!points[p.id]?verseFocus(p,index):null);
  if(mark)target=mark.slice(0,2);
  zoomTo=shot?.[2]??(auto?(mark?.[2]??[.024,.092,.058,.12][k]):0);
  if(!auto)weather={...goals};
  wake()
 }
 async function show(item,p,onPins){
  const key=item.id+'-'+performance.now();lastKey=key;
  let image=await decodeScene(item);
  let map=await createImageBitmap(image);
  if(key!==lastKey){map.close();return false}
  if(bitmap)bitmap.close();
  bitmap=map;record=item;poem=p;skyPins=onPins;clock=0;
  if(!item.depth)item.depth=Uint8Array.from(atob(item.z),s=>s.charCodeAt(0));
  depth=item.depth;softDepth=turnField(depth);grains=goldInk=wash=mountedInk=mountedGold=null;late=0;resetView(true);upload();
  rng=p.id*707;let particle=()=>({u:rand(),v:rand(),z:rand(),a:rand()*TAU});
  particles=Array.from({length:400},particle);motes=Array.from({length:w>820?157:82},particle);
  cue(0);weather={...goals};focus=target.slice();zoom=0;paint();wake();return true
 }
 function motion(value){
  auto=value;if(!auto){zoomTo=zoom=0;resetView(true);weather={...goals}}wake()
 }
 document.addEventListener('visibilitychange',wake);
 sizing();
 return {show,cue,setMode,pointer,motion,paint,resetView,get view(){return{yaw:turnX,pitch:turnY,scale:magnify,gold:scatter,detail:quality}},get gl(){return !!gl},get active(){return auto},get id(){return poem?.id},get mode(){return mode}}
}
