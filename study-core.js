(function(root){
'use strict';
const A=root.ArcadeCore||(typeof require!=='undefined'?require('./arcade-core.js'):null);
const normalize=s=>String(s??'').normalize('NFC').toLocaleLowerCase('fi').replace(/[.,!?…:;"“”()]/g,'').replace(/\s+/g,' ').trim();
const keyMatch=(answer,accepted)=>!!normalize(answer)&&accepted.some(a=>normalize(answer)===normalize(a));
const freshState=()=>({version:2,arcade:{},cards:{},tasks:{},audio:{},sessions:{},days:{},nav:{week:1,view:'overview',day:1},resume:null});
function interval(card,rating,now=Date.now()) {const level=card?.level||0;return {level:rating===2?Math.min(level+1,6):0,due:now+(rating===0?60000:(rating===1?1:[3,7,14,30,60,90,120][level])*86400000),updated:now};}
function isObj(v){return !!v&&typeof v==='object'&&!Array.isArray(v);}
function safeBackup(v){
 if(!isObj(v)||v.version!==2)throw Error('Choose an Askel weekly-learning backup.');
 const s=freshState();const bad=['__proto__','constructor','prototype'];
 for(const type of ['cards','tasks','audio','sessions','days']){
  if(!isObj(v[type]))throw Error('The backup is incomplete.');
  for(const [id,item] of Object.entries(v[type])){
   if(bad.includes(id))throw Error('Invalid backup key.');
   if(type==='days'){if(!/^\d{4}-\d{1,2}-\d{1,2}$/.test(id)||!Number.isInteger(item)||item<0)throw Error('Invalid daily count.');s.days[id]=item;continue;}
   if(!isObj(item))throw Error('Invalid progress record.');
   if(type==='cards'){
    if(!/^[a-f0-9]{16}$/.test(id)||!Number.isFinite(item.due)||item.due<0||!Number.isInteger(item.level)||item.level<0||item.level>6)throw Error('Invalid card progress.');
    s.cards[id]={due:item.due,level:item.level,updated:Number(item.updated)||0};
   }else if(type==='tasks'){
    if(!/^\d{1,2}-(?:[RGLSW]\d|C)$/.test(id))throw Error('Invalid task identifier.');
    const answers={},feedback={};
    if(!isObj(item.answers||{})||!isObj(item.feedback||{}))throw Error('Invalid task answers.');
    for(const [q,a] of Object.entries(item.answers||{})){if(!/^\d+$/.test(q)||typeof a!=='string'||a.length>100000)throw Error('Invalid answer.');answers[q]=a;}
    for(const [q,f] of Object.entries(item.feedback||{})){if(!/^\d+$/.test(q)||!['match','review','accepted','partial','retry','empty'].includes(f))throw Error('Invalid feedback.');feedback[q]=f;}
    if(typeof (item.draft||'')!=='string'||(item.draft||'').length>500000)throw Error('Invalid draft.');
    s.tasks[id]={answers,feedback,draft:item.draft||'',done:!!item.done,checked:!!item.checked,updated:Number(item.updated)||0};
   }else if(type==='audio'){
    if(!/^\d{1,2}-(?:L\d|day-\d{2}-[a-z]+)$/.test(id)||!Number.isFinite(item.position)||item.position<0||item.position>86400)throw Error('Invalid audio position.');
    s.audio[id]={position:item.position,done:!!item.done,rate:[.75,1,1.25,1.5].includes(item.rate)?item.rate:1,updated:Number(item.updated)||0};
   }else{
    if(!/^\d{1,2}$/.test(id)||!Array.isArray(item.queue)||item.queue.length>2000||item.queue.some(x=>typeof x!=='string'||!/^[a-f0-9]{16}$/.test(x))||!Number.isInteger(item.index)||item.index<0||item.index>item.queue.length)throw Error('Invalid vocabulary session.');
    s.sessions[id]={queue:item.queue,index:item.index,mode:['recall','type','choice'].includes(item.mode)?item.mode:'recall',direction:item.direction==='fi'?'fi':'ru',revealed:!!item.revealed,typed:typeof item.typed==='string'?item.typed:'',choice:typeof item.choice==='string'?item.choice:'',choices:Array.isArray(item.choices)?item.choices.filter(x=>typeof x==='string').slice(0,4):[],updated:Number(item.updated)||0};
   }
  }
 }
 s.arcade=A.validate(v.arcade||{});
 const validNav=n=>isObj(n)&&Number.isInteger(n.week)&&n.week>=1&&n.week<=22&&['overview','vocabulary','tasks','audio','program','arcade'].includes(n.view);
 if(validNav(v.nav))s.nav={week:v.nav.week,view:v.nav.view,day:Math.max(1,Math.min(7,Number(v.nav.day)||1)),task:typeof v.nav.task==='string'?v.nav.task:undefined,group:typeof v.nav.group==='string'?v.nav.group:undefined};
 if(validNav(v.resume))s.resume={...v.resume,week:v.resume.week,view:v.resume.view};
 return s;
}
function mergeState(current,incoming){
 for(const group of ['cards','tasks','audio','sessions','arcade'])for(const [id,item] of Object.entries(incoming[group])){if(!current[group][id]||(item.updated||0)>(current[group][id].updated||0))current[group][id]=item;}
 for(const [day,n] of Object.entries(incoming.days))current.days[day]=Math.max(n,current.days[day]||0);
 if(incoming.resume&&(!current.resume||(incoming.resume.updated||0)>(current.resume.updated||0)))current.resume=incoming.resume;
 return current;
}
root.StudyCore={normalize,keyMatch,freshState,interval,safeBackup,mergeState};
if(typeof module!=='undefined')module.exports=root.StudyCore;
})(typeof window!=='undefined'?window:globalThis);
