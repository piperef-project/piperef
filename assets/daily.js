/* Daily piping challenge on the homepage. Same question for everyone on a given date; streak kept in this browser only. */
import {START,Q} from './challenges.js?v=20261209d';
const N=Q.length,KEY='piperef-daily';
const [y0,m0,d0]=START.split('-').map(Number);
const t=new Date(),dayN=Math.floor((Date.UTC(t.getFullYear(),t.getMonth(),t.getDate())-Date.UTC(y0,m0-1,d0))/864e5);
const qi=n=>((n%N)+N)%N;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function load(){try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return {}}}
function save(s){try{localStorage.setItem(KEY,JSON.stringify(s))}catch(e){}}
/* Hearts: start with 3, up to 5. A right answer earns a heart, a wrong answer or a missed day costs one.
   A wrong answer keeps the streak (only the heart is lost). Lose the last heart and the streak starts again at 0 with 3 hearts. */
const CH=3,HMAX=5;
const missedSince=s=>s.last==null?0:Math.max(0,dayN-s.last-1);
const heartsOf=s=>Math.min(HMAX,s.ch==null?CH:s.ch);
/* hearts and streak as they stand today before today's answer (missed days taken off) */
function standing(s){if(s.last==null)return {h:CH,st:0,reset:false};const c=heartsOf(s);if(s.last===dayN)return {h:c,st:s.streak||0,reset:false};
  const h=c-missedSince(s);return h<=0?{h:CH,st:0,reset:true}:{h,st:s.streak||0,reset:false};}
function chancesLeft(s){return standing(s).h;}
function streakNow(s){return standing(s).st;}
/* ---- LinkedIn share: a different post and a different note from Pipe Ref for every person and every day ---- */
const hash=str=>{let h=2166136261;for(const c of str){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
const pickOf=(arr,seed)=>arr[seed%arr.length];
const OK_OPEN=['Day {d} of my piping streak: done ✅','Another day, another piping question answered right ✅ Streak: {d} {days}.','Kept my Pipe Ref streak alive: {d} {days} in a row 🔥','Today’s piping challenge: solved ✅ ({d}-day streak)','{d} {days} straight of daily piping practice, and today’s answer was right ✅','Small habit, steady progress: day {d} of the daily piping challenge ✅','Got today’s piping challenge right ✅ Streak now {d} {days}.','Daily piping check-in: correct answer, {d}-day streak 💪'];
const FIRST_OK=['Started a daily piping challenge streak today, and got it right ✅','Day 1 of daily piping practice: correct answer ✅','New habit: one piping question a day. Today’s answer: right ✅'];
const FIRST_NO=['Started a daily piping challenge streak today. Missed it, but learnt why 📘','Day 1 of daily piping practice: today’s question taught me something new 📘'];
const NO_OPEN=['Day {d} of my piping streak: today’s question taught me something new 📘','Missed today’s piping challenge, but I learnt why. Streak: {d} {days}.','Not every answer is right, but every day counts. Piping streak: {d} {days} 📘','Today’s piping question caught me out, and now I know the answer for site. Day {d}.'];
const MID=['Today’s topic: {t}. “{q}”','The question ({t}): “{q}”','Topic of the day: {t}. Question: “{q}”'];
const ACC=['So far {c} of {p} answered right.','Score so far: {c} out of {p}.','Running tally: {c} right from {p} days.'];
const CTA=['Try today’s question (no sign-up): https://piperef.net','Can you get it right? https://piperef.net','Join the daily piping challenge: https://piperef.net','One question a day for piping engineers: https://piperef.net'];
const TAGS=['#PipingEngineering #PipingDesign #EPC #PipeRef','#Piping #ProcessPiping #EngineeringLife #PipeRef','#PipingDesign #OilAndGas #ContinuousLearning #PipeRef','#PipingEngineer #ASME #DailyLearning #PipeRef'];
const PRAISE_OK=['Sharp work. That is the kind of detail that saves a rework on site.','Well done! Engineers who check the small things build plants that run.','Spot on. Keep this streak going and the code books will start to feel familiar.','Right answer, good habit. Your future isometric checker thanks you.','Nicely done. Five minutes a day adds up to real expertise.','Correct! That knowledge will show up in your next design review.','That is how good piping engineers are made: one right call at a time.','Great going. Consistency beats cramming, every time.'];
const PRAISE_NO=['Good try. Today’s miss is tomorrow’s right call on site.','No problem: reading the why is where the learning happens.','Every senior engineer got this kind of question wrong once. Keep going.','You showed up, and that is what builds a streak. See you tomorrow.','Now you know it, and it will stick. Same time tomorrow?'];
const MILE={3:'3 days in a row, a habit is forming!',7:'A full week of daily piping practice. Impressive!',14:'Two weeks straight. That is real discipline.',30:'30 days! You are in the top league of Pipe Ref regulars.',50:'50-day streak. Remarkable consistency.',100:'100 days. Legendary.'};
function shareText(s,q,ok){const seed=hash((s.uid||'x')+':'+dayN),d=streakNow(s),days=d===1?'day':'days';
  const fill=t=>t.replace(/\{d\}/g,d).replace(/\{days\}/g,days).replace(/\{t\}/g,q.t).replace(/\{q\}/g,q.q).replace(/\{c\}/g,s.correct||0).replace(/\{p\}/g,s.played||0);
  return [fill(pickOf(d<=1?(ok?FIRST_OK:FIRST_NO):(ok?OK_OPEN:NO_OPEN),seed)),fill(pickOf(MID,seed>>>3)),MILE[d]?MILE[d]:fill(pickOf(ACC,seed>>>5)),fill(pickOf(CTA,seed>>>7)),pickOf(TAGS,seed>>>9)].join('\n\n');}
function praise(s,ok){const seed=hash((s.uid||'x')+'|'+dayN),d=streakNow(s);return (MILE[d]?MILE[d]+' ':'')+pickOf(ok?PRAISE_OK:PRAISE_NO,seed>>>2);}
function heartNote(s){const x=s.hd;if(!x||x.day!==dayN)return '';const h=heartsOf(s);
  const t=x.r?`<b>Out of hearts.</b> Your streak starts again, with ${CH} fresh hearts.`:x.d>0?`<b>+1 heart.</b> You now have ${h} of ${HMAX}.`:x.d<0?`<b>−1 heart.</b> ${h} left. Your streak is safe; answer tomorrow’s question right to win the heart back.`:`<b>Hearts full</b> (${HMAX} of ${HMAX}).`;
  return `<p class="dc-hn ${x.r||x.d<0?'no':'ok'}">${t}</p>`;}
export function mount(root){
  const card=root.querySelector('#dcCard'),stats=root.querySelector('#dcStats');
  let open=false;
  if(!card)return;
  const q=Q[qi(dayN)];
  function render(){
    const s=load(),pick=(s.ans||{})[dayN];const done=pick!==undefined;if(!s.uid){s.uid=Math.random().toString(36).slice(2,10);save(s);}
    const hero=card.closest('.dc-hero');if(hero)hero.classList.toggle('dc-collapsed',done&&!open);card.classList.toggle('dc-min',done&&!open);
    if(done&&!open){const ok=pick===q.a;
      card.innerHTML=`<button type="button" class="dc-fold" aria-expanded="false"><span class="dc-mark ${ok?'ok':'no'}">${ok?'✓':'✗'}</span><span class="dc-ft"><small>Today’s challenge · ${ok?'answered right':'answered'}</small><b>${esc(q.q)}</b></span><span class="dc-more">Show</span></button>`;}
    else card.innerHTML=`${done?'<button type="button" class="dc-hide" aria-expanded="true">Hide ▲</button>':''}<div class="dc-top"><span class="dc-tag">Today’s challenge · ${esc(q.t)}</span><span class="dc-num">#${q.n}</span></div>
     <h2 class="dc-q">${esc(q.q)}</h2>
     <div class="dc-opts">${q.o.map((o,i)=>{let c='';if(done){if(i===q.a)c=' ok';else if(i===pick)c=' no';}
       return `<button type="button" class="dc-opt${c}" data-i="${i}" ${done?'disabled':''}><span>${esc(o)}</span>${done&&i===q.a?'<em>Correct</em>':done&&i===pick?'<em>Not this one</em>':''}</button>`;}).join('')}</div>
     ${done?`<div class="dc-ans"><b class="${pick===q.a?'ok':'no'}">${pick===q.a?'Right!':'Not quite.'} The answer is: ${esc(q.o[q.a])}.</b><p>${esc(q.e)}</p>${heartNote(s)}
       <div class="dc-links">${q.g?`<a class="dc-btn" href="${q.g}">Read the guide</a>`:''}<a class="dc-btn alt" href="${q.k}">Open the tool</a></div>
       <div class="dc-share"><p class="dc-praise"><b>Pipe Ref says:</b> ${esc(praise(s,pick===q.a))}</p>
        <div class="dc-links"><button type="button" class="dc-btn dc-li" data-share="li"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3zM9 9h3.8v1.7h.1c.5-1 1.8-2 3.7-2 4 0 4.7 2.6 4.7 6V21h-4v-5.6c0-1.3 0-3-1.9-3s-2.1 1.4-2.1 2.9V21H9z"/></svg>Share on LinkedIn</button><button type="button" class="dc-btn alt" data-share="copy">Copy post</button></div>
        <p class="dc-shmsg" aria-live="polite"></p></div>
       <p class="dc-next">Come back tomorrow for the next one.</p></div>`:'<p class="dc-hint">Pick an answer. No sign-up needed.</p>'}`;
    const st=streakNow(s);
    const cl=chancesLeft(s);if(stats)stats.innerHTML=`<div class="dc-stat"><span>Your streak</span><b>${st} ${st===1?'day':'days'}</b></div><div class="dc-stat"><span>Answered right</span><b>${s.correct||0} of ${s.played||0}</b></div><div class="dc-stat" title="A right answer earns a heart (up to ${HMAX}). A wrong answer or a missed day costs one. Lose the last heart and the streak starts again."><span>Hearts</span><b class="dc-ch" aria-label="${cl} of ${HMAX} hearts">${'♥'.repeat(cl)}<i>${'♥'.repeat(HMAX-cl)}</i></b></div>`;
  }
  card.addEventListener('click',e=>{const sh=e.target.closest('[data-share]');if(sh){const st=load(),pk=(st.ans||{})[dayN];if(pk===undefined)return;const txt=shareText(st,q,pk===q.a),m=card.querySelector('.dc-shmsg');
      const copy=()=>navigator.clipboard?navigator.clipboard.writeText(txt).then(()=>true,()=>false):Promise.resolve(false);
      if(sh.dataset.share==='li'){
        /* LinkedIn no longer takes post text in a link. On phones the share sheet passes the text to the LinkedIn app;
           on computers the text is copied and LinkedIn opens with the Pipe Ref link attached, ready for Ctrl+V. */
        if(navigator.share&&matchMedia('(pointer:coarse)').matches){navigator.share({text:txt}).catch(()=>{});return;}
        const w=window.open('https://www.linkedin.com/sharing/share-offsite/?url='+encodeURIComponent('https://piperef.net/?utm_source=linkedin&utm_medium=share&utm_campaign=daily'),'_blank','noopener');
        copy().then(c=>{if(m)m.innerHTML=c?'<b>Your post is copied.</b> In LinkedIn, click in the post box and press <b>Ctrl+V</b> (Mac: ⌘+V), then Post.':'Copy the text below, then paste it in LinkedIn.';if(!c&&m&&!card.querySelector('.dc-txt'))m.insertAdjacentHTML('afterend','<textarea class="dc-txt" rows="8" readonly>'+esc(txt)+'</textarea>');});}
      else copy().then(c=>{if(m)m.textContent=c?'Post copied. Paste it on LinkedIn or anywhere you like.':'Could not copy here: select and copy the text below.';if(!c&&m)m.insertAdjacentHTML('afterend','<textarea class="dc-txt" rows="8" readonly>'+esc(txt)+'</textarea>');});
      try{window.dataLayer&&window.dataLayer.push({event:'daily_share',method:sh.dataset.share});}catch(_){}return;}
    if(e.target.closest('.dc-fold')){open=true;render();return;}if(e.target.closest('.dc-hide')){open=false;render();return;}const b=e.target.closest('.dc-opt');if(!b||b.disabled)return;
    const s=load();s.ans=s.ans||{};if(s.ans[dayN]!==undefined)return;if(!s.uid)s.uid=Math.random().toString(36).slice(2,10);
    const i=+b.dataset.i;{/* misses since the last answer cost hearts first; then a right answer adds a day and a heart, a wrong answer costs a heart */
      const p=standing(s),ok=i===q.a;let h=p.h,st=p.st,r=false,d=0;
      if(ok){st+=1;if(h<HMAX){h+=1;d=1;}}else{h-=1;d=-1;if(h<=0){st=0;h=CH;r=true;}}
      s.streak=st;s.ch=h;s.hd={day:dayN,d,r};}
    s.last=dayN;s.played=(s.played||0)+1;if(i===q.a)s.correct=(s.correct||0)+1;
    s.ans[dayN]=i;const ks=Object.keys(s.ans).map(Number).sort((a,b)=>b-a);ks.slice(14).forEach(k=>delete s.ans[k]);save(s);open=true;render();});
  render();
}
