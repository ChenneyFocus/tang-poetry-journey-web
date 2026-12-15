/* One mobile navigation row, hosted by the map when the reader is embedded.
   The same commands work for a direct book link and for file:// frames. */
(() => {
  'use strict';
  const get=id=>document.getElementById(id);
  const html=document.documentElement;
  const origin=location.protocol==='file:'?'null':location.origin;
  const target=origin==='null'?'*':origin;
  const mobile=matchMedia('(max-width:760px),(max-width:1024px) and (max-height:550px),(max-aspect-ratio:4/5) and (max-width:1024px)');
  const symbol=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d+'"/></svg>';
  const actions={
    gallery:['诗词长廊','M4 5h16v14H4zM8 5v14m4-10h5m-5 4h4'],
    atlas:['诗词图谱','M12 8a4 4 0 1 0-.01 0M6 20a3 3 0 1 0-.01 0M18 20a3 3 0 1 0-.01 0M10 8l-3 6m7-6 3 6M9 17h6'],
    exit:['返回地图','M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15']
  };
  function menu(bar,back,run){
    const drop=document.createElement('button'),list=document.createElement('div');
    drop.type='button';drop.id='readerDrop';drop.title='切换阅读页面';
    drop.setAttribute('aria-label',drop.title);drop.setAttribute('aria-expanded','false');
    drop.setAttribute('aria-controls','readerMenu');
    drop.innerHTML=symbol('M6 9l6 6 6-6');
    list.id='readerMenu';list.hidden=true;list.setAttribute('aria-label','切换阅读页面');
    for(const [key,[label,path]] of Object.entries(actions)){
      const button=document.createElement('button');
      button.type='button';button.dataset.jump=key;
      button.innerHTML=symbol(path)+'<span>'+label+'</span>';
      list.append(button)
    }
    back.after(drop);bar.append(list);
    function close(){list.hidden=true;drop.setAttribute('aria-expanded','false')}
    drop.onclick=()=>{
      if(!list.hidden){close();return}
      const exit=list.querySelector('[data-jump=exit] span');
      exit.textContent=get('expClose')?.textContent.replace(/^‹\s*/,'')||'返回地图';
      list.hidden=false;drop.setAttribute('aria-expanded','true')
    };
    list.onclick=e=>{
      const link=e.target.closest('[data-jump]');
      if(link){close();run(link.dataset.jump)}
    };
    return {close,list,drop}
  }
  let controls;
  function dismissMenu(){controls?.close()}
  document.addEventListener('pointerdown',e=>{
    if(!controls?.list.contains(e.target)&&!controls?.drop.contains(e.target))dismissMenu()
  },{capture:true,passive:true});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&controls&&!controls.list.hidden){
      e.preventDefault();e.stopImmediatePropagation();dismissMenu();controls.drop.focus()
    }
  },true);
  addEventListener('resize',dismissMenu);
  if(get('game')){
    const initialTitle=document.title;
    let attached,previous;
    function prepare(bar){
      const share=get('share').cloneNode(true);
      share.removeAttribute('id');share.removeAttribute('data-icon');
      share.id='expShare';share.title='分享诗笺';
      share.onclick=()=>window.Explorer.navigate('postcard');
      get('expGo').after(share);
      controls=menu(bar,get('expStep'),key=>{
        if(key==='exit')window.Explorer.finish();
        else window.Explorer.navigate(key)
      });
      bar._readerMenu=controls
    }
    const update=()=>{
      const root=get('explore');
      if(!root){attached=previous=controls=null;document.title=initialTitle;return}
      const bar=root.querySelector('.expBar');
      if(!bar||!get('expGo'))return;
      if(!bar._readerMenu)prepare(bar);
      controls=bar._readerMenu;
      const frame=get('readerFrame');
      const label=get('expTitle').textContent||'诗文朗读';
      const merged=!!frame&&!frame.dataset.panel&&root.dataset.view==='poem';
      root.classList.toggle('bookJoined',merged);
      root.classList.toggle('sceneImmersive',!!frame?.dataset.immersive);
      const caption=frame?.dataset.caption;
      const title=(caption?caption+' · ':'')+label+' ｜ 大唐诗路';
      if(document.title!==title)document.title=title;
      for(const id of ['expStep','expGo','expClose']){
        const button=get(id);
        const name=button.textContent.replace(/^‹\s*/,'');
        if(button.getAttribute('aria-label')!==name)button.setAttribute('aria-label',name)
      }
      if(!merged){previous=attached=null;return}
      const left=(get('expStep').hidden?get('expClose'):get('expStep')).getBoundingClientRect().right;
      const right=innerWidth-get('expGo').getBoundingClientRect().left;
      const dims=[Math.ceil(left),Math.ceil(right),bar.offsetHeight,parseFloat(getComputedStyle(bar).paddingTop)];
      const key=dims.join('/');
      if(frame.dataset.joined&&(frame!==attached||previous!==key)){
        attached=frame;previous=key;
        frame.contentWindow.postMessage({type:'tang-header',dims},target)
      }
    };
    addEventListener('message',e=>{
      const frame=get('readerFrame');
      if(e.origin!==origin||!frame||e.source!==frame.contentWindow)return;
      const data=e.data;
      switch(data?.type){
        case 'tang-header-ready':frame.dataset.joined='1';break;
        case 'poetry-state':{
          frame.dataset.panel=data.panel||'';
          const poem=book.poems[+data.id-1];
          if(poem)frame.dataset.caption=poem.author+'《'+poem.title+'》';
          dismissMenu();break
        }
        case 'tang-immersive':
          if(data.detail?.active)frame.dataset.immersive='1';else delete frame.dataset.immersive;
          break;
        case 'tang-reader-touch':dismissMenu();return;
        default:return
      }
      update()
    });
    const layers=new MutationObserver(update);
    const sizes=window.ResizeObserver?new ResizeObserver(update):null;
    function watch(){
      layers.disconnect();sizes?.disconnect();
      for(const bar of document.querySelectorAll('body > * > .expBar')){
        layers.observe(bar.parentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['id','hidden','data-view']});
        sizes?.observe(bar);
        for(const button of bar.querySelectorAll('button'))sizes?.observe(button)
      }
      update()
    }
    new MutationObserver(watch).observe(document.body,{childList:true});
    addEventListener('resize',update);document.fonts?.ready.then(update);watch();
    return
  }
  if(!get('sceneButtons'))return;
  const header=document.querySelector('main>header');
  function run(key){
    if(!readerReady||!p||restoring)return;
    if(key==='exit'){
      if(readerEmbedded)exitReader();
      else location.href='index.html';
      return
    }
    if(get('postcardSheet').open)get('exitFolio').click();
    if(key==='postcard'){get('postcard').click();return}
    if(key==='gallery'){
      if(panel==='shelf')return;
      if(panel==='atlas')rememberReader();
      shelve()
    }
    if(key==='atlas'&&panel!=='atlas'){
      if(!panel&&lastGraph()>=0){restoreReader(lastGraph());return}
      graphPage(p.id)
    }
  }
  const label=document.createElement('strong');
  label.id='readerLabel';label.textContent='诗文朗读';
  header.append(label);
  controls=menu(header,get('home'),run);
  const person=button('人物',()=>{
    if(readerEmbedded)readerMessage('poetry-people',{id:p.id});
    else study('person')
  });
  person.id='readerPerson';person.setAttribute('aria-label','诗人小传');
  get('postcard').before(person);
  get('home').addEventListener('click',e=>{
    if(!mobile.matches)return;
    if(panel||readerTrail.length){
      e.stopImmediatePropagation();readerBack()
    }
  },true);
  if(readerEmbedded){
    html.classList.add('withMap');
    document.addEventListener('pointerdown',()=>readerMessage('tang-reader-touch'),{passive:true,capture:true});
    addEventListener('message',e=>{
      if(e.origin!==origin||e.source!==parent)return;
      if(e.data?.type==='poetry-command'){
        if(['gallery','atlas','postcard'].includes(e.data.action))run(e.data.action);
        return
      }
      if(e.data?.type!=='tang-header')return;
      const dims=e.data.dims;
      if(!Array.isArray(dims)||dims.length!==4||!dims.every(n=>Number.isFinite(n)&&n>=0&&n<=600))return;
      for(const [i,k] of ['bookLeft','bookRight','bookHeight','bookInset'].entries())html.style.setProperty('--'+k,dims[i]+'px')
    });
    readerMessage('tang-header-ready')
  }
  addEventListener('tang-playback',dismissMenu);
  if(location.hash.endsWith('-shelf')){
    const ready=()=>{if(readerReady)run('gallery');else if(root.classList.contains('loading'))requestAnimationFrame(ready)};
    requestAnimationFrame(ready)
  }
})();