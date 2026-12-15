/* 大唐诗路 • themed keepsakes, offline PNG, real-time 9:16 motion card. */
(() => {
  'use strict';
  const W = 1080, H = 1920, PI = Math.PI, TWO = PI * 2;
  const duration = 8000;
  const brush = 'Brush, "Kaiti SC", KaiTi, STKaiti, serif';
  const song = '"Songti SC", STSong, SimSun, "Noto Serif CJK SC", serif';
  const ink = '#113c38', paper = '#fff3d4', red = '#a72e1b';
  const limit = t => Math.max(0, Math.min(1, t));
  const ramp = (v, a, b) => limit((v - a) / (b - a));
  const ease = t => 1 - Math.pow(1 - t, 3);
  const art = new URL('assets/journey/', document.baseURI);
  const images = new Map();
  let manifest;
  function script(name) {
    return new Promise((resolve, reject) => {
      const el = document.createElement('script');
      el.src = new URL(name, art).href;
      el.onload = () => { el.remove(); resolve(); };
      el.onerror = () => { el.remove(); reject(Error('分享素材加载失败 ' + name)); };
      document.head.appendChild(el);
    });
  }
  async function source(name) {
    if (art.protocol !== 'file:') return new URL(name, art).href;
    if (!manifest) manifest = script('poster.js').catch(error => { manifest = null; throw error; });
    await manifest;
    const part = window.JourneyPosterSources?.[name];
    if (!part && window.JourneyPosterImages) {
      // Legacy two-image single bundle.
      if (name === 'tang.webp') return window.JourneyPosterImages[0];
      if (name === 'cast.webp') return window.JourneyPosterImages[1];
    }
    if (!part) throw Error('缺少离线素材 ' + name);
    await script(part);
    const src = window.JourneyPosterAssets[name];
    delete window.JourneyPosterAssets[name];
    if (!src) throw Error('分享素材解码失败 ' + name);
    return src;
  }
  function load(name) {
    if (images.has(name)) return images.get(name);
    const pending = source(name).then(src => new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(Error('分享图片缺失 ' + name));
      img.src = src;
    })).then(img => {
      // Bound the number of decoded character sheets held by the page.
      while (images.size > 4) images.delete(images.keys().next().value);
      return img;
    }).catch(err => { images.delete(name); throw err; });
    images.set(name, pending);
    return pending;
  }
  async function media({poem,artwork}) {
    await document.fonts?.load('96px Brush', '大唐诗路').catch(() => {});
    if (artwork) return [artwork,false,0];
    // PoetryArt also provides a map fallback. It must not leak another
    // poem's image onto a keepsake when the selected work has no station.
    if (window.PoetryArt?.ids.includes(poem.id)) {
      const frame = window.PoetryArt.get(poem.id);
      const name = frame.scene.split('/').at(-1);
      if (/^journey-\d+\.webp$/.test(name)) {
        try {return [await load(name),true,frame.cell];} catch (_) { /* try the reader below */ }
      }
    }
    if (window.PoemPaint?.canvas) {
      try {return [await window.PoemPaint.canvas(poem.id),false,0];} catch (_) { /* typography alone */ }
    }
    return null;
  }

  // Selected couplet, mounting, horizontal crop alignment, ground, surface,
  // motion, and an editorial caption. Only the large characters quote a poem.
  const plates = {
    4:  [2,'leaf',.79,'#73332d','#ffebcc','mist','将南国的一颗红豆，送给远方的人'],
    6:  [2,'panels',.67,'#133d36','#f9eaca','mist','听见人声，看见一束斜阳'],
    7:  [0,'silk',.81,'#173d36','#e6ecd8','leaves','王维抚琴，明月穿过竹林'],
    11: [2,'arch',.78,'#11283b','#f8ead3','moon','月在窗前，家在远方'],
    18: [2,'leaf',.82,'#6c3a32','#f9ebd3','blossom','鸟鸣催人醒，春雨落花间'],
    20: [2,'mount',.81,'#1f3541','#f4f3eb','snow','千山无鸟，江上独留一舟'],
    46: [2,'mount',.55,'#193349','#ffe7b8','rain','想象重逢那天，谈起今夜的雨'],
    68: [2,'mount',.62,'#122b41','#ffebc7','ember','夜泊枫桥，钟声越水而来'],
    89: [2,'moon',.86,'#123d3a','#f3eaca','mist','雨后的松林，石上的清泉'],
    294:[2,'arch',.87,'#112440','#feefce','moon','夜露湿了罗袜，帘内仍望秋月'],
    313:[2,'leaf',.69,'#63312a','#fae7c9','mist','母亲多缝一针，便多牵挂一分'],
    101:[2,'moon',.96,'#154c47','#faf0d8','current','荆门山外，故乡的水一路送我'],
    258:[4,'leaf',.98,'#66372f','#f9eacc','willow','金陵友人举杯，临行人问流水'],
    39: [2,'column',.70,'#102f41','#fff1cc','wisteria','烟花三月，李白送孟浩然去广陵'],
    287:[0,'silk',.85,'#7d3027','#f9e2cb','peony','沉香亭畔，人面与牡丹相映'],
    255:[2,'panels',.73,'#392322','#ffecd2','geese','宣州楼上，秋雁载走饯别意'],
    40: [2,'horizon',.76,'#0e3a43','#fff4df','rapids','白帝城外，一叶轻舟穿过三峡'],
    256:[9,'mount',.74,'#164340','#f7efda','spray','把庐山的瀑布，寄给卢虚舟'],
    277:[0,'horizon',.93,'#3f291e','#ffeeca','sand','凉州笛声远，游子想起故乡的柳'],
    59: [2,'silk',.96,'#254354','#e0e7e4','snow','三春仍见雪，征人又到黑山'],
    69: [2,'column',.87,'#121e36','#fbe8bf','moon','无定河边，故乡还有人在等'],
    2:  [0,'mount',.84,'#5b271a','#ffdfac','current','从鹳雀楼望出去，河山还在远处'],
    203:[2,'moon',.79,'#24484f','#ebebdd','rain','太华云开，驿路通向远方'],
    263:[12,'panels',.96,'#322d28','#ffe7bc','rain','李颀送陈章甫，风浪留住了船'],
    293:[4,'arch',.93,'#172742','#ffe1ad','lantern','岑夫子、丹丘生，把酒共对明月'],
    227:[6,'column',.80,'#233347','#ffeaca','mist','青年杜甫，遥望齐鲁青山'],
    117:[4,'panels',.86,'#233930','#f5e7c5','blossom','长安草木深，杜甫盼家书'],
    114:[2,'arch',.90,'#101c38','#f7e6c4','ember','秦州秋夜，杜甫思念离散的弟弟'],
    192:[2,'leaf',.98,'#183d32','#f1e7c8','leaves','成都武侯祠，杜甫追怀诸葛亮'],
    189:[2,'horizon',.67,'#254332','#fff3d6','willow','捷报传到梓州，一家人盼着还乡'],
    190:[2,'silk',.93,'#5b291e','#f9e8c8','maple','夔州秋风起，杜甫独自登台'],
    109:[4,'mount',.97,'#293649','#f0ecd8','snow','岳阳楼外，孤舟泊在洞庭的风里'],
    49: [2,'moon',.97,'#703540','#fae7d9','blossom','江南落花时，杜甫重逢李龟年']
  };
  const themes = {
    night:['#172846','#f5e7c8','moon'], orchard:['#72333b','#fae9d6','blossom'],
    rain:['#1e3843','#e7e9dd','rain'], wood:['#103d36','#f7edd5','leaves'],
    sky:['#204445','#f6ebd6','mist'], river:['#123948','#ffedc7','current'],
    autumn:['#55291d','#ffeac7','maple'], north:['#43302a','#ffedc6','sand'],
    frost:['#19374a','#eeeae1','snow'], music:['#392138','#feebcf','lantern']
  };
  function edition(poem) {
    if (plates[poem.id]) return plates[poem.id];
    const text=poem.title+poem.lines.join('')+poem.places?.[0]+poem.scenes?.[0];
    const match=[
      [/雪|冰河|寒冬/,'frost'],[/雨|霖/,'rain'],[/月|夜|烛/,'night'],[/花|春|桃|红豆|相思/,'orchard'],
      [/琴|笛|琵琶|听音/,'music'],[/秋|枫|落叶/,'autumn'],[/沙漠|边塞|黄沙/,'north'],
      [/江|舟|帆|海|河|渡/,'river'],[/松|竹|林|草|柳/,'wood']
    ].find(([re])=>re.test(text));
    const key=match?.[1]||'sky';
    const mounts=key==='night'?['arch','panels','moon']:key==='orchard'?['leaf','panels','moon']:['panels','horizon','mount','leaf'];
    let layout=mounts[(poem.id+poem.title.length)%mounts.length];
    // Split screens suit mountain views, but a divider can cut through a face.
    if(layout==='panels'&&window.PoemPaint?.scene(poem.id)?.indoor)layout='mount';
    const caption=poem.tip?.replace(/。$/,'');
    const topic=[poem.scenes?.[0],poem.places?.[0]].filter(Boolean).join('　·　');
    return [0,layout,.79,...themes[key],caption||topic];
  }
  function canvas(width, opaque=false) {
    const el = document.createElement('canvas');
    el.width = width;
    el.height = width * H / W;
    const g = el.getContext('2d', {alpha: !opaque});
    if (!g) throw Error('当前设备无法绘制分享卡');
    g.scale(width / W, width / W);
    g.imageSmoothingQuality = 'high';
    return g;
  }
  function shade(gradient, ...stops) {
    for (const [at, color] of stops) gradient.addColorStop(at, color);
    return gradient;
  }
  function dot(g, x, y, r, fill) {
    g.beginPath(); g.arc(x,y,r,0,TWO); g.fillStyle=fill; g.fill();
  }
  function line(g, x,y,u,v, color, width=2) {
    g.strokeStyle=color; g.lineWidth=width;
    g.beginPath(); g.moveTo(x,y); g.lineTo(u,v); g.stroke();
  }
  function type(g,text,x,y,size,color,family=brush,align='center',max=W) {
    g.textAlign=align; g.textBaseline='middle'; g.fillStyle=color;
    g.font=size+'px '+family;
    const measured=g.measureText(text).width;
    if (measured>max) g.font=Math.floor(size*max/measured)+'px '+family;
    g.fillText(text,x,y);
  }
  function seal(g, x, y, chars, zoom=1) {
    g.save();
    g.translate(x,y); g.rotate(-.042); g.scale(zoom,zoom);
    g.lineJoin='round'; g.strokeStyle=g.fillStyle=red;
    g.lineWidth=7; g.strokeRect(-29,-48,58,96); g.fillRect(-29,-48,58,96);
    g.lineWidth=2; g.strokeStyle=paper; g.strokeRect(-26,-45,52,90);
    type(g,chars[0],0,-21,42,paper); type(g,chars[1],0,21,42,paper);
    for (let i=0;i<80;++i) dot(g,(i*71)%64-32,(i*121)%101-50,1.3,'#ffecca60');
    g.restore();
  }
  // Form the picture aperture before drawing. One painting per poem, always
  // aspect-preserving. The illustrations in the journey atlases have a gutter.
  function picture(g,src,x,y,w,h,focus) {
    const [img,atlas,cell]=src;
    const iw=(img.naturalWidth||img.width)/(atlas?2:1);
    const ih=(img.naturalHeight||img.height)/(atlas?2:1);
    const gap=atlas?5:0, ratio=Math.max(w/(iw-2*gap),h/(ih-2*gap));
    const sw=w/ratio, sh=h/ratio;
    const sx=(cell%2)*iw+gap+(iw-2*gap-sw)*focus;
    const sy=Math.floor(cell/2)*ih+(ih-sh)/2;
    g.drawImage(img,sx,sy,sw,sh,x,y,w,h);
  }

  // Thin gilt linework follows the mounting, never the words.
  function diamond(g,x,y,r,c) {
    g.save();g.translate(x,y);g.rotate(PI/4);
    g.fillStyle=c;g.fillRect(-r*.7,-r*.7,r*1.4,r*1.4);g.restore();
  }
  function ornament(g,x,y,r,c) {
    g.save();g.translate(x,y);g.lineWidth=1.8;g.strokeStyle=c;
    for(let i=0;i<8;i++){
      g.rotate(PI/4);
      g.beginPath(); g.moveTo(0,-r*.21);
      g.bezierCurveTo(-r*.46,-r*.65,0,-r*.71,0,-r);
      g.bezierCurveTo(0,-r*.71,r*.46,-r*.65,0,-r*.21);g.stroke();
    }
    dot(g,0,0,r*.1,c);g.restore();
  }
  function tide(g,y,strength,c,phase) {
    g.save();g.strokeStyle=c;
    for(let i=0;i<13;i++) {
      g.lineWidth=i===0?2:1.3;
      g.beginPath();
      for(let x=-10;x<W+20;x+=6){
        const t=x/149+i*.08+phase;
        const dy=strength*(Math.sin(t)+.46*Math.sin(t*1.76-i*.09+phase));
        g.lineTo(x,y+i*5+dy);
      }
      g.stroke();
    }
    g.restore();
  }
  function frame(g,c) {
    g.save();g.strokeStyle=c;g.lineWidth=2.3;
    g.strokeRect(36,36,W-72,H-72);
    for(const x of [-1,1])for(const y of [-1,1]){
      g.save();g.translate(x===1?36:W-36,y===1?36:H-36);g.scale(x,y);
      g.beginPath();g.moveTo(88,12);g.lineTo(30,12);g.lineTo(30,30);g.lineTo(12,30);g.lineTo(12,88);g.stroke();
      diamond(g,12,12,5,c);
      g.restore();
    }
    g.restore();
  }
  function mounting(g,src,mode,focus,gold,deep,cream,random){
    const pale=['silk','moon','leaf'].includes(mode);
    const ground=pale?cream:deep;
    g.fillStyle=ground;g.fillRect(0,0,W,H);
    const wash=shade(g.createRadialGradient(736,661,20,540,734,1150),
      [0,pale?'#fffdf1be':'#ddab7f30'],[1,pale?'#bd8a5320':'#000b1418']);
    g.fillStyle=wash;g.fillRect(0,0,W,H);
    g.save();
    for(let i=0;i<20000;i++){
      const x=random()*W,y=random()*H;
      g.fillStyle=random()>.4?'#3c281011':'#fff9dc17';
      g.fillRect(x,y,1+random()*3.5,.6+random()*1.4);
    }
    for(let i=0;i<420;i++) {
      const v=random(),x=random()*W,y=random()*H;
      if(x>145&&x<935&&random()>.23)continue;
      diamond(g,x,y,1+Math.pow(v,5)*5,gold+'88');
    }
    g.restore();
    // Mountain gate, lobed silk leaf, round moon window, album panel.
    if(mode==='moon'||mode==='arch'||mode==='leaf'||mode==='silk'){
      const shapes={
        moon:[540,896,414,414],arch:[540,591,443,393],
        leaf:[540,596,467,389],silk:[707,744,392,560]
      };
      const [x,y,a,b]=shapes[mode];
      tide(g,y+b*.62,28,gold+'60',focus*5);
      tide(g,y-b*.47,13,gold+'4d',PI*focus);
      function outline(grow){
        g.beginPath();
        if(mode==='moon'){
          g.arc(x,y,a+grow,0,TWO);
        }else if(mode==='arch'){
          g.moveTo(x-a-grow,y+b+grow);g.lineTo(x-a-grow,y-40);
          g.bezierCurveTo(x-a-grow,y-b*.85-grow,x-210,y-b-grow,x,y-b-grow);
          g.bezierCurveTo(x+210,y-b-grow,x+a+grow,y-b*.85-grow,x+a+grow,y-40);
          g.lineTo(x+a+grow,y+b+grow);
        }else if(mode==='silk'){
          g.rect(x-a-grow,y-b-grow,(a+grow)*2,(b+grow)*2);
        }else{
          for(let i=0;i<=240;i++){
            const u=i*TWO/240;
            const r=1-.082*(1-Math.cos(u*8));
            g.lineTo(x+Math.cos(u)*(a*r+grow),y+Math.sin(u)*(b*r+grow));
          }
        }
        g.closePath();
      }
      g.save();outline(0);g.clip();
      picture(g,src,x-a,y-b,a*2,b*2,focus);
      g.restore();
      g.strokeStyle=gold;g.lineWidth=3;outline(1);g.stroke();
      g.lineWidth=1.8;outline(12);g.stroke();
      if(mode==='arch'){
        for(const side of [-1,1]){
          const xx=x+side*(a+11);
          diamond(g,xx,y-36,11,gold);diamond(g,xx,y+b+11,11,gold);
        }
      }else if(mode==='moon'){
        g.beginPath();g.arc(x,y,a+31,PI*1.32,PI*2.03);g.stroke();
        g.beginPath();g.arc(x,y,a+31,PI*.32,PI*1.03);g.stroke();
        for(const t of [.32,1.32])ornament(g,x+(a+31)*Math.cos(PI*t),y+(a+31)*Math.sin(PI*t),19,gold);
      }
    }else if(mode==='panels'){
      // A continuous panoramic painting behind the three leaves of a screen.
      g.save();g.beginPath();
      const cuts=[81,331,741,999];
      for(let i=0;i<3;i++){
        const x=cuts[i]+7,y=i===1?205:274,w=cuts[i+1]-cuts[i]-14,h=1176-2*y;
        g.strokeStyle=gold+'cb';g.lineWidth=2.6;
        g.strokeRect(x-3,y-3,w+6,h+6);
        g.rect(x,y,w,h);
      }
      g.clip();picture(g,src,81,205,918,766,focus);g.restore();
      line(g,91,219,292,219,gold+'99');
      line(g,788,219,989,219,gold+'99');
      diamond(g,305,219,6,gold);diamond(g,775,219,6,gold);
    }else if(mode==='column'||mode==='horizon'){
      const col=mode==='column';
      const h=col?1324:1130;
      picture(g,src,0,0,W,h,focus);
      g.fillStyle=shade(g.createLinearGradient(0,0,0,h),
        [0,deep+'ed'],[.11,deep+'92'],[.22,deep+'00'],[col?.68:.61,deep+'00'],[1,deep]);
      g.fillRect(0,0,W,h+1);
      g.fillStyle=shade(g.createLinearGradient(0,h-5,0,h+146),[0,deep],[1,deep+'00']);
      g.fillRect(0,h-5,W,151);
      if(col){
        g.fillStyle=shade(g.createLinearGradient(0,0,535,0),[0,deep+'dc'],[.52,deep+'aa'],[1,deep+'00']);
        g.fillRect(0,0,535,h);
      }
    }else {
      // Open scroll or text-only special edition if a file is unavailable.
      tide(g,939,50,gold+'50',focus*5);
      tide(g,390,21,gold+'50',focus*3);
      if(src) {
        const top=src[1]?554:594,bottom=src[1]?1294:1240;
        picture(g,src,0,top,W,bottom-top,focus);
        for(const y of [top-3,bottom+3]){
          line(g,0,y,W,y,gold,4);line(g,0,y+(y<900?-11:11),W,y+(y<900?-11:11),gold+'86',2);
        }
      } else {
        ornament(g,540,788,145,gold+'92');
      }
    }
  }

  function compose(params,src,width) {
    const {route,index,poem,done,days,date}=params;
    const stop=route?.stops[index];
    const [preferred,mount,focus,deep,cream,motif,caption]=edition(poem);
    const mode=src?(params.mount||mount):'text';
    const column=mode==='column'||mode==='silk';
    const pale=['moon','silk','leaf'].includes(mode);
    const gold=pale?'#997038':'#edc77f';
    const accent=pale?'#7a4e27':'#f4d296';
    const fg=pale?deep:cream;
    const offset=Math.min(Math.max(0,params.verse??preferred),poem.lines.length-2);
    const quote=poem.lines.slice(offset,offset+2).map(s=>Array.from(s.replace(/[，。！？；、：]/gu,'')));
    let state=90123+poem.id;
    function random() {
      state=Math.imul(state,16807)>>>0;
      return state/4294967296;
    }
    const base=canvas(width,true);
    mounting(base,src,mode,focus,gold,deep,cream,random);
    // Header, plate title, story fragment and colophon stay crisp at 9:16.
    frame(base,gold+'d7');
    const shadowed=mode==='column'||mode==='horizon';
    base.save();
    if(shadowed){base.shadowColor='#0a1218';base.shadowBlur=12*width/W}
    type(base,'大唐诗路',90,107,59,fg,brush,'left');
    seal(base,364,110,'诗笺',.58);
    const folio=stop?stop.place+'　·　'+route.name+' '+String(index+1).padStart(2,'0'):'诗词长廊　·　第 '+String(poem.id).padStart(3,'0')+' 首';
    type(base,folio,990,110,37,fg,song,'right',550);
    base.restore();
    // Two exceptionally long titles need syntactic breaks. Keep every
    // character of the selected edition and only replace the small caption.
    const title=Array.from(poem.title);
    const split=poem.id===113?[0,16,31]:poem.id===166?[0,14]:[0,Math.ceil(title.length/2)];
    const footerY=1378;
    if(split.length!==3)for(const sign of [-1,1]) {
      const x=540+sign*389;
      line(base,x,footerY,x+sign*57,footerY,gold+'c0',2);
      diamond(base,x,footerY,6,gold);
    }
    const story=params.caption||caption;
    if(split.length===3) {
      ornament(base,540,1315,14,gold);
    }else if(story.length<=18){
      type(base,story,540,footerY,41,accent,song,'center',737);
    }else{
      // Keep the poem's own reading note intact, including long tips.
      const mid=Math.ceil(story.length/2);
      const breaks=Array.from(story.matchAll(/[，。！；？]/g),m=>m.index+1)
        .filter(i=>Math.abs(i-mid)<=5).sort((a,b)=>Math.abs(a-mid)-Math.abs(b-mid));
      const cut=breaks[0]||mid;
      type(base,story.slice(0,cut),540,1355,36,accent,song,'center',735);
      type(base,story.slice(cut),540,1399,36,accent,song,'center',735);
    }
    if(title.length<=15){
      type(base,poem.title,540,1493,Math.min(100,929/title.length),fg,brush,'center',927);
    }else{
      const parts=split.map((at,i)=>title.slice(at,split[i+1]));
      const size=Math.min(61,913/Math.max(...parts.map(v=>v.length)));
      parts.forEach((part,i)=>type(base,part.join(''),540,1528-73*(parts.length-i-1),size,fg,brush,'center',925));
    }
    const name='唐　'+poem.author;
    type(base,name+(stop?'　·　'+stop.year:''),540,1617,44,fg,song,'center',864);
    line(base,90,1716,510,1716,gold+'9b',2);
    line(base,570,1716,990,1716,gold+'9b',2);
    ornament(base,540,1716,16,gold);
    const message=done?'已通关  ·  累计打卡 '+days+' 天':params.kept?'今日赏读  ·  '+poem.genre:'邀你同行  ·  一起读唐诗';
    type(base,message,90,1800,40,fg,song,'left',584);
    type(base,date,990,1799,42,accent,'Georgia, serif','right',270);

    // The column position and seals avoid the focal point of each painting.
    const stamps=canvas(width);
    if(shadowed){
      stamps.shadowBlur=9*width/W; stamps.shadowColor='#041a1c';
      stamps.shadowOffsetY=3*width/W;
    }
    const max=Math.max(...quote.map(q=>q.length));
    const step=column?Math.min(mode==='silk'?97:122,853/max):
      Math.min(mode==='moon'?122:141,777/max);
    const rowY={moon:249,leaf:1074,arch:1090,panels:1087,horizon:1030,mount:261,text:446};
    let sx,sy;
    const rows=[];
    if(column){
      const start=mode==='silk'?281:258;
      const x=mode==='silk'?235:298;
      for(let j=0;j<2;j++){
        const cx=x-(mode==='silk'?114:148)*j;
        const y=start+j*93+(815-step*max)*.17;
        rows.push([cx,y,0,step]);
      }
      sx=rows[1][0];sy=rows[1][1]+(quote[1].length-.5)*step+85;
    }else{
      const y=rowY[mode];
      for(let j=0;j<2;j++){
        const xx=540-(quote[j].length-1)*step/2;
        // The reading order remains left to right in the horizontal mounts.
        rows.push([xx+(j?31:-31),y+(mode==='horizon'?157:141)*j,step,0]);
      }
      sx=955;sy=rows[0][1];
    }
    const glyphs=[];
    quote.forEach((phrase,j)=>phrase.forEach((ch,i)=>{
      const [cx,cy,dx,dy]=rows[j];
      const x=cx+i*dx+(column?Math.sin(i*1.33)*3:0);
      const y=cy+i*dy+(column?0:Math.cos(i*.93)*2);
      const sz=step*.91;
      type(stamps,ch,x,y,sz,fg);
      glyphs.push({x,y,sz});
    }));
    const particles=Array.from({length:motif==='rain'?112:motif==='snow'?114:44},()=>({
      u:random(),v:random(),angle:random()*TWO,size:random()*.9+.15,
      phase:random(), wind:random()*.8+.2
    }));
    function lettering(g,t) {
      const drawAt=450, finish=3370, stampAt=3810;
      const unit=(finish-drawAt)/glyphs.length;
      if (t>=finish+350) g.drawImage(stamps.canvas,0,0,W,H);
      else glyphs.forEach(({x,y,sz},i)=>{
        const level=ease(ramp(t,drawAt+i*unit,drawAt+i*unit+350));
        if (level<=0) return;
        const n=sz*1.09,h=level*n,xx=x-n*.5,yy=y-n*.5;
        g.drawImage(stamps.canvas,xx*width/W,yy*width/W,n*width/W,h*width/W,xx,yy,n,h);
        if(level<.98) {
          g.save(); g.globalAlpha=.85*(1-level);
          dot(g,x,yy+h,5,'#e9af48'); g.restore();
        }
      });
      if(t<stampAt)return;
      const press=ramp(t,stampAt,stampAt+340);
      g.save();
      g.globalAlpha=limit(press*2);
      seal(g,sx,sy,done||params.kept?'已读':'共读',.82+Math.pow(1-press,3)*.46-.05*Math.sin(PI*press));
      g.restore();
      const ring=ramp(t,stampAt+144,stampAt+988);
      if(ring>0&&ring<1) {
        g.save();g.globalAlpha=(1-ring)*.75;
        g.beginPath();g.arc(sx,sy,29+ease(ring)*72,0,TWO);
        g.lineWidth=2;g.strokeStyle=gold;g.stroke();
        for(let n=0;n<19;n++){
          const a=n*2.4,r=42+ease(ring)*(90+21*Math.sin(a*5));
          dot(g,sx+r*Math.cos(a),sy+r*Math.sin(a),3.5,gold);
        }
        g.restore();
      }
    }
    function sky(g,q) {
      const motion=src?motif:'mist';
      const top=mode==='moon'?486:mode==='mount'?560:174;
      const left=column?322:57;
      const bottom=['leaf','panels','arch'].includes(mode)?988:mode==='horizon'?940:1305;
      const width=W-left-56,height=bottom-top;
      g.save();
      g.beginPath();g.rect(left,top,width,height);g.clip();
      for(let i=0;i<particles.length;i++) {
        const {u,v,size,phase,angle,wind}=particles[i];
        const z=(v+q*(.36+size*.52))%1;
        const wave=Math.sin(TWO*(phase+q));
        const x=left+(u*width+q*wind*185+wave*32+width)%width,y=top+z*height;
        g.save();
        g.globalAlpha=.79*(1-Math.abs(z-.5)*1.78);
        if(motion==='rain') {
          const yy=top+(v+q*(1.6+size*1.8))%1*height;
          line(g,x,yy,x-6*size,yy+37*size,'#d6edfdcc',size*1.7);
        }else if(['leaves','blossom','peony','willow','wisteria','maple'].includes(motion)){
          g.translate(x,y);g.rotate(angle+q*TWO*wind+wave);
          g.scale(size*(.73+.26*wave),size);
          g.beginPath();g.moveTo(0,0);
          if(motion==='maple'){
            for(let k=0;k<10;k++){
              const a=k*PI/5,r=k%2===0?21:9;
              g.lineTo(r*Math.cos(a),r*Math.sin(a));
            }
            g.fillStyle=u<.5?'#d6641e':'#b73916';
          }else if(motion==='willow'||motion==='leaves'){
            g.quadraticCurveTo(-6,-18,3,-23);g.quadraticCurveTo(10,-14,0,0);
            g.fillStyle=motion==='willow'?'#fcf4de':u<.5?'#98b553':'#365c3a';
          }else{
            g.bezierCurveTo(-10,-7,-11,-23,-1,-18);
            g.bezierCurveTo(9,-27,12,-9,0,0);
            g.fillStyle=motion==='wisteria'?(u<.5?'#deb1e5':'#fbddd4'):u<.4?'#ffd3cc':'#cd5961';
          }
          g.fill();
        } else if(motion==='snow') {
          dot(g,x,y,4.6*size,'#fffefd');
        } else if(motion==='sand') {
          const xx=left+(u*width+q*wind*1590)%width;
          line(g,xx,y,xx-25*size,y+2*size,'#e5b659',size*2);
        } else if(motion==='current'||motion==='rapids') {
          const xx=left+width*(.29+.46*u+wave*.02), yy=top+height*(.66+.18*phase)+wave*6;
          line(g,xx,yy,xx+30*size,yy,'#fff3c9',size*2.4);
        } else if(motion==='spray') {
          dot(g,left+width*(.36+.21*u)+wave*16,y,3*size,'#f1f6fe');
        } else {
          dot(g,x,bottom-z*height,size*(4+2*wave),motion==='moon'?'#fffce4':'#ffd783');
        }
        g.restore();
      }
      g.restore();
    }
    function frameCard(g,t) {
      const gate=ease(Math.min(ramp(t,0,562),1-ramp(t,7730,duration)));
      // Keep the opening and closing frames legible in messaging thumbnails.
      const edge=(1-gate)*W*.12;
      if(edge>.1) {
        g.fillStyle=deep;g.fillRect(0,0,W,H);
        g.save();g.beginPath();g.rect(edge,0,W-edge*2,H);g.clip();
      }
      g.drawImage(base.canvas,0,0,W,H);
      sky(g,t/duration);
      lettering(g,t);
      if(edge>.1) {
        g.restore();
        for(const x of [edge,W-edge]) {
          const grad=shade(g.createLinearGradient(x-9,0,x+9,0),
            [0,'#673916'],[.33,'#efca89'],[.5,'#fff4bf'],[1,'#774117']);
          g.fillStyle=grad;g.fillRect(x-9,0,18,H);
        }
      }
    }
    return {frame:frameCard, dispose() {base.canvas.width=0;stamps.canvas.width=0;}};
  }

  window.makePoster = async function(params) {
    const layers=compose(params,await media(params),W);
    const g=canvas(W,true);
    try {
      layers.frame(g,6280);
      return await new Promise((resolve,reject)=>{
        g.canvas.toBlob(blob=>blob?resolve(blob):reject(Error('诗笺导出失败')),'image/png');
      });
    } finally {
      layers.dispose();
      g.canvas.width=0;
    }
  };

  window.makePoster.choice=poem=>edition(poem).slice(0,2);

  // Encode a silent, fixed-frame-rate AVC track without depending on wall-clock
  // Canvas sampling. A single MP4 chunk keeps the sample tables small.
  const fps=24, frames=fps*duration/1000;
  const avc={codec:'avc1.42E01F',width:720,height:1280,framerate:fps,
    bitrate:3700000,latencyMode:'quality',avc:{format:'avc'}};
  async function canEncode() {
    if(typeof VideoEncoder!=='function'||typeof VideoFrame!=='function')return false;
    try{return !!(await VideoEncoder.isConfigSupported(avc)).supported;}catch(_){return false;}
  }
  function mp4(samples,description) {
    const str=s=>Uint8Array.from(s,c=>c.charCodeAt(0)), zeros=n=>new Uint8Array(n);
    const u16=n=>Uint8Array.of(n>>>8,n),u32=n=>Uint8Array.of(n>>>24,n>>>16,n>>>8,n);
    const matrix=[0x10000,0,0,0,0x10000,0,0,0,0x40000000].map(u32);
    function box(name,...parts) {
      const out=new Uint8Array(8+parts.reduce((n,p)=>n+p.byteLength,0));
      let i=0;
      for(const part of [u32(out.length),str(name),...parts]){out.set(part,i);i+=part.byteLength;}
      return out;
    }
    const brand=box('ftyp',str('isom'),u32(512),str('isomiso2avc1mp41'));
    const mvhd=box('mvhd',zeros(12),u32(fps),u32(frames),u32(65536),u16(256),zeros(10),...matrix,zeros(24),u32(2));
    const tkhd=box('tkhd',u32(7),zeros(8),u32(1),zeros(4),u32(frames),zeros(16),...matrix,
      u32(avc.width*65536),u32(avc.height*65536));
    const mdhd=box('mdhd',zeros(12),u32(fps),u32(frames),u16(0x55c4),zeros(2));
    const hdlr=box('hdlr',zeros(8),str('vide'),zeros(12),str('VideoHandler'),zeros(1));
    const vmhd=box('vmhd',u32(1),zeros(8));
    const dinf=box('dinf',box('dref',zeros(4),u32(1),box('url ',u32(1))));
    const entry=box('avc1',zeros(6),u16(1),zeros(16),u16(avc.width),u16(avc.height),
      u32(72*65536),u32(72*65536),zeros(4),u16(1),zeros(32),u16(24),u16(65535),box('avcC',description));
    const stsd=box('stsd',zeros(4),u32(1),entry);
    const stts=box('stts',zeros(4),u32(1),u32(frames),u32(1));
    const stsc=box('stsc',zeros(4),u32(1),u32(1),u32(frames),u32(1));
    const stsz=box('stsz',zeros(8),u32(frames),...samples.map(s=>u32(s.data.byteLength)));
    const keys=samples.flatMap((s,i)=>s.key?[u32(i+1)]:[]);
    const stss=box('stss',zeros(4),u32(keys.length),...keys);
    function movie(offset) {
      const stco=box('stco',zeros(4),u32(1),u32(offset));
      const stbl=box('stbl',stsd,stts,stss,stsc,stsz,stco);
      return box('moov',mvhd,box('trak',tkhd,box('mdia',mdhd,hdlr,box('minf',vmhd,dinf,stbl))));
    }
    const moov=movie(brand.length+movie(0).length+8);
    const mdat=box('mdat',...samples.map(s=>s.data));
    return new Blob([brand,moov,mdat],{type:'video/mp4'});
  }
  function writableType(el) {
    if(typeof el.captureStream!=='function'||typeof window.MediaRecorder?.isTypeSupported!=='function') return '';
    return [
      'video/mp4;codecs=avc1.42E01F', 'video/mp4;codecs=avc1.4d002a', 'video/mp4',
      'video/webm;codecs=vp8','video/webm'
    ].find(name=>MediaRecorder.isTypeSupported(name)) || '';
  }
  const abort = () => new DOMException('动态诗笺导出已停止','AbortError');
  window.mountMotionCard=async function(container,params) {
    const layers=compose(params,await media(params),720);
    const g=canvas(720,true), el=g.canvas;
    const mime=writableType(el), fixed=await canEncode();
    el.className='motion-card';
    el.setAttribute('role','img');
    el.setAttribute('aria-label',params.poem.author+'《'+params.poem.title+'》动态诗笺');
    el.style.cssText='display:block;max-width:100%;height:auto;aspect-ratio:9/16;object-fit:contain';
    container.replaceChildren(el);
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
    let dead=false, paused=motion.matches, start=performance.now(), t=paused?6280:0;
    let refresh=0, last=-Infinity, recording=null, detach;
    function cancelExport() { if(recording) recording.finish(abort()); }
    function visibility() {
      if(document.hidden) {
        cancelExport();
        cancelAnimationFrame(refresh);
      } else {
        start=performance.now()-t;
        wake();
      }
    }
    function wake() {
      cancelAnimationFrame(refresh);
      if(!dead&&!document.hidden&&(!paused||recording))refresh=requestAnimationFrame(animate);
    }
    function animate(now) {
      if(dead||document.hidden||recording?.fixed)return;
      if(!el.isConnected) {destroy();return;}
      const draw=now-last>=1000/24;
      if(recording){
        const report=recording;
        const instant=Math.max(0,now-report.begin);
        if (instant>=duration) {
          report.stop();
          return;
        }
        if(draw) {
          layers.frame(g,instant);
          report.progress(instant/duration);
        }
      } else if(!paused&&draw){
        t=Math.max(0,now-start)%duration;
        layers.frame(g,t);
      }
      if(draw) last=now;
      wake();
    }
    function reduced() {
      if(dead)return;
      paused=motion.matches;
      if(!recording){
        t=6280;
        start=performance.now()-t;
        layers.frame(g,t);
        wake();
      }
    }
    function togglePause() {
      if(dead||recording)return paused;
      paused=!paused;
      start=performance.now()-t;
      wake();
      return paused;
    }
    async function encodeFrames(onProgress) {
      const samples=[];
      let encoder,description,failure;
      const job={fixed:true,finish(error){
        failure=error;
        if(encoder&&encoder.state!=='closed')encoder.close();
      }};
      recording=job;
      cancelAnimationFrame(refresh);
      try {
        encoder=new VideoEncoder({
          output(chunk,metadata){
            if(metadata.decoderConfig?.description)description=new Uint8Array(metadata.decoderConfig.description);
            const data=new Uint8Array(chunk.byteLength);
            chunk.copyTo(data);
            samples.push({data,key:chunk.type==='key',time:chunk.timestamp});
          },
          error(err){failure=err;}
        });
        encoder.configure(avc);
        if(typeof onProgress==='function')onProgress(0);
        for(let i=0;i<frames;i++){
          if(failure)throw failure;
          if(dead||!el.isConnected||document.hidden)throw abort();
          layers.frame(g,i*1000/fps);
          const ts=Math.round(i*1000000/fps);
          const input=new VideoFrame(el,{timestamp:ts,duration:Math.round((i+1)*1000000/fps)-ts});
          try{encoder.encode(input,{keyFrame:i%fps===0});}finally{input.close();}
          if(i%3===2||encoder.encodeQueueSize>3) {
            if(typeof onProgress==='function')onProgress((i+1)/(frames+1));
            await new Promise(resolve=>setTimeout(resolve,8));
          }
          if(encoder.encodeQueueSize>5)await encoder.flush();
        }
        await encoder.flush();
        if(failure)throw failure;
        if(samples.length!==frames||!description||samples.some((s,i)=>i&&s.time<=samples[i-1].time))
          throw Error('视频帧不完整，请重试');
        const blob=mp4(samples,description);
        if(typeof onProgress==='function')onProgress(1);
        return blob;
      }catch(error){
        throw failure||error;
      }finally{
        if(encoder&&encoder.state!=='closed')encoder.close();
        recording=null;
        if(!dead){t=6280;layers.frame(g,t);start=performance.now()-t;wake();}
      }
    }
    function exportVideo(onProgress) {
      if(!mime&&!fixed) return Promise.reject(Error('当前浏览器无法导出动态诗笺'));
      if(recording) return Promise.reject(Error('诗笺正在导出中'));
      if(dead||document.hidden||!el.isConnected)return Promise.reject(abort());
      if(fixed)return encodeFrames(onProgress);
      return new Promise((resolve,reject)=>{
        const pieces=[];
        let stream,recorder,watchdog,finished=false;
        function release() {
          clearTimeout(watchdog);
          if(recorder){
            recorder.ondataavailable=recorder.onerror=recorder.onstop=null;
            if(recorder.state!=='inactive')try{recorder.stop();}catch(_){}
          }
          stream?.getTracks().forEach(track=>track.stop());
        }
        function progress(value) {
          if(typeof onProgress==='function')onProgress(value);
        }
        function finish(error) {
          if(finished)return;
          finished=true;
          release();
          recording=null;
          if(!dead){
            t=6280;layers.frame(g,t);start=performance.now()-t;
            wake();
          }
          if(error){reject(error);return;}
          if(!pieces.length){reject(Error('录制为空，请尝试保存图片'));return;}
          const type=(pieces[0].type||mime).split(';')[0];
          resolve(new Blob(pieces,{type}));
          progress(1);
        }
        function stop() {
          if (recorder.state!=='inactive') {
            try{recorder.stop();}catch(error){finish(error);}
          }
        }
        try{
          layers.frame(g,0);
          stream=el.captureStream(24);
          if(!stream.getVideoTracks().length)throw Error('当前设备无法录制画布');
          recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:3600000});
          recorder.ondataavailable=e=>{if(e.data?.size)pieces.push(e.data);};
          recorder.onstop=()=>finish();
          recorder.onerror=e=>finish(e.error||Error('动态诗笺导出失败'));
          recorder.start(500);
          recording={finish,stop,progress,begin:performance.now()};
          watchdog=setTimeout(()=>finish(Error('录制超时，请保持页面可见')),duration+7000);
          last=-Infinity;
          wake();progress(0);
        }catch(error){finish(error);}
      });
    }
    function destroy(){
      if(dead)return;
      dead=true;
      cancelExport();
      cancelAnimationFrame(refresh);
      detach();
      document.removeEventListener('visibilitychange',visibility);
      window.removeEventListener('pagehide',destroy);
      layers.dispose();el.remove();el.width=0;
    }
    document.addEventListener('visibilitychange',visibility);
    window.addEventListener('pagehide',destroy);
    if (motion.addEventListener) {
      motion.addEventListener('change',reduced);
      detach=()=>motion.removeEventListener('change',reduced);
    } else {
      motion.addListener(reduced);
      detach=()=>motion.removeListener(reduced);
    }
    layers.frame(g,t);
    wake();
    return {destroy,cancelExport,exportVideo,togglePause,
      canExport:fixed||!!mime,get paused(){return paused;}};
  };
})();
