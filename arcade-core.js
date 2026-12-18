(function(root){
'use strict';
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
function pool(w,mode){
 const sentences=w.cards.filter(c=>c.fi.trim().split(/\s+/).length>=3&&c.fi.trim().split(/\s+/).length<=12&&!c.fi.includes('…')).map(c=>({kind:'shuffle',id:c.id}));
 const listen=w.tasks.filter(t=>t.group==='L'&&t.audio&&!t.simulation).flatMap(t=>t.questions.filter(q=>q.key).map(q=>({kind:'listen',id:t.id,q:q.number})));
 const speak=w.tasks.filter(t=>/^S\d$/.test(t.id)&&!t.simulation).map(t=>({kind:mode==='quiet'?'write':'speak',id:t.id}));
 return {sentences,listen,speak};
}
function queue(w,mode,count,history=[]){
 const p=pool(w,mode),groups=mode==='quiet'?[p.sentences,p.sentences,p.speak]:[p.listen,p.sentences,p.speak];
 const decks=groups.map(g=>shuffle(g).sort((a,b)=>history.includes(a.id)-history.includes(b.id)));
 return Array.from({length:count},(_,i)=>{const deck=decks[i%3];return {...deck[Math.floor(i/3)%deck.length]};}).filter(r=>r.kind);
}
function validate(v){
 if(!v||typeof v!=='object'||Array.isArray(v))throw Error('Invalid arcade progress.');
 const result={};
 for(const [id,r] of Object.entries(v)){
  if(!/^(?:[1-9]|1\d|2[0-2])$/.test(id)||!r||typeof r!=='object')throw Error('Invalid arcade week.');
  const n=(x,max)=>Number.isInteger(x)&&x>=0&&x<=max;
  if(!n(r.xp,1e9)||!n(r.total,1e7)||!Number.isFinite(r.updated)||!Array.isArray(r.history)||r.history.length>100||r.history.some(x=>typeof x!=='string'||x.length>40))throw Error('Invalid arcade totals.');
  let s=null;
  if(r.session){
   const a=r.session;
   if(!['quiet','sound'].includes(a.mode)||![6,12].includes(a.count)||!Array.isArray(a.queue)||a.queue.length!==a.count||!n(a.index,a.count)||!n(a.combo,100)||!n(a.earned,10000)||!Array.isArray(a.selected)||a.selected.length>20||a.selected.some(x=>!n(x,20))||new Set(a.selected).size!==a.selected.length||typeof a.draft!=='string'||a.draft.length>10000||!['','correct','review','practice','skipped'].includes(a.result))throw Error('Invalid arcade session.');
   const queue=a.queue.map(q=>{if(!q||!['shuffle','listen','speak','write'].includes(q.kind)||typeof q.id!=='string'||! /^(?:[a-f0-9]{16}|[LS]\d)$/.test(q.id)||(q.kind==='listen'&&!n(q.q,20)))throw Error('Invalid arcade round.');return {kind:q.kind,id:q.id,...(q.kind==='listen'?{q:q.q}:{})};});
   s={mode:a.mode,count:a.count,queue,index:a.index,combo:a.combo,earned:a.earned,selected:a.selected,draft:a.draft,result:a.result,helped:!!a.helped,reviewed:!!a.reviewed};
  }
  result[id]={xp:r.xp,total:r.total,updated:r.updated,history:r.history,session:s};
 }
 return result;
}
root.ArcadeCore={shuffle,pool,queue,validate};
if(typeof module!=='undefined')module.exports=root.ArcadeCore;
})(typeof window!=='undefined'?window:globalThis);
