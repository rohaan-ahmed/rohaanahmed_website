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
  // Cache just the chosen vehicle and its turning pose in the selected paint.
  function painted(source){
    const tile=document.createElement('canvas');
    tile.width=tile.height=256;
    function paint(){
      const c=tile.getContext('2d'),size=source.naturalWidth/3;
      if('filter' in c)c.filter='hue-rotate('+hues[prefs.color]+'deg)';
      c.drawImage(source,prefs.ride%3*size,Math.floor(prefs.ride/3)*size,size,size,0,0,256,256);
      if(!('filter' in c)&&prefs.color&&location.protocol!=='file:'){
        const pixels=c.getImageData(0,0,256,256),data=pixels.data;
        const rgb=colors[prefs.color].slice(1).match(/../g).map(v=>parseInt(v,16)/255);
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
  function input(key){
    if(key!=='left'&&key!=='right')return;
    const was=targetLane;
    targetLane=clamp(was+(key==='left'?-1:1),-1,1);
    if(targetLane!==was){effect('turn');bank=targetLane-was}
  }
  function project(d,l=0){
    const k=20/(20+d),width=Math.min(W*.49,H*.82);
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
      if(flight<=0){landing=.19;effect('turn');const p=project(0,lane);burst(p.x,p.y,'#efffff')}
    }
    const pace=active('Turbo')?1.52:charge>0?1.32:slow>0 ? .56:1;
    rev(pace+Math.sin(distance*.15)*.07);
    distance+=dt*speed*pace;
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
    polygon(color,a.x+a.w*l,a.y-1.5,a.x+a.w*r,a.y-1.5,b.x+b.w*r,b.y+.8,b.x+b.w*l,b.y+.8);
  }
  function draw(){
    const horizon=H*.323;
    ctx.fillStyle='#43c5f6';ctx.fillRect(0,0,W,H);
    const width=Math.max(W*1.12,horizon*2.4);
    if(sky.naturalWidth){
      const sh=Math.min(sky.naturalHeight,sky.naturalWidth*horizon*1.24/width*1.55);
      ctx.drawImage(sky,0,(sky.naturalHeight-sh)*.65,sky.naturalWidth,sh,(W-width)/2-curve*W*.06,0,width,horizon*1.24);
    }
    ctx.fillStyle=['#159ec9','#c3e2f9','#253065'][world];ctx.fillRect(0,horizon*1.24,W,H);
    const offset=distance%4;
    let a=project(4*43-offset);
    for(let i=42;i>=-1;i--){
      const d=i*4-offset,b=project(d),n=Math.floor(distance/4)+i;
      const even=n%2===0;
      band(a,b,-4,4,world===1?(even?'#e3f1ff':'#d3eaff'):world===2?(even?'#252051':'#29245c'):(even?'#8bce4c':'#7ec346'));
      band(a,b,-1.13,1.13,world===2?(even?'#ff57ce':'#54edff'):even?'#fb363f':'#fff');
      band(a,b,-1.01,1.01,'#f1f6ff');
      band(a,b,-.985,.985,world===2?'#231f45':world===1?'#586d8c':'#414863');
      for(const side of [-1,1]){
        if(even)band(a,b,side*.333-.011,side*.333+.011,'#f5fbff');
        band(a,b,side*.93-.008,side*.93+.008,'#c7d1e3');
        if(d>0&&d<125){
          if(!world&&n%6===0) sprite(props,0,3,b.x+side*b.w*1.62,b.y,b.w*1.04);
          if(!world&&n%6===1) sprite(props,1,3,b.x+side*b.w*1.46,b.y+b.w*.05,b.w*.56);
          if(world===1&&n%5===0)sprite(scenery,0,4,b.x+side*b.w*1.6,b.y,b.w*.91);
          if(world===1&&n%10===2)sprite(scenery,1,4,b.x+side*b.w*1.33,b.y,b.w*.32);
          if(world===2&&n%9===1)sprite(scenery,2,4,b.x+side*b.w*1.96,b.y,b.w*1.26);
          if(world===2&&n%4===0){
            const x=b.x+side*b.w*1.28;
            ctx.fillStyle=n%8===0?'#ff62c8':'#64f9ff';
            ctx.fillRect(x,b.y-b.w*.85,b.w*.038,b.w*.85);
            ctx.fillRect(x-(side>0?b.w*.24:0),b.y-b.w*.85,b.w*.26,b.w*.028);
          }
          if(n%18===4) sprite(props,2,3,b.x+side*b.w*1.32,b.y,b.w*.68);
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
    if(finish<110)for(let j=0;j<3;j++)for(let i=0;i<18;i++)
      band(project(finish+j+1),project(finish+j),i/9-1,(i+1)/9-1,(i+j)%2?'#fff':'#10112b');
    if(lead>-4){
      ctx.save();ctx.globalAlpha=clamp((lead+4)/7,0,1);
      const p=project(Math.max(lead,0)+8,clamp(Math.sin(time*.67)*2,-1,1));
      oval(p.x,p.y,p.w*.24,p.w*.045,'#13133388');
      sprite(vehicles,prefs.ride===1?2:1,3,p.x,p.y+p.w*.064,p.w*.46);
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
        case 'star':star(0,-.21-.024*Math.sin(time*5),.125);break;
        case 'block':sprite(vehicles,5,3,0,.039,.43);break;
        case 'cone':sprite(turning,5,3,0,.022,.41);break;
        case 'tyre':
          ctx.translate(0,-.12);ctx.rotate(time*5);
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
          polygon(ramp?'#ff8922':'#11c9dc',-.26,0,-.21,-h,.21,-h,.26,0);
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
    oval(p.x,p.y-size*.02,size*(.46-lift*.15),size*.07,'#09092299');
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
  }
  return {title,guide,intro:'Steer left and right to collect stars!',powers,update,input,draw,won:()=>lead<=0};
}
