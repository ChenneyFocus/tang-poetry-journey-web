/* 大唐诗路 · 经纬网地势与行迹。无外链，无外部绘图库。 */
(function () {
  'use strict';

  const clamp = (x, a, b) => Math.max(a, Math.min(x, b));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const radians = d => d * Math.PI / 180;
  // Keep a continuous yaw for gestures and take the shorter arc to any preset.
  const heading = d => ((d+180)%360+360)%360-180;
  const paper = [239, 229, 199];
  const palette = [
    [0, 237, 217, 168], [100, 219, 206, 150], [280, 161, 180, 127],
    [600, 85, 151, 122], [1150, 42, 125, 116], [1900, 25, 93, 101],
    [2700, 58, 115, 115], [3900, 101, 152, 138], [4600, 166, 186, 158],
    [5400, 244, 238, 217]
  ];
  const icons = {
    reset: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
    plus: '<path d="M5 12h14M12 5v14"/>',
    minus: '<path d="M5 12h14"/>'
  };
  function make(parent, tag, cls) {
    const el = document.createElement(tag);
    el.className = 'terrain-' + cls;
    parent.appendChild(el);
    return el;
  }

  // Route overviews face north. Elevations are exaggerated for regional scale.
  // The same surface heights and baked skylight drive WebGL, 2D and label positions.
  function relief(data) {
    const {width: w, height: h, west, east, north, south, values} = data;
    const dx = (east - west) / (w - 1), dy = (north - south) / (h - 1);
    const z = new Float32Array(values.length);
    const color = new Uint8ClampedArray(values.length * 4);
    const normals = new Float32Array(values.length * 3);
    for (let i = 0; i < z.length; i++) {
      z[i] = Math.pow(Math.max(0, values[i]) / 1000, 0.82) * 0.51;
    }
    const height = (x,y) => z[clamp(y,0,h-1)*w+clamp(x,0,w-1)];
    function at(lon,lat) {
      const x = clamp((lon-west)/dx,0,w-1), y = clamp((north-lat)/dy,0,h-1);
      const a = Math.floor(x), b = Math.floor(y);
      const u=x-a,v=y-b;
      // Same diagonal and barycentric interpolation as the two GPU triangles per cell.
      if(u+v<=1)return (1-u-v)*height(a,b)+u*height(a+1,b)+v*height(a,b+1);
      return (u+v-1)*height(a+1,b+1)+(1-u)*height(a,b+1)+(1-v)*height(a+1,b);
    }
    for (let y=0; y<h; ++y) {
      for (let x=0; x<w; ++x) {
        const i=y*w+x, e=values[i], sea=e < 0;
        const u = (height(x+1,y)-height(x-1,y))/(2*dx);
        const v = (height(x,y+1)-height(x,y-1))/(2*dy);
        const length=Math.hypot(u/.84,v,1);
        normals[3*i]=-u/.84/length;
        normals[3*i+1]=v/length;
        normals[3*i+2]=sea?-1:1/length;
        const light=(.6*u/.84+.48*v+.64)/length;
        let horizon=0;
        for(let s=1;s<=16;s++) {
          horizon=Math.max(horizon,height(x-s,y-Math.round(.75*s))-z[i]-0.093*s);
        }
        const ao = Math.max(0, (height(x-2,y)+height(x+2,y)+height(x,y-2)+height(x,y+2))*.25-z[i]);
        const shade=(light-.64)*.5 - Math.min(.23,horizon*.39) - Math.min(.15,ao*.65);
        const edge=smooth(Math.min(x,w-1-x,y,h-1-y)/11);
        let a=palette[0], b=palette[1];
        for (let k=1;k<palette.length-1 && e>palette[k][0];k++) { a=palette[k]; b=palette[k+1]; }
        const t=clamp((e-a[0])/(b[0]-a[0]),0,1);
        const coast=sea && [i-1,i+1,i-w,i+w].some(j=>values[j]>=0);
        for(let j=0;j<3;j++) {
          let c=mix(a[j+1],b[j+1],t);
          if (sea) {
            c=coast ? [179,205,183][j] : [114,171,165][j] + Math.sin(x*.16+y*.42)*2;
          } else if(shade>0) {
            c=mix(c,[255,250,208][j],shade*1.9);
          } else {
            c=mix(c,[11,50,63][j],Math.min(.79,-shade*.92));
          }
          color[i*4+j]=mix(paper[j],c,edge);
        }
        color[i*4+3]=255;
      }
    }
    return {w,h,dx,dy,z,color,at,normals};
  }

  function gpu(canvas, data, mesh, lost) {
    const gl = canvas.getContext('webgl',{alpha:false, antialias:true, preserveDrawingBuffer:false});
    if(!gl) return null;
    const program=gl.createProgram();
    function shader(type, code) {
      const s=gl.createShader(type);
      gl.shaderSource(s,code);
      gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(program,s);
      gl.deleteShader(s);
    }
    shader(gl.VERTEX_SHADER, `
      attribute vec3 point;
      attribute vec3 paint;
      attribute vec3 normal;
      uniform vec3 center;
      uniform vec3 scale;
      uniform vec4 axis;
      varying vec3 pigment;
      varying vec3 terrain;
      varying vec3 slope;
      varying float horizon;
      void main(){
        vec3 p=(point-center)*vec3(.84,1.,1.);
        vec2 plane=vec2(axis.x*p.x-axis.y*p.y,axis.y*p.x+axis.x*p.y);
        float depth=(plane.y*axis.w-p.z*axis.z)/scale.z;
        float rise=plane.y*axis.z+p.z*axis.w;
        gl_Position=vec4(plane.x*scale.x, rise*scale.y, .4*depth, 1.+depth);
        terrain=point; pigment=paint; slope=normal; horizon=depth;
      }`);
    shader(gl.FRAGMENT_SHADER, `
      precision mediump float;
      varying vec3 pigment;
      varying vec3 terrain;
      varying vec3 slope;
      varying float horizon;
      float grain(vec2 q){
        vec3 a=fract(vec3(q.xyx)*vec3(.1241,.1337,.1452));
        a+=dot(a,a.yzx+3.77);
        return fract((a.x+a.z)*a.y);
      }
      void main(){
        vec2 p=gl_FragCoord.xy;
        float fiber=grain(floor(p*vec2(.8,1.))) - .5;
        float brush=sin(terrain.z*109.+fiber*2.)*smoothstep(.14,.92,terrain.z);
        vec3 color=pigment+vec3(fiber*.036+brush*.011);
        if(slope.z<-.5) {
          float waves=sin(terrain.y*40.+sin(terrain.x*6.)*1.2+fiber);
          color+=vec3(.065,.075,.05)*smoothstep(.84,1.,waves);
        } else {
          vec3 n=normalize(slope);
          // A fixed north-west sun keeps the lee side stable while the lens orbits.
          float sun=dot(n,vec3(-.62,.40,.674));
          float ridge=smoothstep(.56,.94,sun)*smoothstep(.12,.96,terrain.z);
          color+=vec3(.165,.114,.044)*ridge;
          color=mix(color,vec3(.038,.171,.206),.26*(1.-smoothstep(-.70,.28,sun)));
          float ink=1.-smoothstep(.018,.070,abs(fract(terrain.z*4.5)-.5));
          color-=vec3(.058,.041,.026)*ink*(1.-max(0.,n.z));
        }
        // Distant landscape melts into rice paper; foreground stays saturated.
        color=mix(color,vec3(.95,.91,.77),smoothstep(.075,1.04,horizon)*.59);
        gl_FragColor=vec4(color,1.);
      }`);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.clearColor(...paper.map(c=>c/255),1);
    const pos = gl.getAttribLocation(program,'point'), rgb=gl.getAttribLocation(program,'paint');
    const center=gl.getUniformLocation(program,'center'), scale=gl.getUniformLocation(program,'scale');
    const normal=gl.getAttribLocation(program,'normal'),axis=gl.getUniformLocation(program,'axis');
    const {w,h,dx,dy,z,color,normals}=mesh;
    const buffers=[];
    const put = (target, array) => {
      const b=gl.createBuffer();
      gl.bindBuffer(target,b);
      gl.bufferData(target,array,gl.STATIC_DRAW);
      buffers.push(b);
      return b;
    };
    // Split into row bands so older WebViews can use unsigned-short indices.
    const bands=[];
    for(let row=0;row<h-1;row+=90) {
      const rows=Math.min(91,h-row);
      const vertices=new Float32Array(rows*w*9);
      const indices=new Uint16Array((rows-1)*(w-1)*6);
      let cursor=0;
      for(let r=0;r<rows;r++) for(let c=0;c<w;c++) {
        const k=r*w+c, i=k+row*w;
        vertices[9*k]=data.west+c*dx;
        vertices[9*k+1]=data.north-(row+r)*dy;
        vertices[9*k+2]=z[i];
        for(let j=0;j<3;j++) {
          vertices[9*k+3+j]=color[4*i+j]/255;
          vertices[9*k+6+j]=normals[3*i+j];
        }
        if(r<rows-1 && c<w-1) {
          indices[cursor++]=k; indices[cursor++]=k+w; indices[cursor++]=k+1;
          indices[cursor++]=k+1; indices[cursor++]=k+w; indices[cursor++]=k+w+1;
        }
      }
      bands.push([put(gl.ARRAY_BUFFER,vertices),put(gl.ELEMENT_ARRAY_BUFFER,indices),indices.length]);
    }
    canvas.addEventListener('webglcontextlost',lost);
    return {
      draw(cam) {
        gl.viewport(0,0,canvas.width,canvas.height);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.uniform3f(center,cam.x,cam.y,cam.z);
        gl.uniform3f(scale,2*cam.unit/cam.w,2*cam.unit/cam.h,cam.distance);
        gl.uniform4f(axis,cam.c,cam.s,cam.cos,cam.sin);
        for(const [vb,ib,n] of bands) {
          gl.bindBuffer(gl.ARRAY_BUFFER,vb);
          gl.enableVertexAttribArray(pos);
          gl.vertexAttribPointer(pos,3,gl.FLOAT,false,36,0);
          gl.enableVertexAttribArray(rgb);
          gl.vertexAttribPointer(rgb,3,gl.FLOAT,false,36,12);
          gl.enableVertexAttribArray(normal);
          gl.vertexAttribPointer(normal,3,gl.FLOAT,false,36,24);
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);
          gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_SHORT,0);
        }
      },
      destroy() {
        canvas.removeEventListener('webglcontextlost',lost);
        for(const b of buffers) gl.deleteBuffer(b);
        gl.deleteProgram(program);
        if(!gl.isContextLost()) gl.getExtension('WEBGL_lose_context')?.loseContext();
      }
    };
  }

  // A column-wise software projection, cached across all pan and zoom gestures.
  function cpu(canvas,data,mesh) {
    const ctx=canvas.getContext('2d',{alpha:false});
    const {w,h,z,color,dx,dy}=mesh;
    const layer=document.createElement('canvas');
    const mult=4;
    layer.width=w;
    let last=NaN;
    function bake(skew) {
      const top=Math.ceil(2.6*skew/dy*mult);
      layer.height=top+mult*(h-1)+1;
      const ink=layer.getContext('2d');
      const img=ink.createImageData(w,layer.height);
      const pixels=img.data;
      for(let x=0;x<w;x++) {
        let prev=top;
        for(let y=0;y<h;y++) {
          const i=y*w+x, p=Math.round(top+(y-z[i]*skew/dy)*mult);
          for(let k=prev;k<=p;k++) {
            const t=(k-prev)/Math.max(1,p-prev), start=(k*w+x)*4;
            for(let j=0;j<3;j++) pixels[start+j]=mix(color[4*Math.max(i-w,0)+j],color[4*i+j],t);
            pixels[start+3]=255;
          }
          prev=p;
        }
      }
      ink.putImageData(img,0,0);
      last=skew;
    }
    return {
      draw(cam) {
        const skew=cam.sz/cam.sy;
        if(Math.abs(last-skew)>.005 || !Number.isFinite(last)) bake(skew);
        const offset=(layer.height-1)/mult*dy;
        ctx.setTransform(canvas.width/cam.w,0,0,canvas.height/cam.h,0,0);
        ctx.fillStyle='rgb('+paper.join(',')+')';
        ctx.fillRect(0,0,cam.w,cam.h);
        ctx.drawImage(layer,cam.w/2+(data.west-cam.x-dx*.5)*cam.sx,
          cam.h/2+(cam.y-data.south-offset-.5*dy/mult)*cam.sy+cam.z*cam.sz,w*dx*cam.sx,layer.height/mult*dy*cam.sy);
      },
      destroy(){layer.width=layer.height=1;}
    };
  }
  // Densify each source segment, retaining the original vertices. The 0.05°
  // maximum spacing is half a DEM cell; this adds no new geographic detail.
  function sampleChannel(points,mesh){
    const samples=[];
    for(let i=0;i<points.length-1;i++){
      const [x,y]=points[i], [u,v]=points[i+1];
      const count=Math.max(1,Math.ceil(Math.hypot((x-u)*.84,y-v)/.05));
      for(let k=0;k<count;k++){
        const lon=mix(x,u,k/count),lat=mix(y,v,k/count);
        samples.push([lon,lat,mesh.at(lon,lat)]);
      }
    }
    const last=points[points.length-1];
    samples.push([...last,mesh.at(...last)]);
    return samples;
  }
  window.createTerrain = function createTerrain(container, onSelect, onInterrupt) {
    const data=window.ELEVATION;
    if(!data) throw Error('请先加载 data/elevation.js');
    const root=make(container,'div','map');
    root.setAttribute('aria-label','诗路地形图，可拖动和缩放');
    root.setAttribute('role','group');
    root.tabIndex=0;
    const mesh=relief(data);
    const interrupt=()=>{if(typeof onInterrupt==='function')onInterrupt()};
    const yellow=data.rivers.yellow, yangtze=sampleChannel(data.rivers.yangtze,mesh);
    const eras=window.JOURNEYS?.find(r=>r.eras)?.eras||[];
    const channels=eras.map(e=>sampleChannel(e.path,mesh));
    const join=eras[0]?.path?.[0];
    const upstream=sampleChannel(join?[...yellow.slice(0,yellow.findIndex(p=>p[0]>=join[0])),join]:yellow,mesh);
    const lakes=(data.lakes||[]).map(g=>sampleChannel(g.path,mesh));
    const tributaries=(data.tributaries||[]).map(g=>sampleChannel(g.path,mesh));
    // Only use the geographic part of a journey described by the poem.
    // The destination gives the nearest point on the sampled trunk river;
    // no historically unverified final canal leg or city street is drawn.
    const reach=(start,end)=>{
      const at=([lon,lat])=>{
        let best=Infinity,hit=0;
        yangtze.forEach(([x,y],i)=>{
          const d=Math.hypot((x-lon)*.84,y-lat);
          if(d<best){hit=i;best=d}
        });
        return hit;
      };
      return yangtze.slice(at(start),at(end)+1);
    };
    const journeys=window.JOURNEYS?.find(r=>r.id==='libai');
    const passage=(id,target)=>{
      const origin=journeys?.stops.find(s=>s.poem===id);
      return origin?reach([origin.lon,origin.lat],target):[];
    };
    const passages={
      39:passage(39,[119.39,32.27]),
      40:passage(40,[112.2,30.33]),
      101:passage(101,[112.12,30.36])
    };
    const modern=sampleChannel(join?yellow.slice(Math.max(0,yellow.findIndex(p=>p[0]>=join[0])-1)):yellow,mesh);
    const legend=make(root,'button','legend');
    legend.type='button';
    let compare=false;
    function legendLabel(){
      const basin=!!route.eras;
      legend.textContent=basin?(compare?'今道对照':'黄河干流'):(compare?'地形水系':'编年连线');
      legend.setAttribute('aria-pressed',String(compare));
      legend.title=basin?(compare?'收起灰紫色现代黄河参照':'叠加现代黄河，比较下游走向'):(compare?'显示编年连线':'隐藏编年连线，单看地形水系');
      root.dataset.layer=compare?(basin?'compare':'rivers'):'journey';
    }
    legend.addEventListener('click',()=>{interrupt();compare=!compare;legendLabel();schedule()});
    let canvas=make(root,'canvas','land');
    const art=make(root,'canvas','ink');
    const ctx=art.getContext('2d');
    const travel=make(root,'canvas','traveler');
    const sky=travel.getContext('2d');
    let flightFrame=0, activeTrack=[], channel=[], fleet=[], lastStar=0, waterPoints=[];
    make(root,'div','wash');
    const halo=make(root,'div','halo');
    const pins=make(root,'div','pins');
    const survey=make(root,'output','survey');
    survey.hidden=true;
    const cursor=make(root,'div','cursor');
    cursor.hidden=true;
    const orbit=make(root,'button','orbit');
    orbit.type='button';
    orbit.setAttribute('aria-label','绕中心旋转四十五度');
    orbit.title='绕中心旋转四十五度，或用双指旋转';
    orbit.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"><path d="M11 5a7.5 7.5 0 1 0 7 5M14 4l5 5 2-6"/><circle cx="11" cy="12" r="2"/></svg>';
    orbit.addEventListener('click',()=>{interrupt();moveTo({...camera,yaw:camera.yaw-45})});
    const north=make(root,'button','north');
    north.type='button';north.title='朝向正北';
    north.setAttribute('aria-label','恢复正北朝向');
    north.addEventListener('click',()=>{interrupt();moveTo({...camera,yaw:0},home)});
    north.innerHTML='<svg viewBox="0 0 44 44" fill="none"><circle cx="22" cy="22" r="15.5" stroke="currentColor" stroke-width=".8"/><path d="M22 2L17 26L22 22L27 26Z" fill="#a23a23"/><path d="M22 2v20l5 4Z" fill="#631f15"/><path d="M22 41L17 26L22 22L27 26Z" fill="currentColor"/><path d="M2 22h13m14 0h13" stroke="currentColor"/></svg><span>北</span>';
    const tools=make(root,'div','tools');
    tools.setAttribute('role','group');
    tools.setAttribute('aria-label','地图视角');
    const pointers=new Map();
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
    let engine, route, selected=0, era=0, done=new Set(), buttons=[];
    let alive=true, frame=0, animation=0, home=true;
    let w=0, h=0, pixel=1, camera={x:112,y:32,z:0,unit:28,angle:43,yaw:0};
    let revealStart=0, previousEra=null, eraStart=0, sceneChanged=0, visited=null;
    let lastDrag, dragged=false, clickGuard=0;
    function fallback() {
      if(!alive) return;
      if(engine) engine.destroy();
      const next=document.createElement('canvas');
      next.className='terrain-land';
      next.width=canvas.width; next.height=canvas.height;
      canvas.replaceWith(next);
      canvas=next;
      engine=cpu(canvas,data,mesh);
      root.dataset.renderer='canvas';
      camera.yaw=0;
      schedule();
    }
    try {engine=gpu(canvas,data,mesh,fallback);} catch(e) {console.warn('改用软件地形绘制',e);}
    if(!engine) fallback(); else root.dataset.renderer='webgl';
    function button(label, icon, fn) {
      const b=make(tools,'button',icon);
      b.type='button'; b.title=label; b.setAttribute('aria-label',label);
      if(icons[icon]) b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">'+icons[icon]+'</svg>';
      b.addEventListener('click',ev=>{interrupt();fn(ev)});
      return b;
    }
    const pitch=button('切换俯视角度','tilt',()=>{
      const angle=camera.angle<12?42:camera.angle<58?69:0;
      if(home) moveTo(fit(angle),true);
      else moveTo({...camera,angle});
    });
    button('放大地图','plus',()=>zoom(1.4));
    button('缩小地图','minus',()=>zoom(1/1.4));
    button('复位地图','reset',reset);

    // All sprites and geographic coordinates pass through the same transform as the GPU.
    // In software mode there is no depth buffer, so retain a north-up relief projection.
    const hardware=()=>root.dataset.renderer==='webgl';
    function view(c=camera) {
      const a=radians(c.angle), yaw=radians(hardware()?c.yaw:0);
      return {...c,w,h,sx:c.unit*.84,sy:c.unit*Math.cos(a),sz:c.unit*Math.sin(a),
        sin:Math.sin(a),cos:Math.cos(a),c:Math.cos(yaw),s:Math.sin(yaw),
        distance:hardware()?Math.max(4.8,Math.max(w*.99,h*1.08)/c.unit):Infinity};
    }
    function project(cam,lon,lat,z=mesh.at(lon,lat)) {
      const x=(lon-cam.x)*.84, y=lat-cam.y, rise=z-cam.z;
      const east=x*cam.c-y*cam.s, north=x*cam.s+y*cam.c;
      const perspective=1+(north*cam.sin-rise*cam.cos)/cam.distance;
      const unit=cam.unit/Math.max(.005,perspective);
      return [w/2+east*unit,h/2-(north*cam.cos+rise*cam.sin)*unit];
    }
    // Inverse of the level plane through the camera target for mouse/pinch anchoring.
    function unproject(cam,x,y) {
      const dy=(h/2-y)/cam.sy;
      const q=1/Math.max(.32,1-dy*cam.sin/cam.distance);
      const east=(x-w/2)/cam.unit*q,north=dy*q;
      return [cam.x+(east*cam.c+north*cam.s)/.84,cam.y+north*cam.c-east*cam.s];
    }
    // Intersect the camera ray with the actual triangular heightfield. Do not
    // read a mountain as the point behind it on the flat camera target plane.
    function sampleRay(cam,x,y) {
      const a=(x-w/2)/cam.unit,b=(h/2-y)/cam.unit;
      const ray=t=>{
        const q=hardware()?1+t/cam.distance:1;
        const east=a*q, north=b*q*cam.cos+t*cam.sin;
        const lon=cam.x+(east*cam.c+north*cam.s)/.84;
        const lat=cam.y+north*cam.c-east*cam.s;
        const z=cam.z+b*q*cam.sin-t*cam.cos;
        return {lon,lat,z,diff:z-mesh.at(lon,lat)}
      };
      const near=hardware()?-.71428*cam.distance:-18;
      const far=hardware()?Math.min(cam.distance*8,60):42;
      const step=.014;
      let previous=ray(near);
      for(let t=near+step;t<=far;t+=step){
        const current=ray(t);
        if(previous.diff>=0&&current.diff<=0){
          let lo=t-step,hi=t;
          for(let i=0;i<14;i++){
            const mid=(lo+hi)/2;
            if(ray(mid).diff>0)lo=mid;else hi=mid;
          }
          const {lon,lat,z}=ray((lo+hi)*.5);
          if(lon>=data.west&&lon<=data.east&&lat>=data.south&&lat<=data.north){
            const col=Math.round((lon-data.west)/mesh.dx),row=Math.round((data.north-lat)/mesh.dy);
            const sea=data.values[row*mesh.w+col]<0;
            return {lon,lat,altitude:sea?-1:Math.round(1000*Math.pow(Math.max(0,z)/.51,1/.82))};
          }
        }
        previous=current;
      }
    }
    function inspect(cam,x,y){
      const p=sampleRay(cam,x,y);
      survey.hidden=cursor.hidden=!p;
      if(!p)return;
      cursor.style.left=x+'px';cursor.style.top=y+'px';
      survey.textContent=p.lon.toFixed(2)+'° E　'+p.lat.toFixed(2)+'° N　'+(p.altitude<0?'海面':'地势约 '+p.altitude+' 米');
      survey.style.bottom=y>h-60?'auto':'12px';
      survey.style.top=y>h-60?'50px':'auto';
    }
    function fit(angle=w<600?39:46) {
      const points=route.stops.map(s=>[s.lon,s.lat]);
      // Hold a single camera while comparing channels of different centuries.
      if(route.eras) for(const e of route.eras) points.push(...e.path);
      const lons=points.map(p=>p[0]), lats=points.map(([x,y])=>y+mesh.at(x,y)*Math.tan(radians(angle)));
      const left=Math.min(...lons), right=Math.max(...lons);
      const bottom=Math.min(...lats), top=Math.max(...lats);
      const padX=w<600?35:62, padY=h<360?43:55;
      const unitX=(w-2*padX)/Math.max(1,(right-left)*.84);
      const unitY=(h-2*padY)/Math.max(1,(top-bottom)*Math.cos(radians(angle)));
      const unit=Math.max(6,Math.min(unitX,unitY,Math.max(w/15,h/9)));
      const room=Math.max(0,(h/2-padY)/(unit*Math.cos(radians(angle)))-(top-bottom)/2);
      const lift=route.eras ? Math.min(3,room*.48) : 0;
      const result={x:(left+right)/2,y:(top+bottom)/2-lift,z:0,unit,angle,yaw:0};
      // Nearer points are larger, leave the labels clear of the frame edges.
      for(let n=0;n<8;n++){
        const cam=view(result);
        if(!points.some(p=>{
          const [x,y]=project(cam,...p);
          return x<padX*.86||x>w-padX*.86||y<padY*.8||y>h-padY*.8;
        })) break;
        result.unit*=.955;
      }
      return result;
    }
    function constrain(c) {
      const mx=Math.max(6,Math.min(w/(.84*32),h/28));
      c.unit=clamp(c.unit,mx,Math.max(175,w/7));
      c.x=clamp(c.x,data.west+1,data.east-1);
      c.y=clamp(c.y,data.south+1,data.north-1);
      c.angle=clamp(c.angle,0,70);
      c.yaw=hardware()?heading(c.yaw):0;
      return c;
    }
    function schedule() {
      if(!frame && alive) frame=requestAnimationFrame(render);
    }
    function stop() {cancelAnimationFrame(animation); animation=0;}
    function moveTo(target,staysHome=false,travel=false) {
      if(!route) return;
      stop(); home=staysHome;
      target=constrain(target);
      if(motion.matches) {camera=target; schedule(); return;}
      const start=performance.now(),from=camera;
      const deltaYaw=heading(target.yaw-from.yaw);
      const span=Math.hypot((from.x-target.x)*.84,from.y-target.y);
      const duration=travel?clamp(1050+span*100,1150,2100):staysHome?620:370;
      const width=span*Math.min(from.unit,target.unit)/Math.max(1,w);
      function run(now) {
        if(!alive) return;
        const t=smooth((now-start)/duration);
        const next={};
        for(const k of ['x','y','z','unit','angle']) next[k]=mix(from[k],target[k],t);
        next.yaw=from.yaw+deltaYaw*t;
        // Lift the viewer over long crossings, descend on the new location.
        if(travel && hardware()){
          const arch=Math.sin(Math.PI*t);
          next.unit/=1+arch*Math.min(1.5,width*.78);
          next.angle-=arch*Math.min(12,span*1.5);
          next.yaw+=arch*8;
        }
        camera=constrain(next); schedule();
        if(t<1) animation=requestAnimationFrame(run); else animation=0;
      }
      animation=requestAnimationFrame(run);
    }
    function zoom(ratio,x=w/2,y=h/2,instant=false) {
      if(!route) return;
      const anchor=unproject(view(),x,y);
      const c=constrain({...camera,unit:camera.unit*ratio});
      const next=unproject(view(c),x,y);
      c.x+=anchor[0]-next[0]; c.y+=anchor[1]-next[1];
      if(instant) {stop(); camera=constrain(c); home=false; schedule();}
      else moveTo(c);
    }
    function reset() {if(route) moveTo(fit(),true);}

    // Tilt, bearing and framing chosen for each chapter, in degrees and relative scale.
    const shots={
      libai:[[54,-24,1],[37,17,.91],[48,-18,.82],[41,12,.96],[52,-22,1.12],[58,32,.90],[51,-26,1.06]],
      river:[[47,26,.73],[32,-15,.65],[43,-30,.9],[57,22,1.03],[52,-13,1.12],[39,18,.88],[51,-22,1.02]],
      dufu:[[56,-23,1.06],[41,12,.96],[44,26,.81],[36,-14,1.08],[46,23,1.05],[58,32,.90],[48,-17,.86],[40,21,1.1]]
    };
    function focus(i) {
      if(!route || !route.stops[i]) return;
      selected=i;
      const p=route.stops[i], [angle,yaw,factor]=shots[route.id]?.[i]||[45,0,1];
      const unit=Math.max(fit(angle).unit*1.46,Math.min(w*.245,h*.285)*factor);
      sceneChanged=performance.now();
      root.dataset.station=p.place;
      moveTo({x:p.lon,y:p.lat,z:mesh.at(p.lon,p.lat),unit,angle,yaw},false,true);
    }
    function show(next,index=0,completedIndices=[],newEra=0) {
      const newRoute = next!==route;
      const updateFlow = !!next.eras && newEra!==era;
      if(newRoute){
        revealStart=performance.now();
        compare=false;
        previousEra=null;
        visited=null;
        sceneChanged=0;
      }else if(updateFlow){
        previousEra=era;eraStart=performance.now();
      }
      route=next;
      era=route.eras && route.eras[newEra]?+newEra:0;
      done=new Set(completedIndices);
      selected=route.stops[index]?index:0;
      root.dataset.station=route.stops[selected].place;
      root.dataset.era=route.eras?.[era]?.year||'';
      root.dataset.mode=route.eras?'basin':'chronology';
      legendLabel();
      if(newRoute) {
        pins.replaceChildren();
        buttons=route.stops.map((s,i)=>{
          const b=make(pins,'button','pin');
          b.type='button'; b.dataset.index=i;
          b.setAttribute('aria-label','第'+(i+1)+'站 '+s.place+' '+s.title);
          const badge=make(b,'span','number');
          badge.textContent=i+1;
          make(b,'span','label').textContent=s.place;
          b.addEventListener('click',ev=>{
            if(ev.detail && Date.now()<clickGuard) return;
            if(!ev.detail)interrupt();
            selected=i; schedule();
            if(typeof onSelect==='function') onSelect(i);
          });
          return b;
        });
        stop(); home=true;
        camera=constrain(fit());
      } else if(updateFlow) {
        stop(); home=true; camera=constrain(fit());
      }
      schedule();
    }

    function water(cam) {
      const toScreen=p=>project(cam,...p);
      const yang=yangtze.map(toScreen),upper=upstream.map(toScreen);
      function path(q) {
        ctx.beginPath();
        ctx.moveTo(...q[0]);
        for(let i=1;i<q.length-1;i++) ctx.quadraticCurveTo(...q[i],(q[i][0]+q[i+1][0])*.5,(q[i][1]+q[i+1][1])*.5);
        ctx.lineTo(...q[q.length-1]);
      }
      function stroke(c,t,dash=[]) {
        ctx.setLineDash(dash);
        ctx.lineWidth=t;
        ctx.strokeStyle=c;
        ctx.stroke();
      }
      const river=route.eras, pen=clamp(cam.unit/23,.85,1.8);
      const east=channels[river?era:0]?.map(toScreen);
      const now=performance.now();
      const period=motion.matches||previousEra===null?1:smooth((now-eraStart)/1750);
      // Only river geometry carries water traffic. The poetry links are chronology, not paths.
      const visible=p=>p[0]>12&&p[1]>12&&p[0]<w-12&&p[1]<h-12;
      function run(q){
        let best=[],pair=[];
        for(const p of q){
          if(visible(p)){
            pair.push(p);
            if(pair.length>best.length)best=pair;
          }else pair=[];
        }
        return best;
      }
      channel=river?run(upper.concat(east)):[];
      const passage=passages[route.stops[selected].poem]?.map(toScreen)||[];
      fleet=river?[]:run(passage);
      const gold=river?'#9a4519':'#a87727';
      ctx.save();
      ctx.lineCap=ctx.lineJoin='round';
      for(const lake of lakes){
        const q=lake.map(toScreen);
        if(q.every(p=>p[0]<0)||q.every(p=>p[0]>w)||q.every(p=>p[1]<0)||q.every(p=>p[1]>h))continue;
        path(q);ctx.closePath();
        ctx.fillStyle='#6eb8b1';ctx.fill();
        stroke('#f5e5af',1.55*pen);stroke('#337677',.8*pen);
      }
      for(const arm of tributaries){
        const q=arm.map(toScreen);
        if(!q.some(visible))continue;
        path(q);stroke('#fff3cc9a',2.15*pen);stroke('#246467db',1.12*pen);
      }
      path(yang);
      stroke('rgba(246,236,185,.68)',3.9*pen);
      stroke('#287884',2.55*pen);
      stroke('#8dd2c6',1.12*pen);
      if(passage.length>1){
        path(passage);
        stroke('#fff0ad',5.2*pen);
        stroke('#066363',3.8*pen);stroke('#9bede1',1.75*pen);
        stroke('#ffffd5',1.4*pen,[2,7]);
      }
      let forward=east;
      if(period<1 && river){
        // Do not morph unrelated rivers. Retire the older channel, then ink the new one.
        path(channels[previousEra].map(toScreen));
        ctx.globalAlpha=1-period;
        stroke('#fff4d0',5*pen);
        stroke('#775136',2.4*pen,[5,4]);
        ctx.globalAlpha=1;
        const k=period*(east.length-1),n=Math.floor(k);
        forward=east.slice(0,n+1);
        forward.push([mix(east[n][0],east[n+1][0],k-n),mix(east[n][1],east[n+1][1],k-n)]);
        schedule();
      } else previousEra=null;
      const yellowPath=forward?upper.concat(forward):upper;
      waterPoints=yang.concat(yellowPath).filter(([x,y])=>x>=0&&x<=w&&y>=0&&y<=h);
      path(yellowPath);
      stroke('rgba(255,244,195,.85)',(river?5.6:3.8)*pen);
      stroke(gold,(river?4:2.45)*pen);
      stroke('#ffcd61',(river?2.3:1.0)*pen);
      if(river) {
        path(forward);
        stroke('#fff3c4',1.65*pen,[2,6]);
        const end=forward[forward.length-1];
        ctx.fillStyle='#9a4519';
        ctx.beginPath();ctx.arc(...end,5,0,Math.PI*2);ctx.fill();
        stroke('#fff5ca',2);
        if(compare){
          path(modern.map(toScreen));
          stroke('#fff0cc',3.1*pen,[5,4]);stroke('#50345e',1.75*pen,[5,4]);
        }
      }
      ctx.restore();
    }

    function drawTrip(points) {
      activeTrack=[];
      if(route.eras||compare)return;
      ctx.save();
      ctx.lineCap='round';
      ctx.lineJoin='round';
      for(let i=1;i<points.length;i++) {
        const [x,y]=points[i-1], [a,b]=points[i];
        const dx=a-x, dy=b-y;
        // Match the plan view and native version. The dashed chord orders
        // poems; no interpolated waypoint is an attested historical visit.
        const cx=(x+a)/2, cy=(y+b)/2;
        const active=done.has(i-1)&&done.has(i);
        const target=i===selected;
        activeTrack.push({x,y,a,b,cx,cy});
        if(target){
          ctx.setLineDash([]);
          ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(cx,cy,a,b);
          ctx.strokeStyle='rgba(255,224,116,.52)';ctx.lineWidth=7;ctx.stroke();
        }
        ctx.beginPath(); ctx.moveTo(x,y);
        ctx.quadraticCurveTo(cx,cy,a,b);
        ctx.setLineDash([]);
        ctx.lineWidth=target?4.3:3.1; ctx.strokeStyle='rgba(255,245,202,.72)';ctx.stroke();
        ctx.lineWidth=active||target?2.4:1.55;
        ctx.strokeStyle=active||target?'#b22f18':'#7e4636ca';
        if(!active && !target) ctx.setLineDash([4,5]);
        ctx.stroke();
        if(Math.hypot(dx,dy)>75) {
          ctx.save();
          ctx.translate((x+2*cx+a)/4,(y+2*cy+b)/4);
          ctx.rotate(Math.atan2(dy,dx));
          ctx.beginPath();ctx.moveTo(5,0);ctx.lineTo(-4,-4);ctx.lineTo(-2,0);ctx.lineTo(-4,4);ctx.closePath();
          ctx.setLineDash([]);ctx.lineWidth=2;ctx.strokeStyle='#fff1cd';ctx.stroke();
          ctx.fillStyle='#9f3a20';ctx.fill();ctx.restore();
        }
      }
      ctx.restore();
    }

    // An independent transparent layer means an idle traveller never redraws the mesh.
    function trace(seg,t){
      const {x,y,a,b,cx,cy}=seg;
      const u=1-t;
      return [x*u*u+2*cx*t*u+a*t*t,y*u*u+2*cy*t*u+b*t*t];
    }
    function sail(x,y,flip,t){
      sky.save();
      sky.translate(x,y-2+Math.sin(t*.004)*1.3); sky.scale(flip,1);
      sky.rotate(.045*Math.sin(t*.003));
      sky.strokeStyle='#60361c'; sky.lineWidth=1.2;
      sky.beginPath();sky.moveTo(-2,0);sky.lineTo(-2,-19);sky.stroke();
      sky.beginPath();sky.moveTo(-1,-18);sky.quadraticCurveTo(6,-16,8,-6);
      sky.lineTo(-1,-4);sky.closePath();sky.fillStyle='#fff2c5';sky.fill();sky.stroke();
      sky.fillStyle='#b7341e';
      sky.beginPath();sky.moveTo(-2,-18);sky.lineTo(-11,-16);sky.lineTo(-2,-14);sky.fill();
      sky.beginPath();sky.moveTo(-13,-4);sky.quadraticCurveTo(0,1,14,-5);
      sky.lineTo(9,1);sky.lineTo(-7,2);sky.closePath();
      sky.fillStyle='#602e1a';sky.fill();sky.strokeStyle='#ffdc89';sky.stroke();
      sky.restore();
    }
    function bird(x,y,flip,t) {
      sky.save();sky.translate(x,y);sky.scale(flip,1);
      sky.strokeStyle='#193d34';sky.lineWidth=1.05;
      for(let i=0;i<3;i++) {
        const wing=Math.sin(t*.006+i)*5;
        sky.save();sky.translate(-i*10,i?i===1?-9:6:0);
        if(i)sky.scale(.65,.65);
        sky.beginPath();sky.moveTo(-8,2);sky.quadraticCurveTo(-3,1,-8,wing-6);
        sky.quadraticCurveTo(-1,wing-4,2,-2);
        sky.lineTo(9,-2);sky.lineTo(3,0);sky.lineTo(-2,2);
        sky.fillStyle='#fff6cc';sky.fill();sky.stroke();sky.restore();
      }
      sky.restore();
    }
    function animate(now){
      flightFrame=0;
      if(!alive||motion.matches||!route||!w||!h)return;
      flightFrame=requestAnimationFrame(animate);
      if(now-lastStar<1000/25)return;
      lastStar=now;
      sky.setTransform(pixel,0,0,pixel,0,0);
      sky.clearRect(0,0,w+1,h+1);
      if(document.hidden)return;
      if(fleet.length>12){
        const v=(now*.000105%1)*(fleet.length-1);
        const i=Math.floor(v),a=fleet[i],b=fleet[i+1],f=v-i;
        const dir=fleet[Math.min(i+5,fleet.length-1)][0]>=fleet[Math.max(0,i-5)][0]?1:-1;
        sky.save();sky.globalAlpha=Math.min(1,v/5,(fleet.length-v-1)/5);
        sail(mix(a[0],b[0],f),mix(a[1],b[1],f),dir,now);sky.restore();
      }
      if(channel.length>1&&previousEra===null) {
        const u=(now*.00013%1)*(channel.length-1);
        const a=channel[Math.floor(u)],b=channel[Math.floor(u)+1];
        const f=u%1;
        sky.beginPath();sky.arc(mix(a[0],b[0],f),mix(a[1],b[1],f),3,0,Math.PI*2);
        sky.fillStyle='#fff5b4';sky.fill();
      }
      if(!activeTrack.length)return;
      // Each line gets a single introduction. Later pulses only trace the selected leg.
      const elapsed=Math.max(0,now-revealStart);
      const intro=home && !sceneChanged && elapsed<activeTrack.length*1080;
      const k=intro?Math.floor(elapsed/1080):Math.max(0,selected-1);
      const seg=activeTrack[k];
      const t=intro?elapsed/1080-k:(Math.max(0,now-(sceneChanged||revealStart))%4550)/3850;
      if(!seg||t>1)return;
      const [x,y]=trace(seg,t);
      if(x<-26||x>w+26||y<-26||y>h+26)return;
      sky.save();
      sky.globalAlpha=Math.min(1,t*8,(1-t)*8);
      sky.lineCap='round';
      for(let j=11;j>=0;j--) {
        const u=Math.max(0,t-j*.014);
        sky.strokeStyle='rgba(255,213,91,'+(1-j/12)+')';sky.lineWidth=3.7;
        sky.beginPath();sky.moveTo(...trace(seg,Math.max(0,u-.018)));sky.lineTo(...trace(seg,u));sky.stroke();
      }
      const light=sky.createRadialGradient(x,y,1,x,y,17);
      light.addColorStop(0,'rgba(255,251,203,.95)');
      light.addColorStop(1,'rgba(255,187,38,0)');
      sky.fillStyle=light;sky.fillRect(x-17,y-17,34,34);
      if(Math.hypot(seg.x-seg.a,seg.y-seg.b)>76 && t>.11&&t<.89) {
        const dir=seg.a>=seg.x?1:-1;
        bird(x,y,dir,now);
      }
      sky.restore();
    }
    function paintMotion() {
      if(motion.matches){
        sky.clearRect(0,0,travel.width,travel.height);
        cancelAnimationFrame(flightFrame);flightFrame=0;
      }else if(!flightFrame)flightFrame=requestAnimationFrame(animate);
    }
    motion.addEventListener?.('change',paintMotion);


    // A miniature timber hall assembled in its own local 3D frame. Separate roof
    // facets, beams and plinths turn with the map; their size is symbolic.
    function hall(x,y,size,cam,place){
      const royal=place==='长安', tower=['黄鹤楼','鹳雀楼','岳阳','白帝城','夔州'].includes(place);
      const gate=['凉州','秦州','洛阳','金陵'].includes(place);
      const az=radians(27+cam.yaw), tilt=radians(clamp(cam.angle*.58+30,36,68));
      const C=Math.cos(az), S=Math.sin(az), T=Math.cos(tilt), U=Math.sin(tilt);
      function p(a,b,z){
        return [a*C-b*S,-(b*C+a*S)*T-z*U];
      }
      function shape(points,paint,stroke,weight=.45){
        ctx.beginPath();ctx.moveTo(...points[0]);
        for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);
        if(paint){ctx.closePath();ctx.fillStyle=paint;ctx.fill()}
        if(stroke){ctx.lineWidth=weight;ctx.strokeStyle=stroke;ctx.stroke()}
      }
      const square=(w,d,z)=>[p(-w,-d,z),p(w,-d,z),p(w,d,z),p(-w,d,z)];
      function block(w,d,z,H,front,side,top,columns=0){
        const a=square(w,d,z),b=square(w,d,z+H);
        function face(i,j,color,count){
          shape([a[i],a[j],b[j],b[i]],color,'#38281f');
          function post(t){
            return [[mix(a[i][0],a[j][0],t),mix(a[i][1],a[j][1],t)],
              [mix(b[i][0],b[j][0],t),mix(b[i][1],b[j][1],t)]];
          }
          for(let k=0;k<count;k++){
            shape(post((k+.5)/count),null,'#ffd27c',Math.max(.65,Math.min(2.5,w*.22)));
            shape(post(k/count),null,'#bc4820',1.2);
          }
          if(count)shape([a[i],a[j]],null,'#f1bf76',1);
        }
        if(S>0)face(0,3,side,columns?3:0);else face(1,2,side,columns?3:0);
        if(C>0)face(0,1,front,columns);else face(3,2,front,columns);
        shape(b,top,'#ffdea2');
      }
      function floor(w,d,z,H) {
        block(w+1.7,d+1.7,z,1.8,'#9b6136','#6a3926','#efb361');
        block(w,d,z+1.8,H,'#972d1b','#60291f','#774225',tower?3:5);
        const low=z+H+2,high=low+7;
        const facets=[
          [[-1,-1],[1,-1],-C], [[1,-1],[1,1],S],
          [[1,1],[-1,1],C], [[-1,1],[-1,-1],-S]
        ];
        facets.sort((a,b)=>b[2]-a[2]);
        const ridge=(a)=>p((w*.44)*a,0,high);
        for(const [[a,b],[c,direction],depth] of facets){
          const edge=[];
          for(let k=0;k<=8;k++){
            const t=k/8;
            edge.push(p((w+4)*mix(a,c,t),(d+4)*mix(b,direction,t),low+2.6*(t*2-1)**4));
          }
          const bright=royal?'#c67b2c':'#26565a', dim=royal?'#88511f':'#123436';
          shape([ridge(a),...edge,ridge(c)],b===direction?bright:dim,'#1b382f',.4);
          for(let n=1;n<8;n+=2)shape([p(w*.44*mix(a,c,n/8),0,high),edge[n]],null,'#ffda852e',.66);
          shape(edge,null,depth<=0?'#ffe1a0':'#d9ac71',1.2);
        }
        shape([p(-w*.55,0,high+2),ridge(-1),ridge(1),p(w*.55,0,high+2)],null,'#ffd089',1.4);
      }
      ctx.save();ctx.translate(x,y);ctx.scale(size,size);
      ctx.lineCap='round';ctx.lineJoin='round';
      const shadow=ctx.createRadialGradient(0,0,1,0,0,29);
      shadow.addColorStop(0,'#042821c4');shadow.addColorStop(1,'#071f1300');
      ctx.save();ctx.scale(1.15,.5);ctx.fillStyle=shadow;ctx.fillRect(-35,-35,70,70);ctx.restore();
      if(gate){
        block(21,10,0,10,'#936748','#715539','#d9b475');
        shape([p(-3,-10.2,0),p(-3,-10.2,6),p(0,-10.2,8),p(3,-10.2,6),p(3,-10.2,0)],'#321e16','#ce9464');
      }else{
        block(20,13,0,3,'#a88660','#73533d','#ebc586');
        block(18,11,3,3,'#b49667','#654431','#f6d393');
      }
      if(tower){floor(13,9,6,8);floor(10,7,19,8);floor(8,6,32,7)}
      else if(royal){floor(18,10,6,9);floor(13,8,19,7)}
      else floor(gate?12:15,8,gate?10:6,gate?7:9);
      ctx.restore();
    }
    function sceneMark(cam,points,slots,reserved,intersects){
      const tiny=w<600, featured=!home&&sceneChanged!==0;
      const types=['长安','凉州','白帝城','金陵','岳阳','鹳雀楼','黄鹤楼','成都','秦州','洛阳','夔州','宣州'];
      for(const [i] of [...slots].sort(([a],[b])=>(b===selected)-(a===selected))){
        const place=route.stops[i].place;
        if(!types.includes(place))continue;
        const close=featured&&i===selected;
        if(route.eras&&!close)continue;
        if(!close&&tiny&&!['长安','凉州','成都'].includes(place)&&i!==selected)continue;
        const [x,y]=points[i];
        const scale=close?(tiny?1.15:1.65):tiny?.57:.84;
        const gap=(close?72:43)*(tiny?1:1.38);
        const choices=[[-1,.39],[1,.39],[-1,.76],[1,.76],[0,1.2],[-1,-.36],[1,-.36]];
        for(const [dx,dy] of choices){
          const left=x+dx*gap,top=y+dy*gap;
          const rect=[left-26*scale,top-48*scale,left+26*scale,top+16*scale];
          if(rect[0]<7||rect[2]>w-8||rect[1]<5||rect[3]>h-6)continue;
          if(reserved.some(b=>intersects(b,rect,2)))continue;
          if(points.some(([px,py])=>intersects(rect,[px-9,py-9,px+9,py+9])))continue;
          // Artwork is offset from the site dot; never place a landmark over the waterway.
          if(waterPoints.some(([x,y])=>x>=rect[0]-2&&x<=rect[2]+2&&y>=rect[1]-2&&y<=rect[3]+2))continue;
          ctx.save();
          ctx.lineCap='round';ctx.setLineDash([2,3]);ctx.strokeStyle='#633c22';ctx.lineWidth=1.5;
          ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(left,top);ctx.stroke();ctx.restore();
          hall(left,top,scale,cam,place);
          reserved.push(rect);break;
        }
      }
    }

    function annotate(cam,points) {
      const tiny=w<600, height=tiny?29:34;
      const reserved=[
        [w-55,h-172,w,h], [0,0,56,hardware()?113:71], [w-116,0,w,42]
      ];
      const slots=[];
      const intersects=(a,b,margin=0)=>a[0]-margin<b[2] && b[0]-margin<a[2] && a[1]-margin<b[3] && b[1]-margin<a[3];
      const order=[...points.keys()];
      for(const i of order) {
        const [x,y]=points[i], b=buttons[i], active=i===selected, s=route.stops[i];
        if(x<-6 || x>w+6 || y<-6 || y>h+6) { b.hidden=true; continue; }
        b.hidden=false;
        b.setAttribute('aria-current',active?'step':'false');
        b.dataset.cleared=done.has(i)?'1':'0';
        const num=done.has(i)?'✓':String(i+1);
        if(b.firstElementChild.textContent!==num)b.firstElementChild.textContent=num;
        const width=(tiny?34:42)+s.place.length*(tiny?13:16);
        let best, score=Infinity;
        const sy=y-height-12;
        for(let k=0;k<7;k++) {
          const offsets=k===0?[[0,-height/2-12],[0,height/2+12],[width/2+11,0],[-width/2-11,0]]:
            Array.from({length:16},(_,n)=>[Math.sin(n*Math.PI/8)*k*23,-Math.cos(n*Math.PI/8)*k*20]);
          for(const [ox,oy] of offsets) {
            const l=clamp(x+ox-width/2,5,w-width-5), t=clamp(y+oy-height/2,5,h-height-5);
            const box=[l,t,l+width,t+height];
            const d=Math.hypot(x-l-width/2,y-t-height/2);
            let cost=d+.08*Math.abs(t-sy);
            if(reserved.some(r=>intersects(r,box,4))) cost+=1000;
            if(points.some(([px,py])=>intersects(box,[px-7,py-7,px+7,py+7]))) cost+=180;
            if(cost<score) { best=box; score=cost; }
          }
          if(score<70) break;
        }
        const [l,t]=best;
        b.style.width=width+'px'; b.style.height=height+'px';
        b.style.transform='translate('+Math.round(l)+'px,'+Math.round(t)+'px)';
        reserved.push(best);
        slots.push([i,l+width/2,t+height/2]);
      }
      ctx.save();
      for(const [i,a,b] of slots) {
        const [x,y]=points[i];
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);
        ctx.lineWidth=3;ctx.strokeStyle='rgba(255,244,211,.82)';ctx.stroke();
        ctx.lineWidth=1.15;ctx.strokeStyle=i===selected?'#9f281b':'#304c42';ctx.stroke();
      }
      if(!compare)sceneMark(cam,points,slots,reserved,intersects);
      halo.hidden=buttons[selected].hidden;
      halo.style.left=points[selected][0]+'px';halo.style.top=points[selected][1]+'px';
      for(const [i] of slots.reverse()) {
        const [x,y]=points[i], active=i===selected;
        ctx.fillStyle=active?'#ba371e':done.has(i)?'#a16f13':'#154638';
        if(active) {
          ctx.beginPath();ctx.arc(x,y,10,0,Math.PI*2);
          ctx.fillStyle='rgba(236,115,51,.26)';ctx.fill();
          ctx.strokeStyle='#fff2b2';ctx.lineWidth=1.35;ctx.stroke();
          ctx.fillStyle='#ba371e';
        }
        ctx.beginPath();ctx.arc(x,y,active?6:4.5,0,Math.PI*2);ctx.fill();
        ctx.strokeStyle='#fff4c8';ctx.lineWidth=1.85;ctx.stroke();
      }
      const labels=[
        ['黄  河',106.6,39.3,'#7c4d17'],['长  江',111.7,30.21,'#164f55'],
        ['渭  水',107.04,34.35,'#164f55'],['汉  水',112.46,32.05,'#164f55'],
        ['鄱阳湖',116.3,29.26,'#164f55'],
        ['秦  岭',108.1,33.7],['东  海',123,29.2,'#1b6464'],
        ['太行山',113.6,37.35],['洞庭湖',112.8,28.94,'#1b6464'],
        ['巴  山',107.95,32.25],['祁连山',99.7,38.93],['渤  海',120.3,38.6,'#1b6464'],
        ['黄  海',123.1,34.85,'#1b6464'],['蜀  地',104.7,30.55],
        ['江  南',119,29.7],['关  中',108.52,34.55],['齐  鲁',118.27,36.25]
      ];
      ctx.lineJoin='round';ctx.textAlign='center';ctx.textBaseline='middle';
      const fontSize=tiny?12:15;
      ctx.font='600 '+fontSize+'px "Songti SC",SimSun,serif';
      for(const [name,x,y,color] of labels) {
        const [a,b]=project(cam,x,y), box=[a-29,b-11,a+29,b+11];
        if(a<30||a>w-30||b<20||b>h-20||reserved.some(q=>intersects(q,box,8))) continue;
        if(points.some(([px,py])=>intersects(box,[px-12,py-12,px+12,py+12]))) continue;
        reserved.push(box);
        ctx.lineWidth=3.8;ctx.strokeStyle='rgba(246,235,196,.62)';ctx.strokeText(name,a,b);
        ctx.fillStyle=color||'#294b3e';ctx.fillText(name,a,b);
      }
      ctx.restore();
    }

    function render() {
      frame=0;
      if(!alive || !route || !w || !h) return;
      const cam=view();
      const key=[w,h,cam.x,cam.y,cam.z,cam.angle,cam.unit,cam.yaw,root.dataset.renderer].join('/');
      if(key!==visited){engine.draw(cam);visited=key;survey.hidden=cursor.hidden=true;}
      const bearing=-Math.atan2(cam.s,cam.c*cam.cos)*180/Math.PI;
      north.firstElementChild.style.transform='rotate('+bearing+'deg)';
      root.dataset.tilt=Math.round(cam.angle);
      root.dataset.heading=Math.round(cam.yaw);
      root.dataset.scale=cam.unit.toFixed(2);
      ctx.setTransform(pixel,0,0,pixel,0,0);
      ctx.clearRect(0,0,w+1,h+1);
      water(cam);
      const points=route.stops.map(s=>project(cam,s.lon,s.lat));
      drawTrip(points);
      annotate(cam,points);
      paintMotion();
      pitch.textContent=camera.angle<12?'3D':camera.angle<58?'斜视':'俯视';
      pitch.title=camera.angle<12?'开启立体地形':camera.angle<58?'加大地形倾角':'俯视地形';
    }
    function resize() {
      if(!alive || !root.clientWidth || !root.clientHeight) return;
      w=root.clientWidth; h=root.clientHeight; visited=null;
      pixel=Math.min(devicePixelRatio||1,2,2300/Math.max(w,h));
      for(const c of [art,canvas,travel]) {
        c.width=Math.round(w*pixel);
        c.height=Math.round(h*pixel);
      }
      if(home && route) camera=constrain(fit());
      schedule();
    }
    const observer=window.ResizeObserver ? new ResizeObserver(resize) : null;
    if(observer) observer.observe(root); else window.addEventListener('resize',resize);
    resize();

    function pointerData() {
      const [a,b]=[...pointers.values()];
      if(!b) return {...a,count:1};
      return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,count:2,gap:Math.hypot(a.x-b.x,a.y-b.y),angle:Math.atan2(a.y-b.y,a.x-b.x)};
    }
    root.addEventListener('pointerdown',ev=>{
      if(!route || ev.target.closest('.terrain-tools,.terrain-north,.terrain-orbit,.terrain-legend') || ev.button===1 || pointers.size>=2) return;
      stop();
      if(!pointers.size){interrupt();dragged=false;}
      pointers.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});
      lastDrag=pointerData();
      if(!ev.target.closest('button')) root.setPointerCapture(ev.pointerId);
    });
    root.addEventListener('pointermove',ev=>{
      if(!pointers.has(ev.pointerId)) return;
      pointers.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});
      const v=pointerData();
      const dx=v.x-lastDrag.x, dy=v.y-lastDrag.y;
      if(!dragged && v.count===1 && Math.hypot(dx,dy)<4) return;
      if(!root.hasPointerCapture(ev.pointerId)) root.setPointerCapture(ev.pointerId);
      dragged=true; home=false; root.classList.add('terrain-drag');
      if(v.count===2) {
        const r=root.getBoundingClientRect();
        zoom(v.gap/Math.max(lastDrag.gap,1),v.x-r.left,v.y-r.top,true);
        const twist=v.angle-lastDrag.angle;
        camera.yaw=hardware()?heading(camera.yaw-Math.atan2(Math.sin(twist),Math.cos(twist))*180/Math.PI):0;
        camera.angle=clamp(camera.angle+dy*.28,0,70);
      } else if(ev.shiftKey || (ev.buttons & 2)) {
        camera.yaw=hardware()?heading(camera.yaw-dx*.4):0;
        camera.angle=clamp(camera.angle+dy*.5,0,70);
      } else {
        const c=view(), rect=root.getBoundingClientRect();
        const before=unproject(c,lastDrag.x-rect.left,lastDrag.y-rect.top);
        const after=unproject(c,v.x-rect.left,v.y-rect.top);
        camera=constrain({...camera,x:camera.x+before[0]-after[0],y:camera.y+before[1]-after[1]});
      }
      lastDrag=v;
      schedule();
    });
    function release(ev) {
      if(!pointers.delete(ev.pointerId)) return;
      if(pointers.size) {lastDrag=pointerData(); return;}
      root.classList.remove('terrain-drag');
      if(dragged) clickGuard=Date.now()+200;
    }
    root.addEventListener('pointerup',release);
    root.addEventListener('pointercancel',release);
    root.addEventListener('lostpointercapture',ev=>{if(ev.target===root) release(ev);});
    root.addEventListener('click',ev=>{
      if(ev.target.closest('button') || Date.now()<clickGuard || !route) return;
      const rect=root.getBoundingClientRect(), cam=view();
      const distances=route.stops.map(s=>{
        const [x,y]=project(cam,s.lon,s.lat);
        return Math.hypot(x-ev.clientX+rect.left,y-ev.clientY+rect.top);
      });
      const d=Math.min(...distances);
      if(d<16) buttons[distances.indexOf(d)].click();
      else inspect(cam,ev.clientX-rect.left,ev.clientY-rect.top);
    });
    root.addEventListener('contextmenu',ev=>ev.preventDefault());
    root.addEventListener('wheel',ev=>{
      if(!route) return;
      ev.preventDefault();interrupt();
      const box=root.getBoundingClientRect();
      zoom(Math.exp(-clamp(ev.deltaY,-180,180)*.002),ev.clientX-box.left,ev.clientY-box.top,true);
    },{passive:false});
    root.addEventListener('keydown',ev=>{
      if(ev.target!==root || !route) return;
      if(['+','=','-','[',']','Home'].includes(ev.key)||ev.key.startsWith('Arrow'))interrupt();
      if(ev.key==='+'||ev.key==='=') zoom(1.4);
      else if(ev.key==='-') zoom(.72);
      else if(ev.key==='Home') reset();
      else if(ev.key==='['||ev.key===']') moveTo({...camera,yaw:camera.yaw+(ev.key==='['?-10:10)});
      else if(ev.key.startsWith('Arrow')) {
        const c=view();stop();home=false;
        const [x,y]=unproject(c,w/2+({ArrowLeft:-55,ArrowRight:55}[ev.key]||0),
          h/2+({ArrowDown:55,ArrowUp:-55}[ev.key]||0));
        camera=constrain({...camera,x,y});
        schedule();
      } else return;
      ev.preventDefault(); ev.stopPropagation();
    });
    return {show,focus,reset,destroy() {
      alive=false;stop();cancelAnimationFrame(frame);cancelAnimationFrame(flightFrame);
      if(observer) observer.disconnect(); else window.removeEventListener('resize',resize);
      motion.removeEventListener?.('change',paintMotion);
      engine.destroy();pointers.clear();root.remove();
    }};
  };
})();
