/* A keepsake for every poem, independent of station completion. */
(() => {
  'use strict';
  const trigger=button('',open,'');
  trigger.id='postcard';
  trigger.setAttribute('aria-label','分享诗笺');
  trigger.title='分享当前诗句';
  icons.share='M6 12l11-7M6 12l11 7M8 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0';
  trigger.innerHTML='<i>'+icon('share')+'</i>';
  document.querySelector('main>header .right').prepend(trigger);
  const modal=tag('dialog');
  modal.id='postcardSheet';
  modal.setAttribute('aria-label','制作分享诗笺');
  modal.innerHTML='<div class="folioTop"><strong>我的诗笺</strong><button id="exitFolio">关闭 ×</button></div>'+
    '<div class="folioBody"><div id="artPane"></div><div class="folioForm">'+
    '<div class="folioFields"><label>选诗句<select id="versePair"></select></label>'+
    '<label>换装裱<select id="mountStyle"></select></label></div>'+
    '<div class="folioButtons"><button id="flipPoem">看动态</button><button id="savePoem">保存图片</button>'+
    '<button id="saveMovie" hidden>导出短片</button><button id="sendPoem">分享诗笺</button></div>'+
    '<small id="folioHelp" role="status"></small></div></div>';
  document.body.append(modal);
  const pair=$('versePair'),mount=$('mountStyle'),pane=$('artPane'),help=$('folioHelp');
  const flip=$('flipPoem'),still=$('savePoem'),movie=$('saveMovie');
  const send=$('sendPoem');
  const styles={panels:'三折屏',leaf:'花窗',horizon:'远眺',moon:'月扇',arch:'拱门',mount:'横卷',column:'立轴',silk:'绢册'};
  for(const [value,label] of Object.entries(styles))mount.add(new Option(label,value));
  let ticket=0,art=null,poem=null,png='',clip=null,working=false;
  function note(s,error=false){help.textContent=s;help.classList.toggle('error',error)}
  function clear(){
    ticket++;
    if(clip){clip.destroy();clip=null}
    if(png){URL.revokeObjectURL(png);png=''}
    send.disabled=true;send.onclick=still.onclick=flip.onclick=movie.onclick=null;
    pane.replaceChildren();
  }
  function editing(busy){
    working=busy;flip.disabled=pair.disabled=mount.disabled=busy;
    movie.textContent=busy?'取消导出':'导出短片';
  }
  function close(){
    if(!modal.open)return;
    clear();art=poem=null;
    modal.close();
    trigger.focus({preventScroll:true});syncReader();
  }
  function download(href,ext){
    const a=tag('a');
    a.href=href;a.download='大唐诗路-'+poem.title+'-'+(Number(pair.value)+1)+'.'+ext;
    document.body.append(a);a.click();a.remove();
  }
  async function open(){
    if(!p||modal.open)return;
    pause();poem=p;
    const [pick,style]=window.makePoster.choice(poem);
    const pairs=new Set([pick,poem.lines.length-2]);
    for(let i=0;i+1<poem.lines.length;i+=2)pairs.add(i);
    pair.replaceChildren();
    for(const n of [...pairs].sort((a,b)=>a-b)){
      const s=poem.lines.slice(n,n+2).join('');
      pair.add(new Option(s,n));
    }
    // Default to the selected line if the reader has moved inside the work.
    pair.value=String(index?Math.min(poem.lines.length-2,index-index%2):pick);
    if(!pair.value)pair.value=String(pick);
    mount.value=style;
    modal.showModal();
    readerMessage('poetry-state',{id:p.id,panel:'postcard',canBack:true});
    art=null;
    await rebuild();
  }
  async function rebuild(){
    clear();
    const stamp=ticket;
    editing(false);
    flip.textContent='看动态';send.hidden=still.hidden=false;movie.hidden=true;
    flip.disabled=still.disabled=true;
    note('正在装裱，稍候可保存至本机。');
    try{
      const current=poem;
      const day=new Date();
      const date=[day.getFullYear(),day.getMonth()+1,day.getDate()].map(v=>String(v).padStart(2,'0')).join('.');
      if(!window.PoetryArt.ids.includes(current.id)&&!art&&window.PoemPaint?.canvas){
        const picture=await window.PoemPaint.canvas(current.id).catch(()=>null);
        if(stamp!==ticket)return;
        art=picture;
      }
      const settings={poem:current,verse:Number(pair.value),mount:mount.value,kept:true,date,artwork:art};
      const image=await window.makePoster(settings);
      if(stamp!==ticket)return;
      png=URL.createObjectURL(image);
      const img=new Image();
      img.src=png;img.alt=current.author+'《'+current.title+'》诗笺';
      pane.replaceChildren(img);
      still.disabled=flip.disabled=false;
      still.onclick=()=>download(png,'png');
      send.disabled=false;
      send.textContent=navigator.share?'分享诗笺':'复制诗句';
      send.onclick=async()=>{
        const text='《'+current.title+'》 · '+current.author+'\n'+current.lines.slice(settings.verse,settings.verse+2).join('');
        const uri=new URL('library.html',location.href);
        const version=new URLSearchParams(location.search).get('v');
        if(version&&/^\d+$/.test(version))uri.searchParams.set('v',version);
        uri.hash='poem-'+current.id;
        const url=/^https?:$/.test(uri.protocol)?uri.href:'';
        const data={title:'大唐诗路 · '+current.title,text,...(url?{url}:{})};
        try{
          if(navigator.share){
            const files=[new File([image],current.title+'-诗笺.png',{type:image.type||'image/png'})];
            if(navigator.canShare?.({files}))await navigator.share({...data,files});
            else await navigator.share(data)
          }else{
            await navigator.clipboard.writeText(text+(url?'\n'+url:''));
            if(stamp===ticket)note('已复制诗句，可长按诗笺保存图片。')
          }
        }catch(err){
          if(stamp===ticket&&err.name!=='AbortError')note('可长按图片或保存诗笺后分享。')
        }
      };
      note('长按或保存高清图　·　1080 × 1920');
      flip.onclick=async()=>{
        if(clip){
          clip.destroy();clip=null;
          pane.replaceChildren(img);
          flip.textContent='看动态';movie.hidden=true;send.hidden=still.hidden=false;
          note('长按或保存高清图　·　1080 × 1920');
          return;
        }
        flip.disabled=true;
        try{
          const mountNode=tag('div');
          mountNode.style.display='contents';
          pane.replaceChildren(mountNode);
          const live=await window.mountMotionCard(mountNode,settings);
          if(stamp!==ticket){live.destroy();return}
          clip=live;
          flip.textContent='看静图';send.hidden=still.hidden=true;movie.hidden=!live.canExport;
          note('轻触播放或暂停　·　8 秒动态诗笺');
          const canvas=pane.querySelector('canvas');
          canvas.onclick=()=>{if(!working)live.togglePause()};
          movie.onclick=async()=>{
            if(working){live.cancelExport();return}
            editing(true);
            try{
              const video=await live.exportVideo(v=>note('正在制作短片　'+Math.round(v*100)+'%'));
              if(stamp!==ticket)return;
              const uri=URL.createObjectURL(video);
              download(uri,video.type.includes('mp4')?'mp4':'webm');
              setTimeout(()=>URL.revokeObjectURL(uri),30000);
              note('已导出 8 秒短片');
            }catch(err){
              if(stamp===ticket)note(err.name==='AbortError'?'已取消导出':'此设备暂时无法导出短片，请切回静图保存。',true)
            }finally{if(stamp===ticket)editing(false)}
          };
        }catch(_){
          if(stamp===ticket){pane.replaceChildren(img);note('此设备暂时无法播放动态诗笺。',true)}
        }finally{if(stamp===ticket)flip.disabled=false}
      };
    }catch(_){
      if(stamp===ticket){pane.textContent='暂时无法生成图片';note('请检查本地画面是否完整，再试一次。',true)}
    }
  }
  mount.onchange=pair.onchange=rebuild;
  $('exitFolio').onclick=close;
  modal.addEventListener('cancel',e=>{e.preventDefault();close()});
  modal.addEventListener('click',e=>{
    if(e.target!==modal)return;
    const box=modal.getBoundingClientRect();
    if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)close()
  });
  // The outer reader and the native dialog share a single Back action.
  window.addEventListener('message',e=>{
    if(!modal.open||e.source!==parent||e.origin!==readerOrigin)return;
    if(e.data?.type==='poetry-back'){e.stopImmediatePropagation();close()}
    else if(e.data?.type==='poetry-pause'&&clip&&!clip.paused)clip.togglePause()
  },true);
  window.addEventListener('keydown',e=>{
    if(!modal.open)return;
    if(e.key==='Escape'){e.preventDefault();close()}
    e.stopPropagation();
  },true);
  window.addEventListener('pagehide',close);
  window.addEventListener('hashchange',close);
})();
