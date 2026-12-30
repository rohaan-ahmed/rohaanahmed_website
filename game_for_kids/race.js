'use strict';
const vehicles=asset('garage'),turning=asset('turn');
function createGame(){
  const {easy,level,world}=round;
  const title=worlds[world];
  const touch=matchMedia('(pointer:coarse)').matches;
  const guide=(touch?'Tap left or right to steer.':'Steer with ← and →.')+'\nCatch stars and dodge obstacles!';
  controls(['left','right']);
  const powers=[
    ['Turbo','Start the turbo','Solve it for a speed boost!'],
    ['Shield','Fix the shield','Solve it to bounce off obstacles!'],
    ['Magnet','Star magnet','Solve it to pull in stars!']
  ];
  let distance=0,lane=0,targetLane=0,slow=0,charge=0,lead=5,curve=0,bank=0,flight=0,landing=0;
  const speed=(easy?12:18)+level*.28;
  let drivingTime=0;
  const length=speed*(easy?34:45);
  const rows=[];
  let path=0;
  const obstacles=['cone','block',world===1?'ice':'slick','tyre'];
  for(let i=0,d=31;d<length-14;d+=speed*(easy?2.15:1.48),i++){
    if(i>0&&i%3!==1)path=path===0?pick([-1,1]):0;
    const type=i%6===2?'ramp':i%6===4?'strip':'star';
    rows.push({d,lane:path,type});
    const others=shuffle([-1,0,1].filter(l=>l!==path));
    if(i>0&&(!easy||i%3!==0)){
      rows.push({d,lane:others[0],type:obstacles[(i-1)%4]});
      if(!easy&&i%5===3)rows.push({d,lane:others[1],type:'cone'});
    }
  }
  // Paint each vehicle once, never filter the whole canvas during a race.
  function painted(source,ride=prefs.ride,color=prefs.color){
    const tile=document.createElement('canvas');
    tile.width=tile.height=256;
    function paint(){
      const c=tile.getContext('2d'),size=source.naturalWidth/3;
      if('filter' in c)c.filter='hue-rotate('+hues[color]+'deg)';
      c.drawImage(source,ride%3*size,Math.floor(ride/3)*size,size,size,0,0,256,256);
      if(!('filter' in c)&&color&&location.protocol!=='file:'){
        const pixels=c.getImageData(0,0,256,256),data=pixels.data;
        const rgb=colors[color].slice(1).match(/../g).map(v=>parseInt(v,16)/255);
        for(let i=0;i<data.length;i+=4){
          const base=Math.max(data[i+1],data[i+2]),chroma=data[i]-base;
          if(chroma>20)for(let j=0;j<3;j++)data[i+j]=base+chroma*rgb[j];
        }
        c.putImageData(pixels,0,0);
      }
    }
    if(source.naturalWidth)paint();else source.addEventListener('load',paint,{once:true});
    return tile;
  }
  const car=painted(vehicles),turn=painted(turning);
  const fleet=[0,2,3,1].map((ride,i)=>painted(vehicles,ride,(prefs.color+[4,2,6,3][i])%8));
  function input(key){
    if(key!=='left'&&key!=='right')return;
    const was=targetLane;
    targetLane=clamp(was+(key==='left'?-1:1),-1,1);
    if(targetLane!==was){bank=targetLane-was;effect('turn',bank)}
  }
  function project(d,l=0){
    const k=15/(15+d),width=Math.min(W*.49,H*.82);
    const y=H*(.323+.528*k);
    const x=W*.5+curve*(1-k)*(1-k)*Math.min(W,H)*.39;
    const w=width*k;
    return {x:x+w*l*.6667,y,w,k};
  }
  function active(name){return round.boost>0&&round.power===name}
  function update(dt){
    lane+=(targetLane-lane)*(1-Math.exp(-dt*13));
    bank-=Math.sign(bank)*Math.min(Math.abs(bank),dt*3.65);
    charge-=dt;slow-=dt;landing-=dt;
    if(flight>0){
      flight-=dt;
      if(flight<=0){landing=.19;effect('land');const p=project(0,lane);burst(p.x,p.y,'#efffff')}
    }
    const pace=active('Turbo')?1.52:charge>0?1.32:slow>0 ? .56:1;
    rev(pace+Math.sin(distance*.15)*.07);
    distance+=dt*speed*pace;
    drivingTime+=dt;
    lead=clamp(lead+dt*speed*((easy?1.015:1.058)-pace),-40,30);
    curve=reduceMotion.matches?0:Math.sin(distance*.015+level)*.56+Math.sin(distance*.032)*.24;
    for(const row of rows){
      if(row.passed||row.d>distance)continue;
      row.passed=true;
      const inLane=Math.abs(lane-row.lane)<.5;
      if(!inLane&&!(row.type==='star'&&active('Magnet')))continue;
      const p=project(0,lane);
      row.hit=true;
      if(row.type==='star'){
        collect(p.x,p.y-p.w*.32);lead-=3;
      }else if(row.type==='ramp'){
        flight=.95;effect('jump');lead-=3;
      }else if(row.type==='strip'){
        charge=1.6;effect('power');message('Zoom!',.65);
      }else if(flight<=0){
        if(active('Shield')||active('Turbo')){
          burst(p.x,p.y-p.w*.3,'#56faff');
        }else{
          slow=easy ? .65:1;effect('hit');burst(p.x,p.y-p.w*.3,'#ff9d2e');
          message('Keep going!',.72);
        }
      }
    }
    round.progress=distance/length;
    $('rival').style.left=clamp((distance+lead)/length*100,0,100)+'%';
  }
  function band(a,b,l,r,color){
    polygon(color,a.x+a.w*l,a.y-.55,a.x+a.w*r,a.y-.55,b.x+b.w*r,b.y+.55,b.x+b.w*l,b.y+.55);
  }
  function draw(){
    const horizon=H*.323;
    ctx.fillStyle='#43c5f6';ctx.fillRect(0,0,W,H);
    const width=Math.max(W*1.12,horizon*2.4);
    if(sky.naturalWidth){
      const sh=Math.min(sky.naturalHeight,sky.naturalWidth*horizon*1.24/width*1.55);
      ctx.drawImage(sky,0,(sky.naturalHeight-sh)*.65,sky.naturalWidth,sh,(W-width)/2-curve*W*.06,0,width,horizon*1.24);
    }
    if(sky.naturalWidth){
      // Continue the shoreline with soft horizontal ripples down the sides of the track.
      const sh=Math.min(sky.naturalHeight,sky.naturalWidth*horizon*1.24/width*1.55);
      const top=horizon*1.24-1,dy=Math.ceil(sh*.19/sky.naturalWidth*width);
      const sy=(sky.naturalHeight-sh)*.65+sh*.81;
      for(let row=0;row<Math.ceil((H-top)/dy);row++){
        ctx.save();ctx.translate((W-width)/2-curve*W*.06,top+row*dy);
        if(row%2===0){ctx.translate(0,dy);ctx.scale(1,-1)}
        ctx.drawImage(sky,0,sy,sky.naturalWidth,sh*.19,0,0,width,dy+1);
        ctx.restore();
      }
      const sea=ctx.createLinearGradient(0,top,0,H*.72);
      sea.addColorStop(0,'#ffffff00');sea.addColorStop(1,['#0caccc','#e8f5ff','#1d1c44'][world]);
      ctx.fillStyle=sea;ctx.fillRect(0,top,W,H-top);
    }
    // One world coordinate for paint, scenery, finish line and every obstacle.
    // Shorter dashes and tighter perspective suggest speed without changing timing.
    const step=2,offset=distance%step;
    const asphalt=ctx.createLinearGradient(0,horizon,0,H);
    asphalt.addColorStop(0,['#98aac6','#aecfe7','#705ba4'][world]);
    asphalt.addColorStop(.36,['#465272','#55677f','#302d5b'][world]);
    asphalt.addColorStop(1,['#222a40','#334057','#151333'][world]);
    // Draw the continuous asphalt in one pass, avoiding bright seams across the track.
    const sections=[];
    for(let i=65;i>=-2;i--)sections.push(project(i*step-offset));
    function ribbon(l,r,paint){
      ctx.fillStyle=paint;ctx.beginPath();
      for(const p of sections)ctx.lineTo(p.x+l*p.w,p.y);
      for(let i=sections.length-1;i>=0;i--){
        const p=sections[i];ctx.lineTo(p.x+r*p.w,p.y);
      }
      ctx.closePath();ctx.fill();
    }
    const verge=ctx.createLinearGradient(0,horizon,0,H);
    verge.addColorStop(0,['#bce95d','#ffffff','#454686'][world]);
    verge.addColorStop(1,['#419a32','#add2f2','#100d28'][world]);
    ribbon(-2.55,2.55,['#ffde99','#daeafa','#bb6aff'][world]);
    ribbon(-2.43,2.43,verge);
    ribbon(-1.045,1.045,'#f1f6ff');
    ribbon(-.985,.985,asphalt);
    for(const side of [-1,1]){
      for(const line of [.84,.48,.17])ribbon(side*line-.043,side*line+.043,'#080b221a');
      if(world===2)ribbon(side*.91-.035,side*.91+.035,side<0?'#fb42cb44':'#44edff44');
      ribbon(side*.93-.008,side*.93+.008,'#c7d1e3');
    }
    let a=sections[0];
    for(let i=64;i>=-2;i--){
      const d=i*step-offset,b=sections[65-i],n=Math.floor(distance/step)+i;
      const even=n%2===0;
      for(const side of [-1,1]){
        if(even)band(a,b,side*1.13,side*2.43,'#ffffff12');
        band(a,b,side*1.015,side*1.13,world===2?(even?'#ff57ce':'#54edff'):even?'#ed3949':'#fff');
        if(d<28){
          const t=side*(.09+.8*Math.abs(Math.sin(n*77+side)));
          band(a,b,t-.002,t+.002,'#e3efff22');
        }
        if(even)band(a,b,side*.333-.011,side*.333+.011,'#f5fbff');
        if(d>-4&&d<95){
          const v=n+(side>0?3:0),size=b.w*(.85+.12*Math.cos(v*1.2));
          if(world!==2&&v%8===0)oval(b.x+side*b.w*1.58,b.y,size*.46,size*.065,'#0d1b4150');
          if(!world&&v%8===0)sprite(props,0,3,b.x+side*b.w*1.62,b.y,size*1.15);
          if(!world&&v%8===1)sprite(props,1,3,b.x+side*b.w*1.46,b.y+b.w*.05,size*.54);
          if(world===1&&v%8===0)sprite(scenery,0,4,b.x+side*b.w*1.6,b.y,size);
          if(world===1&&v%16===3)sprite(scenery,1,4,b.x+side*b.w*1.36,b.y,b.w*.35);
          if(world===2&&n%9===1)sprite(scenery,2,4,b.x+side*b.w*1.96,b.y,b.w*1.26);
          if(world===2&&n%4===0){
            const x=b.x+side*b.w*1.28;
            glowAt(x-side*b.w*.18,b.y-b.w*.83,b.w*.34,n%8===0?'#ff46ddad':'#33f7ffad');
            ctx.fillStyle=n%8===0?'#ff62c8':'#64f9ff';
            ctx.fillRect(x,b.y-b.w*.85,b.w*.038,b.w*.85);
            ctx.fillRect(x-(side>0?b.w*.24:0),b.y-b.w*.85,b.w*.26,b.w*.028);
          }
          if(n%32===4) sprite(props,2,3,b.x+side*b.w*1.32,b.y,b.w*.68);
        }
        if(n%3===0&&d>0){
          const x=b.x+side*b.w*1.16;
          ctx.fillStyle='#e3ecff';ctx.fillRect(x,b.y-b.w*.16,b.w*.028,b.w*.16);
          ctx.fillStyle='#ff3b47';ctx.fillRect(x,b.y-b.w*.14,b.w*.028,b.w*.046);
        }
      }
      a=b;
    }
    if(world===2){
      const fly=reduceMotion.matches ? .2:(time*.11)%1;
      sprite(scenery,3,4,W*(1.1-fly*1.2),H*(.2+.03*Math.sin(time*2)),Math.min(W,H)*.16);
    }
    const finish=length-distance;
    if(finish<110){
      for(let j=0;j<3;j++)for(let i=0;i<18;i++)
        band(project(finish+j+1),project(finish+j),i/9-1,(i+1)/9-1,(i+j)%2?'#fff':'#10112b');
      for(const side of [-1,1]){
        const p=project(finish);
        sprite(props,2,3,p.x+side*p.w*1.19,p.y,p.w*.81);
      }
    }
    // The pack can be passed without penalties. Leave the centre open for the route.
    for(let i=2;i>=0;i--){
      const z=17+i*18+drivingTime*speed*(.91+.012*i)-distance;
      if(z< -4||z>90)continue;
      const side=i%2?1:-1;
      const p=project(Math.max(z,0),side*(1.07+.065*Math.sin(time*.64+i)));
      ctx.save();ctx.globalAlpha=clamp((z+4)/9,0,1);
      oval(p.x,p.y,p.w*.19,p.w*.038,'#13133388');
      ctx.drawImage(fleet[i],p.x-p.w*.188,p.y-p.w*.337,p.w*.376,p.w*.376);
      ctx.restore();
    }
    if(lead>-4){
      ctx.save();ctx.globalAlpha=clamp((lead+4)/7,0,1);
      const p=project(Math.max(lead,0)+8,.72+.34*Math.sin(time*.67));
      oval(p.x,p.y,p.w*.24,p.w*.045,'#13133388');
      ctx.drawImage(fleet[3],p.x-p.w*.23,p.y-p.w*.396,p.w*.46,p.w*.46);
      polygon('#fe578e',p.x-p.w*.052,p.y-p.w*.5,p.x+p.w*.052,p.y-p.w*.5,p.x,p.y-p.w*.44);
      if(p.w>50)sprite(cast,(prefs.hero+1)%8,4,p.x,p.y-p.w*.46,p.w*.14);
      ctx.restore();
    }
    if(world===1&&!reduceMotion.matches)for(let i=0;i<65;i++){
      oval((i*61+Math.sin(time+i)*12)%W,(i*97+time*68)%H,1.7,1.7,'#fff');
    }
    for(let i=rows.length-1;i>=0;i--){
      const item=rows[i],z=item.d-distance;
      if(item.hit||z< -6||z>100)continue;
      const p=project(z,item.lane);
      ctx.save();ctx.translate(p.x,p.y);ctx.scale(p.w,p.w);
      oval(0,0,.17,.033,'#11122d66');
      switch(item.type){
        case 'star':{
          const y=-.21-.024*Math.sin(time*5);
          glowAt(0,y,.22,'#ffcf4499');star(0,y,.125);break;
        }
        case 'block':sprite(vehicles,5,3,0,.039,.43);break;
        case 'cone':sprite(turning,5,3,0,.022,.41);break;
        case 'tyre':
          ctx.translate(0,-.12);
          oval(0,0,.13,.13,'#15142e');oval(0,0,.094,.094,'#575873');
          oval(0,0,.06,.06,'#191835');polygon('#ff7538',-.02,-.128,.02,-.128,.02,-.067,-.02,-.067);
          break;
        case 'ice':case 'slick':
          oval(0,-.04,.225,.082,item.type==='ice'?'#69ebff':'#101227');
          oval(-.04,-.065,.098,.013,'#f7ffff');
          oval(.12,-.02,.028,.01,'#9085ff');
          break;
        case 'strip':case 'ramp':{
          const ramp=item.type==='ramp',h=ramp ? .21:.13;
          const tint=ctx.createLinearGradient(0,-h,0,0);
          tint.addColorStop(0,ramp?'#ffde59':'#99fff3');tint.addColorStop(1,ramp?'#ed5711':'#0583de');
          polygon(tint,-.26,0,-.21,-h,.21,-h,.26,0);
          for(let j=0;j<2;j++){
            const y=-j*h*.45;
            polygon('#ffffea',-.16,y,0,y-h*.29,.16,y,.16,y-.03,0,y-h*.29-.03,-.16,y-.03);
          }
          break;
        }
      }
      ctx.restore();
    }
    const p=project(0,lane),size=Math.min(p.w*.57,H*.37);
    const lift=flight>0?Math.sin(flight/.95*Math.PI):0;
    const y=p.y-size*lift*.58;
    const turbo=active('Turbo')||charge>0;
    if(turbo&&!reduceMotion.matches){
      for(let j=0;j<24;j++){
        const k=(time*1.52+j*.38197)%1;
        const dx=(j%2?1:-1)*(.47+.48*Math.sin(j*147)**2)*W;
        const dy=(.18+.75*Math.cos(j*8)**2)*H;
        const x=W/2+dx*k,sy=horizon+dy*k;
        ctx.globalAlpha=.55*Math.sin(k*Math.PI);
        polygon(j%3?'#9bfbff':'white',x,sy,x+dx*.15,sy+dy*.15,x+3,sy+1);
      }
      ctx.globalAlpha=1;
      glowAt(p.x,p.y,size*.82,'#1feaff88');
    }
    oval(p.x,p.y-size*.02,size*(.46-lift*.15),size*.07,'#09092299');
    if(world===2||turbo){
      ctx.save();ctx.translate(p.x,p.y);ctx.scale(1,.22);
      glowAt(0,0,size*.69,turbo?'#30f5ffdd':colors[prefs.color]+'cc');
      ctx.restore();
    }
    if(turbo)for(const side of [-1,1]){
      const x=p.x+side*size*.17;
      polygon('#15eaff',x-size*.09,y-size*.14,x+size*.09,y-size*.14,x,y+size*(.48+.1*Math.sin(38*time)));
      polygon('white',x-size*.06,y-size*.12,x+size*.06,y-size*.12,x,y+size*.24);
    }
    ctx.save();ctx.translate(p.x,y);
    const steering=Math.abs(bank)>.19&&!reduceMotion.matches;
    if(steering&&bank<0)ctx.scale(-1,1);
    if(!reduceMotion.matches){
      ctx.rotate(steering ? .06*Math.abs(bank):.016*Math.sin(distance*.7));
      const bounce=Math.max(0,landing)*.41;
      ctx.scale(1+bounce,1-bounce+.009*Math.sin(distance*3)+.05*lift);
    }
    if(active('Shield')||active('Magnet')){
      ctx.strokeStyle=active('Shield')?'#57ecff':'#ffd458';ctx.lineWidth=3;
      oval(0,-size*.4,size*.6,size*.56,'#63deff33');ctx.stroke();
    }
    ctx.drawImage(steering&&turning.naturalWidth?turn:car,-size/2,-size*(prefs.ride<2 ? .87:.94),size,size);
    ctx.restore();
    const light=ctx.createLinearGradient(0,horizon,0,H);
    light.addColorStop(0,'#ffffff14');light.addColorStop(.5,'#ffffff00');light.addColorStop(1,'#090d241c');
    ctx.fillStyle=light;ctx.fillRect(0,horizon,W,H-horizon);
  }
  return {title,guide,intro:'Steer left and right to collect stars!',powers,update,input,draw,won:()=>lead<=0};
}
