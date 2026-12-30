'use strict';
const $ = id=>document.getElementById(id);
const race=document.body.classList.contains('race');
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
const icons={
  home:'M2 11 12 2l10 9v10H15v-7H9v7H2Z',
  play:'M5 3Q5 1 7 2L22 11Q24 12 22 13L7 22Q5 23 5 21Z',
  close:'M4 6 6 4 12 10 18 4 20 6 14 12 20 18 18 20 12 14 6 20 4 18 10 12Z',
  pause:'M5 3H10V21H5ZM14 3H19V21H14Z',
  star:'M12 1 15.5 8 23 9 17.5 14.6 19 22 12 18.4 5 22 6.5 14.6 1 9 8.5 8Z',
  full:'M3 3H10V6H6V10H3ZM14 3H21V10H18V6H14ZM3 14H6V18H10V21H3ZM18 14H21V21H14V18H18Z',
  edit:'M3 16 15 4 20 9 8 21H3ZM16 3 18 1 23 6 21 8Z',
  sound:'M1 8H6L12 3V21L6 16H1ZM14 8Q19 12 14 16L16 18Q23 12 16 6ZM18 4Q26 12 18 20L20 22Q29 12 20 2Z',
  mute:'M1 8H6L12 3V21L6 16H1ZM14 10 16 8 18.5 10.5 21 8 23 10 20.5 12.5 23 15 21 17 18.5 14.5 16 17 14 15 16.5 12.5Z',
  planet:'M4 14A8 8 0 0 1 19 7Q14 12 4 14M6 17Q15 15 20 10A8 8 0 0 1 6 17M3 11Q-2 20 15 11Q25 5 18 4Q32 3 14 14Q-5 23 3 11',
  flag:'M3 3H21V16H6V22H3ZM6 5V9H10V5ZM10 9V13H14V9ZM14 5V9H18V5Z',
  left:'M16 2 6 12 16 22 19 19 12 12 19 5Z',
  right:'M8 2 18 12 8 22 5 19 12 12 5 5Z',
  jump:'M2 12 12 2 22 12 19 15 14 10V22H10V10L5 15Z',
  turbo:'M13 1 3 14H10L8 23 21 9H14L18 1Z'
};
const svg=key=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="'+icons[key]+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',svg(el.dataset.icon)));
for(let i=0;i<18;i++){
  const star=document.createElement('i');
  star.style.cssText='top:'+random(4,96)+'%;left:'+random(1,97)+'%;animation-delay:-'+Math.random()*4+'s';
  document.querySelector('.sparkles').append(star);
}
function read(key,fallback={}){
  try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}
}
function save(key,value){
  try{localStorage.setItem(key,JSON.stringify(value))}catch{}
}
const ages={Omer:5,Ali:5,Hamza:3,Sophia:12,Sarah:10,Sarina:6,Other:6};
const heroes=['Astronaut','Firefighter','Princess','Pilot','Fairy','Dino','Ninja','Knight'];
const rides=['Formula','Sport','SUV','Truck','Bike'];
const colors=['#ff243b','#ff8523','#ffe037','#47e65c','#19defc','#4169ff','#b564ff','#ff62ae'];
const paint=['Red','Orange','Yellow','Green','Cyan','Blue','Purple','Pink'];
const old=read('math_racer_prefs_v1');
const profiles=read('family-arcade-2');
// Refresh the family's ages once for returning players, then keep later adjustments.
if(!profiles.familyAges2026){
  for(const name of Object.keys(ages)){
    if(name!=='Other'&&profiles[name])profiles[name].age=ages[name];
  }
  profiles.familyAges2026=true;
  save('family-arcade-2',profiles);
}
const saves=race?'cup':'voyage';
let player=Object.hasOwn(ages,profiles.last)?profiles.last:'Other';
let prefs,phase='menu',game,round,soundOn=read('arcade-audio',!old.muted);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const modeFor=age=>age<7?'Easy':'Medium';
const worldKey=race?'track':'planet';
const worlds=race?['Coast','Snow Peaks','Neon City']:['Moon','Mars','Jungle'];
const worldFiles=race?['bay','snow','neon']:['orbit','mars','jungle'];
const playerName=()=>player==='Other'?($('guest').value.trim()||'Player'):player;
const named=text=>text+(player==='Other'?'!':', '+player+'!');
function highlight(row,index){
  Array.from($(row).children).forEach((b,i)=>b.setAttribute('aria-pressed',i===index));
}
function buttons(row,names,select){
  names.forEach((name,i)=>{
    const b=document.createElement('button');
    b.textContent=name;
    b.onclick=()=>{effect('tap');select(name,i);refresh()};
    if(row==='worlds'){
      b.style.backgroundImage='linear-gradient(transparent 35%,#101038ee),url('+worldFiles[i]+'.webp)';
    }
    $(row).append(b);
  });
}
buttons('player',Object.keys(ages),name=>{player=name;loadPlayer();say(named('Hi'))});
buttons('worlds',worlds,(_,i)=>{prefs[worldKey]=i});
buttons('modes',['Easy','Medium'],name=>{prefs.mode=name});
for(const [id,change] of [['minus',-1],['plus',1]]){
  $(id).onclick=()=>{effect('tap');prefs.age=clamp(prefs.age+change,3,15);refresh()};
}
function page(next){
  $('back').hidden=!next;
  $('crew').hidden=next;$('trip').hidden=!next;
  $('setup').scrollTop=0;
  if($('setup').open)$(next?'worlds':'player').querySelector('[aria-pressed=true]').focus({preventScroll:true});
}
$('go').onclick=()=>{effect('tap');page(true)};
$('back').onclick=()=>page(false);
$('setup').oncancel=e=>{if(!$('trip').hidden){e.preventDefault();page(false)}};
function loadPlayer(){
  const age=player==='Other'&&race&&old.age?clamp(old.age,3,15):ages[player];
  const legacy=player==='Other'?old:{};
  prefs=profiles[player]??={
    age,hero:race?3:0,color:Math.max(0,paint.map(c=>c.toLowerCase()).indexOf(legacy.color)),
    ride:Math.max(0,['f1','sedan','suv','truck','motorcycle'].indexOf(legacy.vehicle)),
    mode:modeFor(age),cup:legacy.raceNumber||1,wins:legacy.wins||0,voyage:1
  };
  $('guest').hidden=player!=='Other';
  if(!['Easy','Medium'].includes(prefs.mode))prefs.mode='Medium';
  prefs[worldKey]??=0;
  refresh();
}
function refresh(){
  $('choose').title='Change player and settings';
  $('age').textContent=prefs.age;
  $('minus').disabled=prefs.age<=3;$('plus').disabled=prefs.age>=15;
  highlight('player',Object.keys(ages).indexOf(player));
  highlight('worlds',prefs[worldKey]);
  highlight('modes',Number(prefs.mode==='Medium'));
  $('guidePreview').textContent=race?'Steer left and right. Follow the stars!':
    prefs.mode==='Easy'?'Tap to jump. Your hero runs for you!':'Hold → to run. Jump twice to go higher!';
  for(const [row,key] of [['heroes','hero'],['rides','ride'],['colors','color']]){
    if($(row)) Array.from($(row).children).forEach((b,i)=>b.setAttribute('aria-pressed',prefs[key]===i));
  }
  document.querySelectorAll('.hero:not(#heroes i)').forEach(el=>tile(el,prefs.hero,4));
  $('heroName').textContent=heroes[prefs.hero];
  if(race){
    $('rideName').textContent=rides[prefs.ride];
    $('rides').style.setProperty('--hue',hues[prefs.color]+'deg');
  }
  $('choose').querySelector('span').textContent=playerName()+' · Age '+prefs.age;
}
const hues=[0,32,55,120,180,225,276,321];
function tile(el,i,cols){
  el.style.backgroundPosition=(i%cols)*100/(cols-1)+'% '+Math.floor(i/cols)*100+'%';
}
function choices(row,key,labels){
  labels.forEach((label,i)=>{
    const button=document.createElement('button');
    button.ariaLabel=button.title=label;
    if(key==='color') button.style.setProperty('--color',colors[i]);
    else{
      const item=document.createElement('i');
      item.className=key==='hero'?'hero':'car';
      tile(item,i,key==='hero'?4:3);
      button.append(item);
    }
    button.onclick=()=>{prefs[key]=i;refresh();effect('tap');if(key==='hero')say(label)};
    $(row).append(button);
  });
}
choices('heroes','hero',heroes);
if(race) choices('rides','ride',rides);
choices('colors','color',paint);
loadPlayer();
$('guest').oninput=refresh;
function choose(){
  enableAudio();
  menuMusic();
  effect('tap');
  page(false);$('setup').showModal();
  $('setup').scrollTop=0;
}
$('play').onclick=$('choose').onclick=choose;
document.querySelector('.close').onclick=()=>$('setup').close();
$('setup').onclose=()=>{profiles.last=player;save('family-arcade-2',profiles)};
$('full').hidden=!document.fullscreenEnabled;
$('full').onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
    $('full').ariaLabel=document.fullscreenElement?'Exit full screen':'Full screen';
  }catch{$('full').hidden=true}
};

// Stream the music loop separately from the engine and short sound effects.
let audio,bus,motor,throttle,clips;
const lobby=new Audio('menu.mp3');
lobby.loop=true;
lobby.volume=.30;
function menuMusic(){
  if(soundOn&&!document.hidden&&(phase==='menu'||phase==='result')){
    if(lobby.paused)lobby.play().catch(()=>{});
  }else lobby.pause();
}
// A first gesture unlocks audio on phone browsers that disallow autoplay.
for(const event of ['pointerdown','pointerup','keydown'])addEventListener(event,menuMusic,{once:true});
menuMusic();
const tune=new Audio();
tune.preload='none';
tune.src=race?'race.mp3':'space.mp3';
tune.loop=true;
tune.volume=.32;
function soundtrack(on){
  if(on&&soundOn){
    lobby.pause();
    tune.play().catch(()=>{});
    if(race&&audio&&!motor){
      motor=audio.createOscillator();throttle=audio.createGain();
      // Low engine fundamental with softer overtones audible on small speakers.
      motor.setPeriodicWave(audio.createPeriodicWave(new Float32Array(9),
        new Float32Array([0,.54,.27,.12,.33,.09,.15,.05,.055])));
      motor.frequency.value=64;
      throttle.gain.value=0;
      motor.connect(throttle).connect(bus);motor.start();
    }
  }else{
    tune.pause();
    if(throttle)throttle.gain.setTargetAtTime(0,audio.currentTime,.018);
  }
}
function rev(speed){
  if(!motor||!soundOn)return;
  const t=audio.currentTime;
  const boost=clamp((speed-1.08)/.44,0,1);
  motor.frequency.setTargetAtTime(46+54*speed+boost*29+Math.sin(t*23)*1.8,t,.08);
  throttle.gain.setTargetAtTime(.032+.022*speed+.04*boost,t,.07);
}

function enableAudio(){
  try{
    if(!soundOn)return;
    if(!audio){
      audio=new (window.AudioContext||window.webkitAudioContext)();
      bus=audio.createGain();bus.connect(audio.destination);
      const samples=new Int16Array(Uint8Array.from(atob(actionSounds),ch=>ch.charCodeAt(0)).buffer);
      clips=audio.createBuffer(1,samples.length,24000);
      clips.copyToChannel(Float32Array.from(samples,x=>x/32768),0);
    }
    bus.gain.value=1;
    if(audio.state!=='running') audio.resume().catch(()=>{});
  }catch{}
}
function note(f,d,v,type='sine',end=f,t=audio?.currentTime){
  if(!soundOn||!bus||audio.state!=='running')return;
  const o=audio.createOscillator(),g=audio.createGain();
  o.type=type;
  o.frequency.setValueAtTime(f,t);
  o.frequency.exponentialRampToValueAtTime(end,t+d);
  g.gain.setValueAtTime(0,t);
  g.gain.linearRampToValueAtTime(v,t+.012);
  g.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(g).connect(bus);o.start(t);o.stop(t+d+.01);
}
function effect(type,direction=0){
  if(!audio||!soundOn)return;
  const t=audio.currentTime;
  switch(type){
    case 'tap':note(440,.1,.07,'sine',680);break;
    case 'star':note(970,.16,.09,'sine',1360);break;
    case 'jump':case 'turn':{
      if(!clips)return;
      const source=audio.createBufferSource(),volume=audio.createGain();
      source.buffer=clips;
      source.playbackRate.value=type==='jump'&&direction>1?1.21:1;
      volume.gain.value=type==='jump' ? .56 : .45;
      source.connect(volume);
      if(type==='turn'&&audio.createStereoPanner){
        const pan=audio.createStereoPanner();
        pan.pan.setValueAtTime(-direction*.24,t);
        pan.pan.linearRampToValueAtTime(direction*.74,t+.25);
        volume.connect(pan).connect(bus);
      }else volume.connect(bus);
      source.start(t,type==='jump'?0:.4,.4);break;
    }
    case 'land':note(136,.14,.12,'triangle',40);break;
    case 'hit':note(160,.26,.18,'triangle',42);break;
    case 'power':note(160,.5,.12,'triangle',850);note(260,.4,.08,'sine',1300);break;
    case 'finish':case 'yes':
      (type==='finish'?[523,659,784,1047,1319,1568]:[660,990]).forEach((f,i)=>note(f,.36,.105,'triangle',f,t+i*.1));break;
  }
}
// Ask for the voice list early. Prefer the device's own English voice offline.
let localVoice;
function updateVoice(){
  const available=window.speechSynthesis?.getVoices().filter(v=>v.localService&&/^en[-_]/i.test(v.lang))||[];
  localVoice=available.find(v=>/Samantha|Zira|Karen|Moira/i.test(v.name))||available.find(v=>v.default)||available[0];
}
updateVoice();
window.speechSynthesis?.addEventListener('voiceschanged',updateVoice);
function quiet(){window.speechSynthesis?.cancel()}
function say(text){
  if(!soundOn||!window.speechSynthesis||!window.SpeechSynthesisUtterance)return;
  quiet();
  const voice=new SpeechSynthesisUtterance(text);
  if(localVoice)voice.voice=localVoice;
  voice.lang=localVoice?.lang||'en-US';voice.rate=prefs.age<=6 ? .86:1;voice.pitch=1.08;
  voice.onerror=e=>{
    if(phase==='quiz'&&['synthesis-failed','voice-unavailable','language-unavailable'].includes(e.error)){
      $('listen').hidden=true;
    }
  };
  speechSynthesis.speak(voice);
}
function soundIcon(){
  $('sound').innerHTML=svg(soundOn?'sound':'mute');
  $('sound').ariaLabel=soundOn?'Mute':'Turn on sound';
}
$('sound').onclick=()=>{
  soundOn=!soundOn;save('arcade-audio',soundOn);soundIcon();
  menuMusic();
  if(soundOn){enableAudio();effect('tap');if(phase==='play')soundtrack(true)}
  else{soundtrack(false);quiet();if(bus)bus.gain.value=0}
};
soundIcon();

// Shared play loop. All menu, question and paused states stop the simulation.
const canvas=$('scene'),ctx=canvas.getContext('2d',{alpha:false});
let W,H,scale,time=0,lastFrame=0,raf,particles=[],keys={},recent=[],notice=0;
function resize(){
  W=canvas.clientWidth;H=canvas.clientHeight;
  if(!W||!H)return;
  scale=Math.min(devicePixelRatio,2,Math.sqrt(2000000/(W*H)));
  canvas.width=W*scale;canvas.height=H*scale;
  ctx.setTransform(scale,0,0,scale,0,0);
  if(game&&phase!=='menu')game.draw();
}
addEventListener('resize',resize);
function asset(src){
  const img=new Image();img.src=src+'.webp';return img;
}
const scenery=asset('scenery'),props=asset('items'),cast=asset('heroes');
let sky;
function sprite(image,id,cols,x,y,size){
  if(!image?.naturalWidth)return;
  const s=image.naturalWidth/cols;
  ctx.drawImage(image,id%cols*s,Math.floor(id/cols)*s,s,s,x-size/2,y-size,size,size);
}
function oval(x,y,w,h,fill){
  ctx.fillStyle=fill;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fill();
}
const lights=new Map();
function glowAt(x,y,r,colour){
  if(!lights.has(colour)){
    const tile=document.createElement('canvas');
    tile.width=tile.height=96;
    const c=tile.getContext('2d'),fill=c.createRadialGradient(48,48,0,48,48,48);
    fill.addColorStop(0,colour);fill.addColorStop(1,colour.slice(0,7)+'00');
    c.fillStyle=fill;c.fillRect(0,0,96,96);
    lights.set(colour,tile);
  }
  ctx.drawImage(lights.get(colour),x-r,y-r,r*2,r*2);
}
function polygon(fill,...points){
  ctx.fillStyle=fill;ctx.beginPath();
  for(let i=0;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
  ctx.closePath();ctx.fill();
}
function star(x,y,r){
  if(props.naturalWidth){sprite(props,5,3,x,y+r*1.25,r*2.5);return}
  ctx.save();ctx.translate(x,y);ctx.scale(r,r);
  ctx.lineJoin='round';ctx.lineWidth=.16;ctx.strokeStyle='#ffac27';
  ctx.beginPath();
  for(let i=0;i<10;i++){
    const angle=(i*.2-.5)*Math.PI,k=i%2 ? .52:1;
    ctx.lineTo(Math.cos(angle)*k,Math.sin(angle)*k);
  }
  ctx.closePath();ctx.stroke();ctx.fillStyle='#ffdf3b';ctx.fill();
  polygon('#fffbb6',0,-.92,-.22,-.19,-.86,-.26,0,.05);
  ctx.restore();
}
function burst(x,y,color,n=9){
  if(reduceMotion.matches)return;
  for(let i=0;i<n && particles.length<72;i++)
    particles.push({x,y,color,vx:random(-160,160),vy:random(-235,55),life:.48});
}
function message(text,seconds=1.45,big=false){
  $('message').textContent=text;
  $('message').classList.toggle('big',big);
  notice=seconds;
}
function collect(x,y,value=1){
  round.points+=value;
  $('points').textContent=round.points;
  effect('star');burst(x,y,'#ffe05b');
}
function clearInputs(){
  keys={};
  document.querySelectorAll('#pad button').forEach(b=>b.classList.remove('active'));
}
function action(key){
  if(phase!=='play')return;
  if(round.wait>0){round.wait=0;message('');effect('power')}
  game.input(key);
}
function controls(list){
  $('pad').replaceChildren();
  for(const dir of list){
    const b=document.createElement('button');
    b.innerHTML=svg(dir);b.dataset.dir=dir;b.ariaLabel=dir;
    b.onpointerdown=e=>{
      b.setPointerCapture(e.pointerId);keys[dir]=true;action(dir);b.classList.add('active');
    };
    b.onlostpointercapture=b.onpointercancel=()=>{keys[dir]=false;b.classList.remove('active')};
    b.onclick=e=>{if(!e.detail)action(dir)};
    $('pad').append(b);
  }
}
canvas.onpointerdown=e=>action(race?(e.clientX<W/2?'left':'right'):'jump');
const bindings={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:race?'':'jump',KeyW:'jump',ArrowUp:'jump'};
addEventListener('keydown',e=>{
  if(phase==='quiz'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
    const buttons=[...$('answers').children];
    const answer=buttons.find(b=>b.textContent.toUpperCase()===e.key.toUpperCase());
    if(answer&&(isNaN(Number(e.key))||buttons.every(b=>b.textContent.length===1)))answer.click();
  }
  if(phase!=='play')return;
  if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();pauseGame();return}
  const key=bindings[e.code];
  if(!key||e.target.closest?.('.tools')&&e.code==='Space')return;
  e.preventDefault();keys[key]=true;if(!e.repeat)action(key);
});
addEventListener('keyup',e=>{keys[bindings[e.code]]=false});
function start(){
  enableAudio();quiet();
  for(const d of document.querySelectorAll('dialog[open]')) d.close();
  document.activeElement?.blur();
  $('home').hidden=true;
  $('scene').hidden=$('hud').hidden=$('pause').hidden=false;
  document.body.classList.add('playing');
  phase='menu';resize();clearInputs();
  particles=[];time=0;
  const world=prefs[worldKey];
  sky=asset(worldFiles[world]);
  soundtrack(true);
  const level=prefs[saves],easy=prefs.mode==='Easy';
  round={world,level,easy,points:0,solved:0,wait:3,boost:0,power:'',progress:0,
    gates:easy?[.28,.67]:[.22,.5,.78]};
  $('points').textContent='0';
  $('rival').style.left='0';
  game=createGame();
  $('stage').textContent=(race?'Race ':'Mission ')+level+' · '+game.title;
  $('guide').textContent=game.guide;
  message(game.guide,2.95);
  say(named('Let’s go')+' '+game.intro);
  phase='play';lastFrame=performance.now();raf=requestAnimationFrame(frame);
}
function frame(now){
  if(phase!=='play')return;
  const dt=clamp((now-lastFrame)/1000,0,.05);
  lastFrame=now;time+=dt;
  if(notice>0 && (notice-=dt)<=0)message('');
  if(round.wait>0){
    round.wait-=dt;
    if(round.wait<=0){message('GO!',.58,true);effect('power')}
  }else{
    round.boost=Math.max(0,round.boost-dt);
    game.update(dt);
  }
  game.draw();
  particles=particles.filter(p=>(p.life-=dt)>0);
  for(const p of particles){
    p.x+=p.vx*dt;p.vy+=450*dt;p.y+=p.vy*dt;
    oval(p.x,p.y,p.life*8,p.life*8,p.color);
  }
  $('progress').style.width=Math.min(round.progress*100,100)+'%';
  if(round.progress>=1&&(!game.readyToFinish||game.readyToFinish())){finish();return}
  if(round.progress>=round.gates[round.solved]){ask();return}
  raf=requestAnimationFrame(frame);
}
function pauseGame(){
  if(phase!=='play')return;
  soundtrack(false);phase='pause';cancelAnimationFrame(raf);quiet();clearInputs();
  $('break').showModal();
}
function resume(){
  if(phase!=='pause')return;
  enableAudio();soundtrack(true);$('break').close();document.activeElement?.blur();
  phase='play';lastFrame=performance.now();raf=requestAnimationFrame(frame);
}
function menu(){
  soundtrack(false);phase='menu';cancelAnimationFrame(raf);quiet();clearInputs();
  menuMusic();
  clearTimeout(quizTimer);clearTimeout(wordTimer);
  for(const d of document.querySelectorAll('dialog[open]')) d.close();
  $('home').hidden=false;$('scene').hidden=$('hud').hidden=$('pause').hidden=true;
  document.body.classList.remove('playing');refresh();
}
$('pause').onclick=pauseGame;
$('break').oncancel=e=>{e.preventDefault();resume()};
$('resume').onclick=resume;
$('quit').onclick=$('leave').onclick=menu;
$('menu').onclick=()=>{menu();choose();page(true)};
$('start').onclick=start;
addEventListener('blur',pauseGame);
document.addEventListener('visibilitychange',()=>{
  menuMusic();
  if(document.hidden){pauseGame();quiet();if(audio)audio.suspend().catch(()=>{})}
  else if(soundOn&&audio)enableAudio();
});
let quizTimer,wordTimer;
$('quiz').oncancel=e=>{e.preventDefault();menu()};
function ask(){
  phase='quiz';clearInputs();soundtrack(false);
  const subject=round.solved===1?'Spelling':'Math';
  const q=challenge(prefs.age,subject,recent);

  let done=false,misses=0;
  const [power,task,goal]=game.powers[round.solved];
  $('power').textContent=task;
  $('prompt').textContent=q.prompt;$('problem').textContent=q.problem;
  $('problem').className=q.problem.length>10?'long':'';
  if(q.count)$('problem').innerHTML=svg('star').repeat(Math.min(q.count,5))+(q.count>5?'<br>'+svg('star').repeat(q.count-5):'');
  $('feedback').classList.remove('count-hint');$('feedback').textContent=goal;
  $('answers').replaceChildren();
  $('answers').className=q.options.length===3?'three':'';
  $('hint').hidden=false;$('hint').disabled=false;$('answers').inert=false;
  $('listen').hidden=!window.speechSynthesis;
  $('listen').onclick=()=>{const wasOn=soundOn;soundOn=true;say(done?q.reveal:q.spoken);soundOn=wasOn};
  function help(){
    if(done)return;
    const hint=q.hint;
    if(q.kind==='Spelling'&&prefs.age>=6)$('problem').textContent=q.reveal;
    $('feedback').textContent=hint;
    if(hint.includes('●')){
      const groups=hint.split(' + ').map(dots=>{
        const group=document.createElement('span');
        group.className='count-group';
        group.setAttribute('role','img');
        group.setAttribute('aria-label',dots.length+' dots');
        group.innerHTML='<span class="count-dot"></span>'.repeat(dots.length);
        return group;
      });
      $('feedback').replaceChildren(groups[0],'+',groups[1]);
      $('feedback').classList.add('count-hint');
    }
    say((misses?'Keep going! ':'')+(hint.includes('●')?'Count all the dots together.':hint));
    if(misses>=2||prefs.age<=5||q.options.length-misses===1){
      $('answers').children[q.options.indexOf(q.answer)].classList.add('help');
    }
  }
  $('hint').onclick=help;
  for(const option of q.options){
    const b=document.createElement('button');
    b.textContent=option;
    b.onclick=()=>{
      if(done||$('answers').inert)return;
      if(option!==q.answer){b.disabled=true;misses++;help();return}
      done=true;
      b.className='correct';$('hint').hidden=true;
      round.solved++;
      const praise=pick(['Nice work','You got it','Great job','Well done']);
      $('feedback').classList.remove('count-hint');
      $('feedback').textContent=praise+', '+playerName()+'!';
      $('problem').textContent=q.reveal;
      say(named(praise));effect('yes');
      quizTimer=setTimeout(()=>{
        $('quiz').close();document.activeElement?.blur();
        round.power=power;
        round.boost=power==='Turbo'?3.4:4.8;
        effect('power');message(power+'!',1.2);soundtrack(true);
        phase='play';lastFrame=performance.now();raf=requestAnimationFrame(frame);
        if(document.hidden)pauseGame();
      },1450);
    };
    $('answers').append(b);
  }
  if(q.kind==='Spelling'&&q.problem.includes('_')){
    // A brief word preview keeps the puzzle playable without a speech engine.
    $('prompt').textContent='Remember the word';
    $('problem').textContent=q.reveal;
    $('answers').inert=true;
    $('hint').disabled=true;
    wordTimer=setTimeout(()=>{
      $('prompt').textContent=q.prompt;
      $('problem').textContent=q.problem;
      $('answers').inert=false;
      $('hint').disabled=false;
    },prefs.age<9?2000:1500);
  }
  $('quiz').showModal();$('quiz').scrollTop=0;say(q.spoken);
}
function finish(){
  soundtrack(false);phase='result';clearInputs();
  menuMusic();
  const won=game.won();
  const legacyBest=Number(read('space_adventure_high_scores')[player])||0;
  if(!race){
    prefs.best=Math.max(prefs.best||0,round.points);
  }else if(won) prefs.wins++;
  const end=round.level===10;
  prefs[saves]=end?1:round.level+1;
  const title=end?(race?'Ten races complete!':'Ten missions complete!'):race?(won?'First place!':'Race complete!'):'Mission complete!';
  $('result').querySelector('h2').textContent=title;
  save('family-arcade-2',profiles);
  $('summary').textContent='Great work, '+playerName()+'!\n'+round.points+' stars · '+round.solved+' solved\n'+(race?prefs.wins+' wins overall':'Personal best · '+prefs.best+' stars'+(legacyBest?'\nClassic best · '+legacyBest+' points':''));
  $('next').textContent=end?'Play again':race?'Next race':'Next mission';
  $('result').showModal();$('result').scrollTop=0;effect('finish');say(title+' '+named('Amazing work'));
}
$('result').oncancel=menu;
$('again').onclick=()=>{prefs[saves]=round.level;start()};
$('next').onclick=start;
