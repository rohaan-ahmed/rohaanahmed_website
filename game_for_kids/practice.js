'use strict';
// Questions are untimed. Every problem also has a visual cue or a worked hint.
const random = (lo,hi)=>lo+Math.floor(Math.random()*(hi-lo+1));
const pick = list=>list[random(0,list.length-1)];
function shuffle(list){
  for(let i=list.length-1;i>0;i--){
    const j=random(0,i);
    [list[i],list[j]]=[list[j],list[i]];
  }
  return list;
}
const skills=[
  ['Count to 3','Match letters'],
  ['Count to 5','First letters'],
  ['Count and add to 10','First letters'],
  ['Add and subtract to 10','Short words'],
  ['Number bonds to 20','Long vowels'],
  ['Sums to 100 and multiplication','Everyday words'],
  ['Times tables and division','Space words'],
  ['Times tables and halves','Double letters'],
  ['Fractions and division','Tricky endings'],
  ['Fractions and percentages','Silent letters'],
  ['Percentages and equations','Science words'],
  ['Signed numbers and algebra','Tricky vowels'],
  ['Squares and algebra','Advanced spelling']
];
const words=[
 'cat dog bat pen hat car sun red pig map fox bus egg toy cup bug jet cap lip box',
 'rain moon boat feet snow seed team cake kite road goat train soap leaf wheel game stone light',
 'planet summer orange basket garden window winter picnic rocket silver rabbit teacher flower puzzle forest ladder',
 'comet orbit galaxy meteor gravity launch crater shuttle solar astronaut telescope eclipse asteroid satellite planet',
 'balloon kitten traffic blossom address collect letter middle dinner yellow ribbon tunnel sudden success tomorrow',
 'action station question helpful careful kindness joyful beautiful quickly brighter movement excitement adventure curious',
 'knight island honest knee answer autumn whistle castle climb doubt science listen design rhythm thumb',
 'oxygen circuit molecule pressure energy friction velocity engine diameter gravity nucleus experiment atmosphere temperature',
 'receive believe separate neighbour height ancient leisure protein foreign achieve ceiling weird weight business familiar',
 'necessary accommodate privilege perseverance parallel conscience occurrence independent maintenance recommend existence definitely environment extraordinary opportunity'
].map(row=>row.split(' '));
function spelling(age){
  const word=pick(words[Math.max(0,age-6)]).toUpperCase();
  const match=age===3;
  const i=age<=5?0:age===6?1:random(1,word.length-1);
  const answer=word[i];
  const near=['AEIOU','BCDFGHJKLMNPQRSTVWXYZ'].find(set=>set.includes(answer));
  const options=shuffle([...(age>=6?near:'ABCDEFGHIJKLMNOPQRSTUVWXYZ')].filter(c=>c!==answer)).slice(0,age<=4?1:age<8?2:3);
  const single=age<=5;
  const gap=word.slice(0,i)+'_'+word.slice(i+1);
  return {
    prompt:match?'Find the same letter':single?'Which letter comes first?':'Fill the gap',
    problem:match?answer:single?word:gap,
    answer,options:shuffle([...options,answer]),
    spoken:match?'Find the letter '+answer:single?'What is the first letter in '+word.toLowerCase()+'?':'Which letter is missing from '+word.toLowerCase()+'?',
    hint:match?'Look for this shape. '+answer:single?word+' starts with '+answer:word.toLowerCase()+' is spelled '+[...word].join(' · '),
    reveal:match?answer:word,kind:'Spelling'
  };
}
function math(age){
  let a,b,x,problem,answer,hint,count;
  const kind='Math';
  if(age<5 || age===5 && random(0,1)){
    count=answer=random(1,age===3?3:age===4?5:10);
    problem='★'.repeat(count);
    hint='Count with me. '+Array.from({length:count},(_,i)=>i+1).join(', ');
  }else if(age<=7 || age===8 && random(0,1)){
    const cap=[0,0,0,0,0,10,10,20,100][age];
    a=random(1,cap-1); b=random(1,cap-a);
    if(age>=6 && random(0,1)){
      answer=a; problem=(a+b)+' − '+b+' = ?';
      hint=age===6?'Count back '+b+' from '+(a+b)+'.':'What plus '+b+' makes '+(a+b)+'?';
    }else if(age===7 && random(0,1)){
      answer=b; problem=a+' + ? = '+(a+b);hint='Take '+a+' away from '+(a+b)+'.';
    }else{
      answer=a+b;problem=a+' + '+b+' = ?';
      hint=age<7?'●'.repeat(a)+' + '+'●'.repeat(b):'Start at '+Math.max(a,b)+' and count on '+Math.min(a,b)+'.';
    }
  }else if(age<=11){
    const cap=age===8?5:age===9?10:12;
    a=random(2,cap); b=random(2,cap);
    if(age>=10 && random(0,2)===0){
      const part=age===10?2:pick([2,3,4]);
      answer=a;problem='1/'+part+' of '+a*part+' = ?';hint='Divide '+a*part+' into '+part+' equal groups.';
    }else if(age>=9 && random(0,1)){
      answer=a;problem=a*b+' ÷ '+b+' = ?';hint='What times '+b+' makes '+a*b+'?';
    }else{
      answer=a*b;problem=a+' × '+b+' = ?';hint='Add '+b+' to '+(a-1)*b+' for the last group.';
    }
  }else if(age<=13 && random(0,1)){
    a=pick([10,25,50,75]);b=random(1,10)*20;
    answer=a*b/100;problem=a+'% of '+b+' = ?';
    hint=a===75?'Find a quarter and multiply by 3.':'Divide '+b+' by '+100/a+'.';
  }else if(age===12){
    const d=pick([5,6,8,10,12]);a=random(1,d-2);b=random(1,d-a-1);
    answer=a+b;problem=a+'/'+d+' + '+b+'/'+d+' = ?/'+d;hint='Keep the bottom number. Add '+a+' and '+b+'.';
  }else if(age===14 && random(0,1)){
    a=random(3,18);b=random(2,15);answer=b-a;problem=b+' − '+a+' = ?';hint='Move '+a+' steps left from '+b+' on the number line.';
  }else if(age===15 && random(0,1)){
    a=random(3,15);b=random(1,9);answer=a*a+b;problem=a+'² + '+b+' = ?';hint='First multiply '+a+' by itself, then add '+b+'.';
  }else{
    a=random(2,9);x=random(2,12);b=age>13?random(2,16):0;
    answer=x;problem=a+'x'+(b?' + '+b:'')+' = '+(a*x+b);
    hint=(b?'Subtract '+b+' from both sides. ':'')+'Divide '+a*x+' by '+a+'.';
  }
  const size=age<=4?2:age<=7?3:4;
  const choices=[];
  for(let delta=1;delta<=5;delta++){
    for(const value of [answer+delta,answer-delta]){
      if(value>=(count?1:age===14?-30:0) && (!count || value<=(age===3?3:age===4?5:10))) choices.push(value);
    }
  }
  const options=shuffle([answer,...shuffle(choices.slice(0,size+1)).slice(0,size-1)]);
  const algebra=problem.includes('x');
  const prompt=count?'How many stars?':algebra?'Find x':'What’s missing?';
  const spoken=count?prompt:(algebra?'Find x. ':'')+problem.replaceAll('−',' minus ').replaceAll('÷',' divided by ').replaceAll('×',' times ').replaceAll('²',' squared ').replaceAll('/',' over ').replaceAll('=',' equals ').replaceAll('?',' what ').replaceAll('+',' plus ');
  return {kind,problem,answer,options,hint,prompt,spoken,count,reveal:count?answer+' '+(answer===1?'star':'stars'):algebra?'x = '+answer:problem.replace('?',answer)};
}
function challenge(age,subject,recent){
  let q;
  for(let i=0;i<16;i++){
    q=subject==='Math'?math(age):spelling(age);
    if(!recent.slice(age===3?-2:age===4?-4:-7).includes(q.problem))break;
  }
  recent.push(q.problem);
  if(recent.length>7) recent.shift();
  return q;
}
