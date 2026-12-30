'use strict';
const moves=asset('moves'),terrain=asset('terrain');
function createGame(){
  const {easy,level,world}=round;
  const title=worlds[world];
  const touch=matchMedia('(pointer:coarse)').matches;
  const guide=(easy?'':'Hold → to run. ')+(touch?'Tap to jump!':'Space to jump!')+'\nJump again in the air to go higher.';
  controls(easy?['jump']:['left','right','jump']);
  const powers=[
    ['Star magnet','Star magnet','Solve it to pull in the stars!'],
    ['Jetpack','Fuel the jetpack','Solve it to fly over danger!'],
    ['Shield','Shield generator','Solve it to cross gaps safely!']
  ];
  let x=0,y=0,vy=0,facing=1,jumps=0,stun=0,cam=0,steps=0,idle=0,landing=0,launch=0;
  let coyote=0,grace=0,moving=false,falling=false,platform=null;
  const speed=(easy?138:207)+level*2;
  const length=speed*(easy?32:41);
  const items=[],pads=[],hazards=[],buddies=[];
  const gravity=world===0?990:1140;
  const spacing=easy?430:400;
  const pattern=easy?['gap','fire','spikes','platform','spring']:['gap','fire','robot','platform','spikes','spring'];
  for(let pos=420,i=0;pos<length-220;pos+=spacing,i++){
    const type=pattern[(i+level-1)%pattern.length];
    const gap=type==='gap',raised=type==='platform';
    if(raised)pads.push({x:pos-84,y:104});
    else hazards.push({x:pos,type,r:gap?(easy?31:57):28,cleared:false});
    for(let j=-2;j<=2;j++){
      items.push({x:pos+j*49,y:raised?158:46+Math.round(112*Math.cos(j*Math.PI/4)),id:items.length});
    }
    items.push({x:pos+190,y:45,id:items.length});
  }
  for(let i=0;i<3;i++)buddies.push({x:length*(.14+.34*i),id:(prefs.hero+i+1)%8});
  const sparks=Array.from({length:48},()=>[Math.random(),Math.random(),random(1,3)]);
  const accent=colors[prefs.color];
  const palette=[
    ['#6c4596','#392969','#151438','#8259be','#72f7fb'],
    ['#bf522c','#8d392c','#421f34','#ef8543','#ffd378'],
    ['#146460','#0d4443','#082e3d','#32af61','#abf263']
  ][world];
  function unit(){return Math.min(H/630,W/(easy?460:526),1.85)}
  function floor(){return H*(W<H ? .705 : .755)}
  function power(name){return round.boost>0&&round.power===name}
  function input(key){
    if(key!=='jump'||jumps>=2||stun>0||launch||power('Jetpack'))return;
    if(falling&&y< -30)return;
    vy=jumps===0?580:474;jumps++;landing=0;coyote=0;falling=false;platform=null;
    effect('jump',jumps);burst((x-cam)*unit(),floor()-y*unit(),accent);
  }
  function rescue(obstacleX){
    // Place the hero on clear ground before this obstacle, even after a long jump.
    const checkpoint=obstacleX-(facing===1?1:-1)*(easy?105:132);
    burst((x-cam)*unit(),floor()-22*unit(),'#ffb33a');
    effect('hit');stun=.36;platform=null;
    if(easy){x=checkpoint;vy=560;jumps=1;grace=2.3}
    else{x=checkpoint;vy=0;jumps=0;grace=1.65}
    falling=false;y=0;
    message(easy?'Up we go!':'Try another jump!',1);
  }
  function update(dt){
    if(launch){launch+=dt;return}
    const dir=easy?1:Number(!!keys.right)-Number(!!keys.left);
    stun-=dt;grace-=dt;landing-=dt;coyote-=dt;
    idle=dir?0:idle+dt;
    if(idle>5){message('Hold → to run');say('Hold the right arrow to run.');idle=-9}
    if(dir)facing=dir;
    moving=!!dir&&stun<=0;
    if(moving){x=Math.max(0,x+dir*speed*dt);steps+=dt}
    const u=unit();
    cam=x-Math.min(W/u*.29,305);
    const gap=hazards.find(h=>h.type==='gap'&&Math.abs(x-h.x)<h.r);
    const protectedNow=power('Shield')||grace>0;
    const last=y;
    for(const pad of pads){
      pad.y=104+(easy?0:Math.sin(time*2.4+pad.x)*28);
      if(platform===pad)y=pad.y;
    }
    if(power('Jetpack')){
      platform=null;falling=false;vy=0;jumps=0;
      y+=(169+Math.sin(time*4)*10-y)*Math.min(dt*9,1);
    }else{
      vy-=gravity*dt;y+=vy*dt;
      if(vy<=0){
        const pad=pads.find(p=>x>=p.x-12&&x<=p.x+180&&(last>=p.y-2||platform===p)&&y<=p.y);
        if(pad||y<=0&&(!gap||protectedNow)&&!falling){
          if(vy< -155){landing=.15;burst((x-cam)*u,floor()-y*u,accent,4)}
          y=pad?pad.y:0;vy=0;jumps=0;platform=pad;coyote=.105;
        }else{
          platform=null;
          if(y<0&&coyote<=0)falling=true;
          if(jumps===0&&coyote<=0)jumps=1;
        }
      }
      if(y< -74)rescue(gap?.x??x);
    }
    for(const hazard of hazards){
      const dx=x-hazard.x;
      if(dx< -180||dx>180)continue;
      if(hazard.type==='gap'||stun>0||hazard.cleared)continue;
      const offset=hazard.type==='robot'?Math.sin(time*2)*34:0;
      if(Math.abs(dx-offset)>hazard.r||y>38)continue;
      if(hazard.type==='spring'){
        if(vy>0)continue;
        vy=706;jumps=1;effect('jump');hazard.cleared=true;
      }else if(!protectedNow&&!power('Jetpack')){
        if(easy)hazard.cleared=true;
        rescue(hazard.x);
      }
    }
    for(const item of items){
      if(item.hit||Math.abs(item.x-x)>280)continue;
      const dx=x-item.x,dy=y+47-item.y;
      if(power('Star magnet')){item.x+=dx*dt*7;item.y+=dy*dt*7}
      if(Math.hypot(dx,dy)<(power('Jetpack')?189:easy?65:53)){
        item.hit=true;collect((item.x-cam)*u,floor()-item.y*u);
      }
    }
    for(const friend of buddies){
      if(friend.hit||Math.abs(friend.x-x)>46||Math.abs(y-96)>88)continue;
      friend.hit=true;collect((x-cam)*u,floor()-130*u,5);
      message(heroes[friend.id]+' rescued! +5');say(named('Great teamwork'));
    }
    round.progress=x/length;
    if(x>=length){launch=.01;effect('power');message('Liftoff!',1)}
  }
  function ledge(left,top,width,depth){
    const back=ctx.createLinearGradient(0,top,0,top+depth);
    back.addColorStop(0,palette[0]);back.addColorStop(.42,palette[1]);back.addColorStop(1,palette[2]);
    polygon(back,left,top,left+width,top,left+width-10,top+depth*.68,left+width*.65,top+depth,left+14,top+depth*.83);
    polygon(palette[1],left+4,top+12,left+width*.46,top+14,left+width*.27,top+depth*.71);
    polygon(palette[0],left+width*.48,top+15,left+width-7,top+11,left+width*.67,top+depth*.86);
    polygon(palette[3],left-2,top,left+width+2,top,left+width-4,top+13,left+8,top+18);
    polygon(palette[4],left-2,top,left+width+2,top,left+width,top+5,left+1,top+8);
  }
  function obstacle(h){
    const px=h.x-cam;
    if(px< -100||px>W/unit()+100||h.cleared)return;
    ctx.save();ctx.translate(px,0);
    if(h.type==='fire'){
      glowAt(0,-22,77,'#ff7b19c0');
      sprite(scenery,4,4,0,3,75+5*Math.sin(time*12));
    }else if(h.type==='spikes'){
      for(let i=-1;i<=1;i++){
        const m=i*20;
        polygon('#ed1650',m-13,0,m,-40,m+13,0);
        polygon('#ffac9a',m-13,-2,m,-40,m,-11);
      }
    }else if(h.type==='robot'){
      ctx.translate(Math.sin(time*2)*34,-28+Math.sin(time*5)*4);
      sprite(scenery,5,4,0,28,66);
    }else if(h.type==='spring'){
      sprite(scenery,7,4,0,4,59+4*Math.sin(time*4));
    }
    ctx.restore();
  }
  function draw(){
    const u=unit(),ground=floor(),vw=W/u;
    cam=x-Math.min(vw*.29,305);
    const width=Math.max(W*1.26,H*1.48);
    ctx.fillStyle=palette[2];ctx.fillRect(0,0,W,H);
    if(sky.naturalWidth)ctx.drawImage(sky,(W-width)*(world ? .36:.74)-W*.21*round.progress,0,width,H*.96);
    const glow=ctx.createRadialGradient(W*.77,H*.12,0,W*.77,H*.12,Math.max(W,H)*.65);
    glow.addColorStop(0,'#fff5c92e');glow.addColorStop(1,'#fff5c900');
    ctx.fillStyle=glow;ctx.fillRect(0,0,W,ground);
    if(!reduceMotion.matches){
      // Nearer motes drift by faster. Their motion follows the camera in either direction.
      for(let i=0;i<20;i++){
        const span=W+100,near=(i%5+1)/5;
        const px=((i*137-cam*u*(.15+near*.59)-time*14)%span+span)%span-50;
        const py=ground*(.16+.8*((i*.618)%1)) + 9*Math.sin(time+i);
        const size=1+near*2;
        const tint=['#b3daff','#ffd193','#fbff72'][world];
        glowAt(px,py,size*4,tint+'66');
        oval(px,py,size*.68,size*.68,tint+'cd');
      }
      if(world===0){
        const t=(time%6)/1.5;
        if(t<1){
          const sx=W*(1.1-t),sy=ground*(.05+.38*t);
          ctx.globalAlpha=Math.sin(t*Math.PI);
          polygon('#bcf5ff',sx,sy,sx+W*.12,sy-ground*.045,sx,sy+2);
          glowAt(sx,sy,12,'#d4fdffdf');ctx.globalAlpha=1;
        }
      }
    }
    if(world!==1)for(const [a,b,s] of sparks){
      const px=((a*W-cam*.06)%W+W)%W;
      oval(px,b*H*.74,s*.55,s*.55,world?'#fff683':'#fffbd7');
    }
    ctx.save();ctx.translate(0,ground);ctx.scale(u,u);
    const below=(H-ground)/u;
    const layer=terrain.naturalHeight/3,depth=Math.max(166,below),tileWidth=depth*3;
    function surface(left,right){
      ctx.save();ctx.beginPath();ctx.rect(left,0,right-left,below);ctx.clip();
      for(let i=Math.floor((left+cam)/tileWidth);i*tileWidth-cam<right;i++){
        ctx.save();ctx.translate(i*tileWidth-cam,0);
        if(i%2){ctx.translate(tileWidth,0);ctx.scale(-1,1)}
        ctx.drawImage(terrain,0,world*layer+2,terrain.naturalWidth,layer-4,-.6,-5,tileWidth+1.2,depth+6);
        ctx.restore();
      }
      const shade=ctx.createLinearGradient(0,0,0,below);
      shade.addColorStop(0,'#080d3000');shade.addColorStop(1,'#080d3077');
      ctx.fillStyle=shade;ctx.fillRect(left,0,right-left,below);
      ctx.restore();
    }
    function land(start,end){
      if(end<=start)return;
      ctx.fillStyle=palette[2];ctx.fillRect(start,0,end-start,below);
      // Anchor the terrain to the world so rocks stay put as a gap passes offscreen.
      for(let tile=Math.floor((start+cam)/170);tile*170-cam<end;tile++){
        const i=Math.max(start,tile*170-cam);
        const w=Math.min(end,(tile+1)*170-cam)-i;
        if(w<1)continue;
        if(w<26){
          ctx.fillStyle=palette[3];ctx.fillRect(i,0,w,15);
          ctx.fillStyle=palette[4];ctx.fillRect(i,0,w,7);
          continue;
        }
        if(w>90&&tile%3===0){
          if(world===1)sprite(scenery,6,4,i+44,10,62);
          else sprite(props,world===2?1:3,3,i+45,5,69);
        }
        if(!layer)ledge(i,0,w,Math.min(160,below));
      }
      if(layer)surface(start,end);
    }
    let start=Math.floor(cam/170)*170-cam;
    for(const h of hazards){
      if(h.type!=='gap'||h.x+h.r<cam-170||h.x-h.r>cam+vw+170)continue;
      const edge=h.x-cam-h.r;
      land(start,edge);
      ctx.fillStyle='#100d2a';ctx.fillRect(edge,0,h.r*2,below);
      const lava=ctx.createLinearGradient(0,70,0,Math.max(120,below));
      lava.addColorStop(0,'#ffdb3e');lava.addColorStop(.15,'#ff7418');lava.addColorStop(1,'#ab1246');
      ctx.fillStyle=lava;ctx.fillRect(edge,70,h.r*2,below);
      glowAt(edge+h.r,70,h.r*2,'#ff771aaa');
      for(let i=0;i<h.r*2;i+=10)oval(edge+i,72+Math.sin(i+time*6)*3,7,6,'#ffbb3e');
      if(power('Shield')||grace>0){
        ctx.fillStyle='#7bfbff';ctx.fillRect(edge,0,h.r*2,6);
      }
      start=edge+h.r*2;
    }
    land(start,vw+170);
    for(const pad of pads)if(pad.x>cam-170&&pad.x<cam+vw)ledge(pad.x-cam,-pad.y,168,43);
    for(const h of hazards)obstacle(h);
    for(const item of items){
      const px=item.x-cam;
      if(item.hit||px< -20||px>vw+20)continue;
      const py=-item.y+Math.sin(time*3.5+item.id)*4;
      glowAt(px,py,34,'#ffc647ad');star(px,py,17);
      const twinkle=reduceMotion.matches?0:Math.pow(Math.max(0,Math.cos(time*3+item.id)),12);
      if(twinkle>.05){
        const r=twinkle*9,sx=px+9,sy=py-10;
        polygon('#fff',sx-r,sy,sx-1,sy-1,sx,sy-r,sx+1,sy-1,sx+r,sy,sx+1,sy+1,sx,sy+r,sx-1,sy+1);
      }
    }
    for(const friend of buddies){
      const px=friend.x-cam;
      if(friend.hit||px< -50||px>vw+50)continue;
      const py=-148+Math.sin(time*3)*7;
      glowAt(px,py,54,'#50eaffad');
      oval(px,py,39,39,'#d9faff39');ctx.lineWidth=1.6;ctx.strokeStyle='#b0f8ff';ctx.stroke();
      oval(px-18,py-25,7,3,'#ffffffda');sprite(cast,friend.id,4,px,py+30,62);
    }
    const end=length-cam;
    if(end<vw+90){
      const ry=6-480*launch*launch;
      if(launch){
        polygon('#ff9c35',end-23,ry-12,end,ry+111+Math.sin(time*34)*20,end+23,ry-12);
        polygon('#fff8a0',end-16,ry-14,end,ry+70,end+16,ry-14);
      }
      sprite(props,4,3,end,ry,200);
    }
    if(launch){ctx.restore();return}
    const px=x-cam,py=-y;
    if(!falling){
      const base=platform?-platform.y:0;
      oval(px,base+3,35-Math.min(18,(y+base)*.08),6,'#15143788');
    }
    if(!reduceMotion.matches&&moving)for(let i=1;i<8;i++){
      ctx.globalAlpha=.64-i*.08;
      const tx=px-facing*(23+i*10),ty=py-31+Math.sin(time*8+i*.7)*5;
      glowAt(tx,ty,24-i,accent+'ed');
      oval(tx,ty,7-i*.55,4-i*.33,accent);
    }
    ctx.globalAlpha=1;
    if(power('Shield')||power('Star magnet')||grace>0){
      oval(px,py-43,62,62,'#68f6ff35');
      ctx.lineWidth=2;ctx.strokeStyle='#baf7ff';ctx.stroke();
      if(power('Star magnet'))for(let i=0;i<4;i++)star(px+62*Math.cos(time*4+i*1.57),py-43+62*Math.sin(time*4+i*1.57),8);
    }
    const air=vy!==0||power('Jetpack'),stride=Math.sin(steps*15);
    const run=!air&&moving&&Math.abs(stride)>.42;
    ctx.translate(px,py+4-(run&&!reduceMotion.matches?6:0));
    ctx.scale(facing,1);
    if(power('Jetpack')){
      glowAt(-58,-29,50,'#36faffb0');
      polygon('#0ff',-42,-40,-90,-9+Math.sin(time*28)*5,-32,-27);
      oval(-32,-43,10,21,'#5788ca');
    }
    if(!reduceMotion.matches){
      ctx.rotate(air?clamp(-vy/4400,-.13,.13):stride*.045);
      const k=Math.max(0,landing);
      ctx.scale(1+k*.5,1-k*.74);
    }
    if((air||run)&&moves.naturalWidth)sprite(moves,prefs.hero+(air?8:0),4,0,0,94);
    else sprite(cast,prefs.hero,4,0,0,94);
    ctx.restore();
  }
  return {title,guide,intro:easy?'Tap to jump over gaps!':'Move right. Jump over gaps!',powers,input,draw,update,won:()=>true,readyToFinish:()=>launch>=1.5};
}
