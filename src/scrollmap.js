// 经纬锚点、河道与地形底图共用同一个投影。标签可移位，实际点位不变。
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const snap = v => Math.round(v * 100) / 100;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const layouts = new WeakMap();
  const gap = (a, b) => Math.max(a.left-b.right, b.left-a.right, a.top-b.bottom, b.top-a.bottom);
  const vec = p => p.map(snap).join(' ');

  // At a shared place or in a dense cluster, prefer different directions for
  // neighbouring callouts. These are only tie-breakers, never geographic inputs.
  const nudges = [
    [[0,.45],[0,-.56],[0,.17],[0,0],[0,.42],[-.18,-.5],[.1,.53]],
    [[0,0],[0,0],[0,0],[-.2,-.58],[-.54,.45],[0,-.6],[.32,.55]],
    [[0,0],[0,0],[0,-.08],[-.14,.54],[.24,-.62],[0,0],[.2,-.32],[0,.4]]
  ];
  function solve(stations, screen, controls, sizes, rid) {
    const {left,right,top,bottom}=screen;
    const {radius,height,width,padding}=sizes;
    const box=(x,y,k)=>({
      left:x-width[k]/2,top:y-radius,right:x+width[k]/2,bottom:y+height
    });
    const target=stations.map(([x,y],i)=>{
      const [u,v]=nudges[rid]?.[i]||[0,0];
      const distance=Math.min(...stations.map(([p,q],j)=>i===j?Infinity:Math.hypot(x-p,y-q)));
      const strength=clamp(1.55-distance/(radius+height),0,1);
      return [x+u*width[i]*strength,y+v*(radius+height)*strength];
    });
    const spacing=radius+height+padding;
    const options=target.map(([x,y],i)=>{
      const spots=[], w=width[i];
      function tryAt(u,v) {
        u=clamp(u,left+w/2,right-w/2);
        v=clamp(v,top+radius,bottom-height);
        const b=box(u,v,i);
        if(controls.some(obstacle=>gap(b,obstacle)<3))return;
        let cost=(Math.hypot(u-x,v-y)/spacing)**2;
        for(const [j,[gx,gy]] of stations.entries()) {
          if(i===j) {
            if(Math.hypot(gx-u,gy-v)<radius*.76)cost-=.08;
            else if(gy>v+radius-4&&gy<=v+height+4&&Math.abs(u-gx)<w/2+3)cost+=.72;
          } else if(gx>b.left-3&&gx<b.right+3&&gy>b.top-3&&gy<b.bottom+3)cost+=.6;
        }
        spots.push({u,v,b,cost});
      }
      tryAt(...stations[i]);
      for(let j=-8;j<=8;j++)for(let k=-8;k<=8;k++)tryAt(x+j*spacing/5,y+k*spacing/5);
      for(let u=left+w/2;u<=right+w/2;u+=w+padding)for(let v=top+radius;v<=bottom;v+=spacing)tryAt(u,v);
      return spots.sort((a,b)=>a.cost-b.cost);
    });
    // Relax several starting orders. Hard bounds come first, then label spacing,
    // then distance to the anchor. Positions stay fixed when the station changes.
    let best=Infinity,result;
    for(let phase=0;phase<stations.length;phase++){
      const placed=[];
      let score=0;
      for(let j=0;j<stations.length;j++) {
        const i=(phase+j)%stations.length;
        let win,low=Infinity;
        for(const s of options[i]) {
          if(s.cost>=low)break;
          let cost=s.cost;
          for(const p of placed)if(p){
            const d=gap(s.b,p.b);
            if(d<padding)cost+=(padding-d)**2*(d<1?10:.025);
          }
          if(cost<low){low=cost;win=s}
        }
        if(!win)break;
        placed[i]=win;
        score+=low;
        if(score>=best)break;
        if(j===stations.length-1){best=score;result=placed.map(s=>[s.u,s.v])}
      }
    }
    return result||stations;
  }

  function fit({rid,route,intro}) {
    const w=$('game').clientWidth,h=$('game').clientHeight;
    const wide=matchMedia('(orientation:landscape) and (max-height:480px)').matches;
    const mobile=!wide&&(w<=760||h>w*1.08);
    const compact=wide||h<=590||w<=370||w<=760&&h<=700;
    const stops=route.stops;
    const label=compact?13:mobile?15:17;
    const sizes={
      radius:compact?21:mobile?26:31, height:compact?46:mobile?53:62,
      width:stops.map(s=>Math.max(46,label*s.place.length+(compact?17:mobile?23:30))),
      padding:compact?4:mobile?7:10
    };
    const viewTop=$('routes').getBoundingClientRect().bottom;
    const dock=$('log').getBoundingClientRect().top;
    const screen={
      left:mobile?5:Math.max(8,Math.min(intro.right+34,w-330)),
      right:w-(mobile?6:20),
      top:viewTop+(compact?10:mobile?15:24),
      bottom:(mobile?intro.top:dock)-(mobile?9:16)
    };
    const controls=[...document.querySelectorAll('.mapActions,.zoom,#player,.mapKey')].map(e=>e.getBoundingClientRect()).filter(r=>r.width&&r.height);
    const portrait=document.querySelector('.portrait')?.getBoundingClientRect();
    if(mobile&&portrait?.width)controls.push({left:portrait.left,right:portrait.right-10,top:portrait.top+12,bottom:h});
    if(!mobile)controls.push({left:0,top:intro.top-25,right:intro.right+27,bottom:h});
    const {left,right,top,bottom}=screen;
    // Local equirectangular coordinates. A single scale for both axes preserves
    // the west-east / south-north aspect ratio, even on tall phone screens.
    const lon=stops.map(s=>s.lon),lat=stops.map(s=>s.lat);
    const x0=Math.min(...lon),x1=Math.max(...lon),y0=Math.min(...lat),y1=Math.max(...lat);
    const midX=(x1+x0)/2,midY=(y1+y0)/2;
    const cos=Math.cos(midY*Math.PI/180);
    const padX=compact?32:mobile?40:60;
    const cx=(left+right)/2,cy=(top+bottom+sizes.radius-sizes.height)/2;
    const unit=Math.max(1,Math.min((right-left-2*padX)/((x1-x0)*cos||1),(bottom-top-sizes.height-sizes.radius-16)/(y1-y0||1)));
    const project=(x,y)=>[cx+(x-midX)*unit*cos,cy-(y-midY)*unit];
    const anchors=stops.map(s=>project(s.lon,s.lat));
    const tags=solve(anchors,screen,controls,sizes,rid);

    // The full pan domain matches the DEM. On very tall phones an uncharted
    // margin can extend under the page header and the opaque lesson panel.
    const dem=window.ELEVATION||{west:96,east:126,south:22,north:45};
    const [west,north]=project(dem.west,dem.north);
    const [east,south]=project(dem.east,dem.south);
    const baseX=Math.floor(Math.min(0,west)),baseY=Math.floor(Math.min(0,north));
    const baseW=Math.ceil(Math.max(w,east))-baseX,baseH=Math.ceil(Math.max(h,south))-baseY;
    const geo={
      west:midX+(baseX-cx)/(unit*cos),east:midX+(baseX+baseW-cx)/(unit*cos),
      north:midY-(baseY-cy)/unit,south:midY-(baseY+baseH-cy)/unit
    };
    const world=([x,y])=>[x-baseX,y-baseY];
    const projected=tags.map(p=>{const [x,y]=world(p);return [x*100/baseW,y*100/baseH]});
    const rivers=window.ELEVATION?.rivers;
    const tang=route.eras?.[0]?.path;
    const course=rid===1&&tang&&rivers?[...rivers.yellow.slice(0,rivers.yellow.findIndex(([x])=>x>=tang[0][0])),...tang]:[];
    const stream=course.map(p=>vec(world(project(...p)))).join('L');
    const frame='scale('+(1000/baseW)+' '+(625/baseH)+')';
    // Hydronyms are attached to actual river points. A screen-space offset
    // raises the lettering above the channel without relocating the line.
    const labels=[];
    for(const [name,lon,lat,river] of [
      ['长 江',112.2,30.2,'yangtze'],['长 江',116.03,29.76,'yangtze'],['黄 河',106.4,39.2,'yellow'],
      ['黄 河',112.96,34.94,'yellow'],['渭 水',106.96,34.4,'Wei'],['汉 水',112.4,32,'Han'],
      ['湘 江',112.97,27.5,'Xiang'],['嘉 陵 江',106.39,31.8,'Jialing'],['汾 水',111.91,37.0,'Fen'],
      ['洞庭湖',112.78,29,'lake'],['鄱阳湖',116.28,29.28,'lake'],
      ['秦 岭',108.22,33.47],['祁连山',100.56,38.48],['巴 山',108.75,32.51],
      ['太行山',113.71,37.1],['关 中',108.6,34.8],['河 套',107.89,40.57],
      ['江 南',118.6,29.4],['蜀 地',104.72,30.28],['齐 鲁',118.3,36.3],['三 峡',110.21,30.94]
    ]){
      const line=river&&river!=='lake'?(rivers?.[river]||dem.tributaries?.filter(t=>t.name===river).flatMap(t=>t.path)):null;
      if(river&&river!=='lake'&&!line?.length)continue;
      const dist=([a,b])=>Math.hypot((a-lon)*cos,b-lat);
      const p=line?line.reduce((a,b)=>dist(a)<dist(b)?a:b):[lon,lat];
      labels.push({name,water:!!river,lift:!!line,p:world(project(...p))});
    }
    layouts.set(projected,{frame,dots:anchors.map(world),tags:tags.map(world),stream,baseW,baseH,sizes,labels,compact});
    $('world').dataset.chart=compact?'small':mobile?'phone':'large';
    return {baseW,baseH,baseX,baseY,projected,frame:geo};
  }

  function path(pts,i,rid,passed,idx) {
    const layout=layouts.get(pts);
    if(!layout)return '';
    const {dots,tags,stream,frame}=layout;
    const el=(cls,d,extra='')=>'<path class="'+cls+'" d="M'+d+'" '+extra+'/>';
    let out='';
    if(i===0&&stream)out+='<g class="chart-water" transform="'+frame+'">'+['bank','flow','light'].map(k=>el(k,stream)).join('')+'</g>';
    if(i===0)out+='<g class="chart-names" transform="'+frame+'"></g>';
    const active=idx===i+1,lit=passed(i)&&passed(i+1);
    out+='<g class="leg'+(active?' current':'')+(lit?' lit':'')+'" transform="'+frame+'">';
    if(rid!==1) {
      const [x,y]=dots[i],[u,v]=dots[i+1];
      // A chronological chord, never a guessed road bending across a province.
      const d=vec([x,y])+'L'+vec([u,v]);
      out+=['edge','gold','trail'].map(k=>el(k,d,k==='trail'&&active?'pathLength="100"':'')).join('');
      if((active||idx===0&&i===0)&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
        out+=el('spark',d,'pathLength="100"');
        out+='<g class="flight"><animateMotion path="M'+d+'" rotate="auto" dur="2.8s" repeatCount="indefinite"/><path d="M-5 -4L6 0L-5 4L-3 0Z"/></g>';
      }
    }
    out+='</g>';
    if(i===dots.length-2) {
      out+='<g class="chart-links" transform="'+frame+'">';
      dots.forEach(([x,y],n)=>{
        const [u,v]=tags[n],d=vec([x,y])+'L'+vec([u,v]);
        out+='<g data-tip="'+n+'" class="'+(n===idx?'focused':'')+'">'+el('under',d)+el('leader',d)+'<circle cx="'+snap(x)+'" cy="'+snap(y)+'" r="4"/></g>';
      });
      out+='</g>';
    }
    return out;
  }
  // As the user zooms in, bring callouts back to their true anchor when there
  // is enough room. Resolve nearby pairs in screen pixels to keep labels clickable.
  function align(pts, zoom) {
    const layout=layouts.get(pts);
    if(!layout||!zoom)return;
    const pins=$('places').children;
    if(layout.last===pins[0]&&layout.scale===zoom)return;
    layout.last=pins[0];layout.scale=zoom;
    const {dots,tags,sizes,baseW,baseH}=layout;
    const {width,radius,height,padding}=sizes;
    const lines=$('paths').querySelectorAll('[data-tip]');
    const shift=Math.max(0,1-(zoom-1)*.55);
    const xy=dots.map(([x,y],i)=>[x*zoom+(tags[i][0]-x)*shift,y*zoom+(tags[i][1]-y)*shift]);
    if(zoom>1)for(let pass=0;pass<8;pass++) {
      let changed=false;
      for(let i=0;i<xy.length;i++)for(let j=0;j<i;j++){
        const dx=xy[j][0]-xy[i][0],dy=xy[j][1]-xy[i][1];
        const overlapX=(width[i]+width[j])/2+padding*.6-Math.abs(dx);
        const overlapY=height+radius+padding*.6-Math.abs(dy);
        if(overlapX<=.03||overlapY<=.03)continue;
        const axis=overlapX<overlapY?0:1;
        const travel=(axis?Math.sign(dy||1)*overlapY:Math.sign(dx||1)*overlapX)*.51;
        xy[i][axis]-=travel;xy[j][axis]+=travel;
        changed=true;
      }
      if(!changed)break;
    }
    for(let i=0;i<xy.length;i++){
      if(!pins[i]||!lines[i])continue;
      const at=xy[i].map(v=>v/zoom);
      pins[i].style.left=100*at[0]/baseW+'%';
      pins[i].style.top=100*at[1]/baseH+'%';
      const d='M'+vec(dots[i])+'L'+vec(at);
      const [under,leader,point]=lines[i].children;
      under.setAttribute('d',d);leader.setAttribute('d',d);
      point.setAttribute('r',4/zoom);
    }
    const font=layout.compact?11:sizes.radius<30?12:16;
    const rows=[];
    let names='';
    for(const {name,water,lift,p} of layout.labels){
      const x=p[0]*zoom,y=p[1]*zoom-(lift?font:0);
      const near=(u,v)=>Math.abs(x-u)<font*3&&Math.abs(y-v)<font*1.8;
      if(rows.some(([u,v,n])=>near(u,v)||name===n&&Math.hypot(u-x,v-y)<170))continue;
      if(dots.some(([u,v])=>near(u*zoom,v*zoom)))continue;
      if(xy.some(([u,v],i)=>Math.abs(u-x)<width[i]*.5+font*2&&y>v-radius-font&&y<v+height+font))continue;
      rows.push([x,y,name]);
      names+='<text class="'+(water?'water':'range')+'" x="'+snap(x/zoom)+'" y="'+snap(y/zoom)+'" font-size="'+snap(font/zoom)+'">'+name+'</text>';
    }
    $('paths').querySelector('.chart-names').innerHTML=names;
  }
  window.ScrollMap={fit,path,align};
})();
