'use strict';
let arcadeDispose=()=>{};
function renderArcade(){
 arcadeDispose();
 const A=ArcadeCore;
 const record=state.arcade[week.id]||(state.arcade[week.id]={xp:0,total:0,history:[],session:null,updated:Date.now()});
 const persist=()=>{record.updated=Date.now();resume({view:'arcade'});};
 let timer=null;
 arcadeDispose=()=>{clearInterval(timer);const audio=document.querySelector('#arcade-audio');if(audio)audio.pause();};
 audioCleanup=arcadeDispose;
 const s=record.session;
 const names={listen:'Catch the message',shuffle:'Sentence shuffle',speak:'Say it to save it',write:'Quiet rescue'};
 const icons={listen:'♫',shuffle:'Aa',speak:'☏',write:'✎'};
 const prizes=['🌲','🏠','🚲','☕','🚋','⛵'];
 const count=Math.floor(record.xp/60);
 const collection=`<div class="arcade-collection" aria-label="Collection: ${count} rewards">${prizes.map((p,i)=>`<span class="${count>i?'unlocked':''}" aria-label="${count>i?'Unlocked':'Locked'} reward ${i+1}">${count>i?p:'◇'}</span>`).join('')}</div><p class="small muted">${record.xp} stars · ${record.total} rounds practised · ${count>=6?'Your little Finnish town is complete.':`${60-record.xp%60} stars to your next town piece.`}</p>`;
 const shell=body=>{ $('#content').innerHTML=`<div class="arcade"><section class="box arcade-stage">${body}</section><p class="small muted arcade-note">Stars reward practice, not YKI proficiency. Keep longer speaking, writing and exam practice in your weekly plan.</p></div>`;};
 if(!s){
  shell(`<p class="eyebrow">SMALL BREAK. LITTLE ADVENTURE.</p><div class="arcade-mascot" aria-hidden="true">✦</div><h2 class="arcade-title">A little Finnish.<br>A little more fun.</h2><p>Catch a message. Build a sentence. Help someone out.</p><div class="arcade-options"><label>Break length<select id="arcade-length"><option value="6">About 5 minutes · 6 rounds</option><option value="12">About 10 minutes · 12 rounds</option></select></label><label>Play style<select id="arcade-mode"><option value="sound">Listen + speak</option><option value="quiet">Quiet · read + write</option></select></label></div><button id="arcade-play" class="primary arcade-play">Play →</button><p class="small muted">Week ${week.id} content. No countdown pressure. Stop whenever you need.</p>${collection}`);
  $('#arcade-play').onclick=()=>{const count=Number($('#arcade-length').value),mode=$('#arcade-mode').value;const queue=A.queue(week,mode,count,record.history);if(queue.length!==count){toast('This week does not have enough arcade content yet.');return;}record.session={mode,count,queue,index:0,combo:0,earned:0,selected:[],draft:'',result:'',helped:false,reviewed:false};persist();renderArcade();};return;
 }
 if(s.index>=s.queue.length){
  shell(`<p class="eyebrow">BREAK COMPLETE</p><div class="arcade-mascot" aria-hidden="true">✦</div><h2 class="arcade-title">Hyvin tehty!</h2><p>You reached the end of ${s.count} rounds.<br><strong>${s.earned} stars earned</strong> — your progress stays with you.</p>${collection}<div class="button-row"><button id="arcade-again" class="primary">Another break</button><button id="arcade-home" class="secondary">Back to my week</button></div>`);
  $('#arcade-again').onclick=()=>{record.session=null;persist();renderArcade();};$('#arcade-home').onclick=()=>{record.session=null;persist();go({view:'overview'});};return;
 }
 const r=s.queue[s.index],card=week.cards.find(c=>c.id===r.id),task=week.tasks.find(t=>t.id===r.id),q=task?.questions.find(q=>q.number===r.q);
 if((r.kind==='shuffle'&&!card)||(r.kind!=='shuffle'&&(!task||task.simulation))||(r.kind==='listen'&&!q?.key)){
  record.session=null;persist();renderArcade();toast('The study content changed. Start a fresh arcade break.');return;
 }
 const finish=(result)=>{
  if(s.result)return;
  s.result=result;
  const points=result==='correct'?(s.helped?5:10):result==='practice'?10:0;
  s.combo=result==='correct'?s.combo+1:0;s.earned+=points;record.xp+=points;
  if(points){record.total++;record.history=[...record.history.filter(id=>id!==r.id),r.id].slice(-100);}
  persist();renderArcade();
 };
 let content='';
 let words=[];
 if(r.kind==='shuffle'){
  words=card.fi.trim().split(/\s+/);
  // Stable tile order keeps a saved in-progress arrangement meaningful after reload.
  const order=words.map((_,i)=>i).sort((a,b)=>{const salt=parseInt(card.id.slice(0,6),16);return ((a+1)*7919+salt*(a+3))%104729-((b+1)*7919+salt*(b+3))%104729;});
  if(order.every((x,i)=>x===i))order.reverse();
  if(s.selected.some(i=>i>=words.length)){s.selected=[];persist();}
  content=`<p class="small muted">Rebuild the source phrase. Tap a placed word to put it back. Other Finnish word orders may also be valid.</p><p class="arcade-prompt" lang="ru">${esc(card.ru)}</p><div class="arcade-answer" aria-label="Your sentence" lang="fi">${s.selected.length?s.selected.map((i,n)=>`<button class="arcade-tile" data-remove="${n}" ${s.result?'disabled':''}>${esc(words[i])}</button>`).join(''):'<span class="muted">Your sentence goes here…</span>'}</div><div class="arcade-tiles" lang="fi">${order.map(i=>`<button class="arcade-tile" data-word="${i}" ${s.selected.includes(i)||s.result?'disabled':''}>${esc(words[i])}</button>`).join('')}</div>${!s.result?'<div class="button-row"><button id="arcade-check" class="primary">Check sentence</button><button id="arcade-hint" class="quiet">Show phrase</button></div>':''}`;
 }else if(r.kind==='listen'){
  const answers=[...new Set([q.key.answer,...task.questions.filter(x=>x.key&&x.number!==q.number).map(x=>x.key.answer)])];
  const offset=q.number%answers.length;const choices=[...answers.slice(offset),...answers.slice(0,offset)];
  content=`<p class="small muted">Play the short recording, then catch the detail. Replay as often as you like.</p><audio id="arcade-audio" controls preload="metadata" src="${esc(task.audio)}"></audio><p id="arcade-audio-status" class="small muted">Press play to unlock the answers.</p><h3 lang="fi">${esc(q.text)}</h3><div class="arcade-choices">${choices.map((a,i)=>`<button class="secondary" data-listen="${i}" disabled lang="fi">${esc(a)}</button>`).join('')}</div>${s.result?`<details><summary>Read the transcript</summary><div class="prose" lang="fi">${task.transcript}</div></details>`:''}`;
  r.choices=choices; // Presentation only; stripped from validated backups.
 }else{
  content=`<p class="small muted">${r.kind==='write'?'Help with a short message: write 2–3 Finnish sentences.':'Help with a short reply: speak Finnish for about 30 seconds.'}</p><h3 class="arcade-prompt">${esc(task.title)}</h3><p>Include a useful detail and a reason with <em lang="fi">koska</em>. Invent details if you need to.</p>${r.kind==='write'?`<label for="arcade-draft">Your Finnish reply</label><textarea id="arcade-draft" lang="fi" maxlength="10000" ${s.result?'disabled':''}>${esc(s.draft)}</textarea>`:`<div class="arcade-clock" id="arcade-clock">0:30</div><p class="small muted">Speak aloud. This version does not record or automatically grade your voice.</p>${!s.result?'<button id="arcade-timer" class="secondary">Start speaking timer</button>':''}`}<label class="arcade-review"><input type="checkbox" id="arcade-reviewed" ${s.reviewed?'checked':''} ${s.result?'disabled':''}> ${r.kind==='write'?'I checked that my reply addresses the situation and includes a reason.':'I spoke aloud, addressed the situation, and included a reason.'}</label>${!s.result?'<button id="arcade-practised" class="primary">Rescue complete · +10 stars</button>':''}`;
 }
 const feedback=s.result?`<div class="arcade-feedback ${s.result==='review'?'needs-retry':''}" role="status"><h3>${s.result==='correct'?'Nice catch! ✦':s.result==='practice'?'Rescue complete! ✦':s.result==='skipped'?'Another one awaits.':'A chance for a rematch.'}</h3>${['review','correct'].includes(s.result)?`<p lang="fi">${esc(r.kind==='shuffle'?card.fi:q.key.answer)}</p>`:''}<p class="small">${s.result==='review'?'Study the supplied answer, then try again.':s.result==='practice'?'Practice recorded by you. For language feedback, bring this response to a tutor or your normal study review.':s.result==='correct'?`${s.helped?5:10} stars · ${s.combo} in a row`:'No stars lost. You can practise this later.'}</p><div class="button-row">${s.result==='review'?'<button id="arcade-retry" class="secondary">Try again · +5 stars</button>':''}<button id="arcade-next" class="primary">${s.index===s.count-1?'Finish break':'Next round →'}</button></div></div>`:'';
 shell(`<div class="arcade-hud"><span>ROUND ${s.index+1} / ${s.count}</span><strong>✦ ${s.earned} <span class="small">stars</span></strong><button id="arcade-pause" class="quiet">Save & leave</button></div><div class="arcade-track"><div style="width:${s.index/s.count*100}%"></div></div><p class="eyebrow">${icons[r.kind]} ${names[r.kind].toUpperCase()}</p>${content}${feedback}${!s.result?'<button id="arcade-skip" class="quiet arcade-skip">Skip this round</button>':''}`);
 $('#arcade-pause').onclick=()=>{persist();go({view:'overview'});};
 if($('#arcade-skip'))$('#arcade-skip').onclick=()=>finish('skipped');
 if($('#arcade-next'))$('#arcade-next').onclick=()=>{s.index++;s.selected=[];s.draft='';s.result='';s.helped=false;s.reviewed=false;persist();renderArcade();};
 if($('#arcade-retry'))$('#arcade-retry').onclick=()=>{s.result='';s.selected=[];s.helped=true;persist();renderArcade();};
 if(r.kind==='shuffle'){
  $$('[data-word]').forEach(b=>b.onclick=()=>{s.selected.push(Number(b.dataset.word));persist();renderArcade();});
  $$('[data-remove]').forEach(b=>b.onclick=()=>{s.selected.splice(Number(b.dataset.remove),1);persist();renderArcade();});
  if($('#arcade-check')){ $('#arcade-check').disabled=s.selected.length!==words.length;$('#arcade-check').onclick=()=>finish(C.normalize(s.selected.map(i=>words[i]).join(' '))===C.normalize(card.fi)?'correct':'review');}
  if($('#arcade-hint'))$('#arcade-hint').onclick=()=>{s.helped=true;finish('review');};
 }else if(r.kind==='listen'){
  const audio=$('#arcade-audio');
  audio.onplay=()=>{$('#arcade-audio-status').textContent='Listen for the detail. You can replay the recording.';if(!s.result)$$('[data-listen]').forEach(b=>b.disabled=false);};
  audio.onerror=()=>{$('#arcade-audio-status').textContent='Audio could not load. Check your connection, or skip this round.';};
  $$('[data-listen]').forEach(b=>b.onclick=()=>{s.draft=r.choices[Number(b.dataset.listen)];finish(s.draft===q.key.answer?'correct':'review');});
 }else if(!s.result){
  const update=()=>{$('#arcade-practised').disabled=!s.reviewed||(r.kind==='write'&&!s.draft.trim());};update();
  $('#arcade-reviewed').onchange=e=>{s.reviewed=e.target.checked;persist();update();};
  if($('#arcade-draft'))$('#arcade-draft').oninput=e=>{s.draft=e.target.value;s.reviewed=false;$('#arcade-reviewed').checked=false;persist();update();};
  $('#arcade-practised').onclick=()=>finish('practice');
  if($('#arcade-timer'))$('#arcade-timer').onclick=()=>{clearInterval(timer);let seconds=30;$('#arcade-timer').textContent='Restart timer';$('#arcade-clock').textContent='0:30';timer=setInterval(()=>{seconds--;$('#arcade-clock').textContent=seconds?`0:${String(seconds).padStart(2,'0')}`:'Hyvä! Finish your thought.';if(!seconds)clearInterval(timer);},1000);};
 }
}
