(() => {
  'use strict';
  const of=id=>document.getElementById(id);
  const veil=of('veil'), dialog=of('dialog'), tree=of('tree'), music=of('music');
  const hint=of('hint'), boxes=[...document.querySelectorAll('.box')];
  const gifts=[
    ['烦恼清零券','今日份烦恼，已打包交给雪橇。\n圣诞老人说了，单程，不退回。'],
    ['好运无限续杯券','祝你等的车刚好来，想吃的刚好有。\n好运喝完了，明天自动续杯！'],
    ['奶茶兑换券','下次见面，凭这张券领一杯奶茶。\n你挑口味，我来买单。']
  ];
  const key='snow-mail-v2-wish';
  let saved='',remember=true,opener,toastTimer,completed=false;
  const chime=()=>window.winterMusic?.chime();
  function toast(msg,ms=2200){
    clearTimeout(toastTimer);
    of('toast').textContent=msg;of('toast').classList.add('show');
    toastTimer=setTimeout(()=>of('toast').classList.remove('show'),ms);
  }
  function flipHint(flake,three){
    const help=three?'左右滑动转树':'点树看雪花';
    tree.setAttribute('aria-label',flake?'变回圣诞树':three?'轻点变出雪花，左右滑动转树':'轻点变出雪花');
    if(flake)hint.textContent='轻点雪花，变回圣诞树';
    else if(completed){
      hint.innerHTML='增雪成功 <b>·</b> <button type="button">收藏圣诞明信片</button>';
      hint.querySelector('button').onclick=e=>postcard(e.currentTarget);
    }else hint.innerHTML='轻点礼物拆开 <b>·</b> '+help;
  }
  const scene=snowScene(of,flipHint);
  try{saved=localStorage.getItem(key)||''}catch{remember=false}
  scene.wish(!!saved);
  function show(panel,source){
    document.documentElement.classList.remove('opening');
    opener=source;
    for(const s of dialog.querySelectorAll('section'))s.hidden=s.id!==panel;
    dialog.classList.toggle('photo',panel==='souvenir');
    dialog.setAttribute('aria-labelledby',panel+'-title');
    veil.hidden=false;of('winter').setAttribute('inert','');
    of('toast').classList.remove('show');
    dialog.scrollTop=0;dialog.focus({preventScroll:true});
    chime();
  }
  function close(){
    veil.hidden=true;of('winter').removeAttribute('inert');
    if(opener?.isConnected)opener.focus({preventScroll:true});
    scene.resume();
  }
  of('close').onclick=close;
  veil.onclick=e=>{if(e.target===veil)close()};
  document.addEventListener('keydown',e=>{
    if(veil.hidden)return;
    if(e.key==='Escape')close();
    if(e.key==='Tab'){
      const items=[...dialog.querySelectorAll('button,textarea,a[href]')].filter(n=>n.getClientRects().length);
      const from=items.indexOf(document.activeElement);
      if(from===-1||(from===0&&e.shiftKey)||(from===items.length-1&&!e.shiftKey)){
        e.preventDefault();items[e.shiftKey?items.length-1:0].focus();
      }
    }
  });
  boxes.forEach((box,i)=>{
    box.onclick=()=>{
      const [title,words]=gifts[i];
      of('coupon-title').textContent=title;of('coupon-copy').textContent=words;
      of('serial').textContent='NO. 1225-0'+(i+1);
      of('mini').src=box.firstElementChild.src;
      box.classList.add('taken');box.setAttribute('aria-label','查看'+title);
      show('coupon',box);
    };
  });
  of('keep').onclick=()=>{close();chime()};
  of('forecast').onclick=e=>show('report',e.currentTarget);
  of('apply').onclick=()=>{
    close();chime();completed=true;
    scene.flip(true,true);
    toast('申请通过！这场雪，送给你。',2800);
  };
  of('wish').onclick=e=>{
    of('words').value=saved;
    of('erase').hidden=!saved;
    of('privacy').textContent=remember?'愿望只留在这个浏览器里，不会发给任何人。':'浏览器未开放存储，愿望只在当次页面保留。';
    show('writing',e.currentTarget);
  };
  of('wishbox').onsubmit=e=>{
    e.preventDefault();
    const text=of('words').value.trim();
    if(!text){of('words').focus();toast('先写下一个愿望吧');return}
    try{localStorage.setItem(key,text);remember=true}catch{remember=false}
    saved=text;of('words').value='';
    close();chime();scene.wish(true,true);
    toast(remember?'愿望已升空，今晚多了一颗星。':'愿望已升空，仅本次保留。',2500);
  };
  of('erase').onclick=()=>{
    try{localStorage.removeItem(key)}catch{if(remember){toast('浏览器未允许删除，请稍后重试');return}}
    saved='';of('words').value='';close();scene.wish(false);toast('已清除这颗星的愿望');
  };
  function postcard(source){
    const src=scene.flake?'crystal.jpg?v=polar1':'postcard.jpg?v=polar1';
    of('photo').src=src;of('download').href=src;
    of('photo').alt=scene.flake?'送你一片不会融化的雪花':'圣诞树下的礼物，祝你今天开心，明天也开心';
    show('souvenir',source);
  }
  of('camera').onclick=e=>postcard(e.currentTarget);
  music.onclick=async()=>{
    const on=music.getAttribute('aria-pressed')!=='true';
    const playing=await window.winterMusic?.setPlaying(on);
    if(on&&!playing)toast('这台设备暂时无法播放音乐');
    music.setAttribute('aria-pressed',String(!!playing));
    music.title=playing?'暂停八音盒':'播放八音盒';
    music.setAttribute('aria-label',music.title);
  };
})();
