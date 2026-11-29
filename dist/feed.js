/* Wortreise Feed — generated only from the existing chapter datasets.
 * No real users, remote social network, AI, or new Supabase tables.
 * Saved in the existing Wortreise progress snapshot through save().
 */
(function(){
'use strict';
var feedChapter=0, feedView='all', feedCursor=0, feedPool=[], feedEligible=[], feedObserver=null, feedViewObserver=null, feedOrder=new Map(), feedPostById=new Map(), feedReviewShown=new Set(), feedDwell=new Map(), feedHints=new Set(), feedRendered=0, feedRepeatCounts=new Map();
var BATCH=6;
var AUTHORS={
 grammar:['Worti','🐻','@worti.grammatik','GRAMMATIK','كمّل الفراغ وركز على القاعدة.'],
 vocab:['Mila','🌿','@mila.wortschatz','WORTSCHATZ','اختار المعنى الصحيح ديال هاد العبارة.'],
 reverse:['Yanis','💬','@yanis.deutsch','ÜBERSETZUNG','شنو هي الجملة اللي كتوافق هاد المعنى؟'],
 article:['Nora','🎨','@nora.artikel','DER • DIE • DAS','بشحال من أداة كتجي هاد الكلمة؟'],
 order:['Leo','🧩','@leo.satzbau','SATZBAU','جمع الكلمات بالترتيب الصحيح.'],
 listen:['Lena','🎧','@lena.hoeren','HÖREN','اسمع الأول، ومن بعد جاوب.'],
 write:['Sara','✍️','@sara.schreiben','SCHREIBEN','جرب تكتب الجملة من الذاكرة.'],
 error:['Emil','🔎','@emil.fehler','FEHLER FINDEN','قلب على الخطأ وصححو.']
};
function safe(s){return esc(String(s==null?'':s))}
function feedData(){
 structure();
 if(!st.lab.wortiFeed||typeof st.lab.wortiFeed!=='object')st.lab.wortiFeed={};
 var d=st.lab.wortiFeed;
 for(var k of ['answers','likes','saved','awarded','completed','seen','history','reviews','mastery','rankRewards'])
  if(!d[k]||typeof d[k]!=='object')d[k]={};
 // Transparent migration: old answers are preserved and count as attempts.
 for(var id of Object.keys(d.answers)){
  if(id.indexOf('~review')!==-1)continue;
  if(d.answers[id]&&!d.completed[id])d.completed[id]=true;
  if(d.answers[id]&&!d.history[id]){
   var a=d.answers[id],at=Date.parse(a.when)||Date.now();
   d.history[id]={attempts:1,errors:a.ok?0:1,firstAt:at,lastAt:at,lastCorrectAt:a.ok?at:0,delayedStreak:0,retainedAt:0};
   if(!d.reviews[id])d.reviews[id]={dueAt:a.ok?at+DAY_MS:0,duePost:0};
  }
  // Migrate prior progress conservatively. Attempts alone earn no medal.
  // A previously verified delayed, unaided recall may keep diamond mastery.
  if(d.answers[id]&&!d.mastery[id]){
   var old=d.answers[id],retained=d.history[id]?.retainedAt||0;
   var trusted=!!(old.ok&&retained&&old.recall&&!old.assisted);
   d.mastery[id]={rank:trusted?4:old.ok?1:0,earnedAt:old.ok?Date.parse(old.when)||Date.now():0,diamondAt:trusted?retained:0};
  }
 }
 // Avoid paying existing XP rewards again when upgrading from the old Feed.
 for(var id of Object.keys(d.mastery))if(d.rankRewards[id]==null){
  var rank=Number(d.mastery[id]?.rank||0);
  d.rankRewards[id]=d.awarded[id]?Math.max(1,rank):0;
 }
 return d;
}

var DAY_MS=86400000;
function origin(p){return p.baseId||p.id}
function cleanAnswer(value){
 return String(value==null?'':value).normalize('NFC').replace(/[.!?;:،؛„“"'«»…]/g,'').replace(/\s+/g,' ').trim()
}
function stage(ch){
 var d=feedData(),p='wrf:'+ch+':',success=0;
 for(var id of Object.keys(d.history))if(id.startsWith(p)&&!id.includes('~')&&d.answers[id]?.ok)success++;
 return success>=22?3:success>=7?2:1;
}

var RANK_XP=[0,5,10,15,25];
var RANKS=[
 {id:0,title:'محاولة',emoji:'↻',short:'تجربة'},
 {id:1,title:'نحاسي',emoji:'🥉',short:'نحاسي'},
 {id:2,title:'فضي',emoji:'🥈',short:'فضي'},
 {id:3,title:'ذهبي',emoji:'🥇',short:'ذهبي'},
 {id:4,title:'ماسي ذهبي',emoji:'💎',short:'ماسي'}
];
function medalRank(p){
 var x=feedData().mastery[typeof p==='string'?p:origin(p)];
 var n=typeof x==='number'?x:Number(x?.rank||0);
 return Number.isFinite(n)?Math.min(4,Math.max(0,n)):0;
}
function medalRail(rank){
 return '<div class="wrf-medal-rail" role="group" aria-label="مراحل إتقان هاد البوست">'+RANKS.slice(1).map(v=>
 '<span class="wrf-medal-cell wrf-medal-'+v.id+(rank>=v.id?' is-unlocked':'')+(rank===v.id?' is-current':'')+'" title="'+v.title+'">'+
 '<span aria-hidden="true">'+v.emoji+'</span><span>'+v.short+'</span></span>').join('')+'</div>';
}
function medalBadge(rank,completed){
 var v=RANKS[rank];
 if(!rank)return completed?'<span class="wrf-activity wrf-complete-label wrf-attempt-label">↻ جاوبتي عليه</span>':'<span class="wrf-activity">✳ تدريب تفاعلي</span>';
 return '<span class="wrf-activity wrf-complete-label wrf-rank-badge wrf-medal-'+rank+'">'+v.emoji+' '+v.title+'</span>';
}
function medalsSummary(ch){
 var d=feedData(),counts=[0,0,0,0,0],p='wrf:'+ch+':';
 for(var id of Object.keys(d.mastery)){
  if(id.startsWith(p)&&!id.includes('~'))counts[medalRank(id)]++;
 }
 return '<div class="wrf-medal-summary" aria-label="الرتب اللي ربحتي فهاد الفصل">'+RANKS.slice(1).map(v=>
 '<span class="wrf-summary-'+v.id+'">'+v.emoji+' '+v.short+' <b>'+counts[v.id]+'</b></span>').join('')+'</div>';
}

function chapterStats(ch){
 var d=feedData(),prefix='wrf:'+ch+':',viewed=0,attempted=0,remembered=0,due=0,now=Date.now();
 for(var id of Object.keys(d.seen))if(id.startsWith(prefix)&&!id.includes('~'))viewed++;
 for(var id of Object.keys(d.completed))if(id.startsWith(prefix)&&!id.includes('~')&&d.completed[id])attempted++;
 for(var id of Object.keys(d.history))if(id.startsWith(prefix)&&!id.includes('~')&&d.history[id]?.retainedAt)remembered++;
 for(var id of Object.keys(d.reviews))if(id.startsWith(prefix)&&!id.includes('~')&&d.reviews[id]?.dueAt<=now)due++;
 return {viewed,attempted,remembered,due,stage:stage(ch)};
}
function statsHTML(ch){
 var s=chapterStats(ch);
 return '<div class="wrf-mastery" id="wrfStats" aria-label="حصيلة التعلم">'+
 '<div><b data-metric="viewed">'+s.viewed+'</b><small>👁 شفتي</small></div>'+
 '<div><b data-metric="attempted">'+s.attempted+'</b><small>✍️ جاوبتي</small></div>'+
 '<div><b data-metric="remembered">'+s.remembered+'</b><small>🧠 تذكرتي بعد نهار+</small></div>'+
 '<div><b data-metric="due">'+s.due+'</b><small>↻ للمراجعة</small></div></div>'+
 '<p class="wrf-stage-tip">كل بوست عندو رتب خاصة به: نحاسي ← فضي ← ذهبي ← ماسي ذهبي. الماسي كتربحو ملي تكتب بلا اقتراحات وبلا تلميحات.</p>'+
 medalsSummary(ch);
}
function updateStats(){
 var node=document.getElementById('wrfStats');if(!node)return;
 var s=chapterStats(feedChapter);
 for(var k of ['viewed','attempted','remembered','due']){
  var el=node.querySelector('[data-metric="'+k+'"]');if(el)el.textContent=s[k];
 }
 var ct=document.querySelector('.wrf-count');if(ct)ct.textContent='✓ '+s.attempted+' مجاوَب';
 var medals=document.querySelector('.wrf-medal-summary');if(medals)medals.outerHTML=medalsSummary(feedChapter);
}
function markSeen(root){
 var d=feedData();
 if(d.seen[root])return;
 d.seen[root]=Date.now();save();updateStats();
}
function watchNewPosts(){
 if(!feedViewObserver)return;
 document.querySelectorAll('.wrf-post').forEach(node=>{
  if(node.dataset.tracked==='true')return;
  node.dataset.tracked='true';
  feedViewObserver.observe(node);
 });
}
function stopDwell(){
 for(var timer of feedDwell.values())clearTimeout(timer);
 feedDwell.clear();
}
function startViewTracking(){
 if(!('IntersectionObserver' in window))return;
 feedViewObserver=new IntersectionObserver(entries=>{
  for(var e of entries){
   var el=e.target,root=el.dataset.root;
   if(!root)continue;
   if(e.isIntersecting&&e.intersectionRatio>=.5){
    if(!feedDwell.has(el)&&!feedData().seen[root]){
     var t=setTimeout(()=>{feedDwell.delete(el);
      if(app.classList.contains('wrf-active')&&el.isConnected&&el.getBoundingClientRect().height>0)markSeen(root);
     },800);
     feedDwell.set(el,t);
    }
   }else if(feedDwell.has(el)){clearTimeout(feedDwell.get(el));feedDwell.delete(el)}
  }
 },{threshold:[0,.5,.75]});
 watchNewPosts();
}
function reviewVersion(p){
 var base=origin(p),d=feedData(),h=d.history[base]||{},number=(h.attempts||1);
 var clone=Object.assign({},p,{
  id:base+'~review'+number,baseId:base,review:true,
  detail:p.detail
 });
 // A delayed test must demand recall rather than recognizing an old option.
 if(p.kind==='vocab'||p.kind==='order'){
  clone.kind='write';clone.prompt=p.kind==='vocab'?p.correct:p.prompt;
  clone.correct=p.german||p.correct;clone.german=clone.correct;
 }
 return clone;
}
function dueReview(){
 var d=feedData(),now=Date.now();
 var ids=Object.keys(d.reviews).filter(id=>id.startsWith('wrf:'+feedChapter+':')&&!id.includes('~'));
 ids.sort((a,b)=>(d.reviews[a].dueAt||0)-(d.reviews[b].dueAt||0));
 for(var id of ids){
  var r=d.reviews[id],p=feedPool.find(q=>q.id===id);
  if(!p||feedReviewShown.has(id)||!r||r.dueAt>now||r.duePost>feedRendered)continue;
  feedReviewShown.add(id);
  var c=reviewVersion(p);feedPostById.set(c.id,c);
  return c;
 }
 return null;
}

function hash(s){var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function ordered(items,seed){var a=items.slice(),n=hash(String(seed))||1;for(var i=a.length-1;i>0;i--){n^=n<<13;n^=n>>>17;n^=n<<5;var j=(n>>>0)%(i+1),t=a[i];a[i]=a[j];a[j]=t;}return a}
function pairsFor(ch){
 var seen=new Set(),out=[];
 function add(p){if(!Array.isArray(p))return;var de=String(p[0]||'').trim(),ar=String(p[1]||'').trim();
  if(de.length<7||de.length>145||ar.length<3||ar.length>160||!/[a-zA-ZÄÖÜäöüß]/.test(de)||seen.has(de))return;
  seen.add(de);out.push([de,ar]);
 }
 DAYS.filter(d=>Number(d.c)===ch).forEach(d=>(d.cards||[]).forEach(add));
 (chapterCards(ch)||[]).forEach(add);
 return out;
}
function makePool(ch){
 var pairs=pairsFor(ch),c=COURSE[ch-1],q=[[],[],[],[],[],[],[],[]],nouns=[],seenN=new Set();
 (c[2]||[]).forEach((e,i)=>{
  if(!Array.isArray(e)||!e[0]||!e[1])return;
  var answer=String(e[1]),opts=[answer,...String(e[2]||'').split('|').filter(Boolean)];
  opts=[...new Set(opts)];if(opts.length<2)return;
  var prompt=String(e[0]),right=prompt.replace('___',answer);
  q[0].push({id:'wrf:'+ch+':g'+i,ch,kind:'grammar',prompt,correct:answer,options:ordered(opts,'g'+ch+i),detail:String(e[3]||c[1]||''),german:right});
  var wrong=prompt.replace('___',opts.find(v=>v!==answer));
  if(prompt.includes('___')&&wrong!==right&&wrong.length<150){
   q[7].push({id:'wrf:'+ch+':e'+i,ch,kind:'error',prompt:'فين كاين الخطأ؟',correct:wrong,fixed:right,options:ordered([right,wrong],'err'+ch+i),detail:'التصحيح: '+right+' · '+String(e[3]||c[1]||''),german:right,example:wrong});
  }
 });
 pairs.forEach(([de,ar],i)=>{
  var othersAr=[...new Set(pairs.filter(x=>x[1]!==ar).map(x=>x[1]))];
  var othersDe=[...new Set(pairs.filter(x=>x[0]!==de).map(x=>x[0]))];
  if(othersAr.length>=2)q[1].push({id:'wrf:'+ch+':v'+i,ch,kind:'vocab',prompt:de,correct:ar,options:ordered([ar,...ordered(othersAr,'d'+ch+i).slice(0,3)],'a'+ch+i),detail:de+' = '+ar,german:de});
  if(othersDe.length>=2)q[2].push({id:'wrf:'+ch+':r'+i,ch,kind:'reverse',prompt:ar,correct:de,options:ordered([de,...ordered(othersDe,'e'+ch+i).slice(0,3)],'b'+ch+i),detail:de+' = '+ar,german:de});
  if(de.length<=110&&de.split(/\s+/).length>=2&&de.split(/\s+/).length<=14){
   q[5].push({id:'wrf:'+ch+':w'+i,ch,kind:'write',prompt:ar,correct:de,detail:de+' = '+ar,german:de});
   if(othersDe.length>=2)q[6].push({id:'wrf:'+ch+':l'+i,ch,kind:'listen',prompt:'🎧 سمع الجملة وركّز، ومن بعد جاوب',correct:de,options:ordered([de,...ordered(othersDe,'listen'+ch+i).slice(0,3)],'l'+ch+i),detail:de+' = '+ar,german:de});
  }
 });
 DAYS.filter(d=>Number(d.c)===ch).forEach(d=>(d.n||[]).forEach(([de,ar])=>{
  if(typeof de!=='string'||!/^(der|die|das) /i.test(de))return;
  var m=de.match(/^(der|die|das) (.+)$/i);if(!m||seenN.has(de))return;
  seenN.add(de);nouns.push({id:'wrf:'+ch+':a'+nouns.length,ch,kind:'article',prompt:m[2],correct:m[1].toLowerCase(),options:ordered(['der','die','das'],'art'+de),detail:de+' = '+String(ar||''),german:de,subtitle:String(ar||'')});
 }));
 q[3]=nouns;
 var ordSeen=new Set();
 DAYS.filter(d=>Number(d.c)===ch).forEach(d=>(d.cards||[]).forEach(([de,ar])=>{
  if(typeof de!=='string'||ordSeen.has(de)||de.includes('–')||de.includes('—'))return;
  var tokens=de.trim().split(/\s+/);
  if(tokens.length<3||tokens.length>9||de.length>108)return;
  ordSeen.add(de);
  q[4].push({id:'wrf:'+ch+':o'+q[4].length,ch,kind:'order',prompt:String(ar||'رتب الكلمات'),correct:de,german:de,tokens,detail:de+' = '+String(ar||'')});
 }));
 var merged=[],more=true;
 while(more){more=false;for(var b of q){if(b.length){merged.push(b.shift());more=true}}}
 return merged;
}
function totalAnswered(ch){
 var s=chapterStats(ch);return {a:s.attempted,b:Object.keys(feedData().answers).filter(id=>id.startsWith('wrf:'+ch+':')&&!id.includes('~')&&feedData().answers[id]?.ok).length};
}
function storyStrip(selected){
 return '<div class="wrf-storystrip" aria-label="اختار الفصل">'+COURSE.map((c,i)=>{
  var n=i+1;return '<button type="button" class="wrf-story" data-action="chapter" data-ch="'+n+'" aria-current="'+(selected===n?'true':'false')+'"><span class="wrf-storyring"><span>'+n+'</span></span><small>Kapitel '+n+'</small></button>';
 }).join('')+'</div>';
}
function homeEntry(){
 return '<section class="wrf-entry"><div><span class="wrf-kicker">NEU · WORTI FEED</span><h2>📱 تمارين بحال الإنستغرام</h2><p>اختار الفصل، سكرولي بين بوستات تعليمية، جاوب وتعلم من التصحيح فالحين. كل فصل عندو Feed ديالو بوحدو.</p></div><button type="button" id="wrfHomeOpen">دخل للـFeed ✦</button></section>';
}
window.wrFeedHomeEntry=homeEntry;
window.wrFeedBindHome=function(){
 var b=document.getElementById('wrfHomeOpen');if(b)b.addEventListener('click',()=>open(0));
};
function teardown(){
 if(feedObserver){feedObserver.disconnect();feedObserver=null}
 if(feedViewObserver){feedViewObserver.disconnect();feedViewObserver=null}
 stopDwell();feedOrder.clear();feedPostById.clear();feedReviewShown.clear();feedHints.clear();feedRepeatCounts.clear();
}
function header(title){
 return '<div class="wrf-top"><button type="button" class="wrf-back" data-action="home">↩ الرئيسية</button><div><span class="wrf-top-label">SPEKTRUM LAB · SOCIAL LEARNING</span><strong>'+title+'</strong></div><span aria-hidden="true" style="font-size:21px">✦</span></div>';
}
function open(ch){
 teardown();clearPracticeFeedback();app.classList.remove('conv-active');app.classList.add('wrf-active');session=null;
 feedChapter=Number(ch)||0;feedView='all';feedCursor=0;feedRendered=0;feedPool=[];feedEligible=[];
 if(feedChapter<1||feedChapter>12){feedChapter=0;renderPicker()}
 else{feedData().lastChapter=feedChapter;save();renderChapter()}
 window.scrollTo(0,0);
}
window.wrFeedHub=open;
function renderPicker(){
 app.innerHTML='<div class="wrf-shell">'+header('Worti Feed')+
 '<div class="wrf-chapterhead"><span class="wrf-kicker">EXPLORE · 12 KAPITEL</span><h1>تعلم الألمانية وانت كتسكرولي ✨</h1><p>12 Feeds منفصلين. اختار Kapitel باش تشوف غير التمارين ديالو.</p></div>'+
 storyStrip(0)+'<div class="wrf-note">✦ الشخصيات تعليمية افتراضية. التمارين من محتوى كل فصل، والغلط كيرجع للمراجعة وسط الـScroll.</div>'+
 '<div class="wrf-selhead"><h2>اختار الفصل ديالك</h2><p>استماع، كتابة، تصحيح الأخطاء، ومستويات كتزاد حسب التقدم.</p></div>'+
 '<div class="wrf-chapters">'+COURSE.map((c,i)=>{var n=i+1,t=chapterStats(n);return '<button type="button" class="wrf-chaptercard" data-action="chapter" data-ch="'+n+'"><b>Kapitel '+n+'</b><strong>'+safe(c[0])+'</strong><small>👁 '+t.viewed+' شفتي · ✍️ '+t.attempted+' جاوبتي · 🧠 '+t.remembered+' تذكرتي</small></button>'}).join('')+'</div></div>';
 app.querySelector('.wrf-shell').addEventListener('click',handleClick);
}
function filtered(){
 var d=feedData();
 if(feedView==='saved')return feedPool.filter(p=>!!d.saved[p.id]);
 if(feedView==='new')return feedPool.filter(p=>!d.completed[p.id]);
 return feedPool;
}
function renderChapter(){
 stopDwell();if(feedObserver){feedObserver.disconnect();feedObserver=null}
 if(feedViewObserver){feedViewObserver.disconnect();feedViewObserver=null}
 feedReviewShown.clear();feedPostById.clear();feedOrder.clear();feedHints.clear();
 feedPool=makePool(feedChapter);for(var p of feedPool)feedPostById.set(p.id,p);
 feedEligible=filtered();feedCursor=0;feedRendered=0;
 var data=feedData(),now=Date.now();
 for(var id of Object.keys(data.reviews))if(id.startsWith('wrf:'+feedChapter+':')){
  var rv=data.reviews[id];if(rv&&rv.dueAt<=now&&rv.duePost>4)rv.duePost=4;
 }
 var c=COURSE[feedChapter-1],t=chapterStats(feedChapter);
 app.innerHTML='<div class="wrf-shell">'+header('Worti Feed · '+feedChapter)+
 '<div class="wrf-chapterhead"><span class="wrf-kicker">KAPITEL '+feedChapter+' · DEIN SMART FEED</span><h1>'+safe(c[0])+'</h1><p>كل بوست من هاد الفصل فقط. الغلط كيرجع وسط Scroll، والتذكر من بعد نهار كيتحسب بوحدو.</p></div>'+
 storyStrip(feedChapter)+statsHTML(feedChapter)+
 '<div class="wrf-controls"><div class="wrf-pills"><button type="button" data-action="filter" data-filter="all" aria-pressed="'+(feedView==='all')+'">📱 الكل + المراجعة</button><button type="button" data-action="filter" data-filter="new" aria-pressed="'+(feedView==='new')+'">✨ مازال</button><button type="button" data-action="filter" data-filter="saved" aria-pressed="'+(feedView==='saved')+'">🔖 المحفوظات</button></div><span class="wrf-count">✓ '+t.attempted+' مجاوَب</span></div>'+
 '<div class="wrf-posts" id="wrfPosts" role="feed" aria-label="تمارين الفصل '+feedChapter+'"></div>'+
 '<div class="wrf-bottom"><button type="button" class="wrf-more" id="wrfMore" data-action="more">↓ بوستات أخرى</button><span id="wrfEndNote">سكرولي باش يبان ليك المزيد</span></div></div>';
 var shell=app.querySelector('.wrf-shell');shell.addEventListener('click',handleClick);shell.addEventListener('submit',handleSubmit);
 if(!feedEligible.length){
  document.getElementById('wrfPosts').innerHTML='<div class="wrf-empty">ما كاين حتى بوست هنا دابا. جرّب تبدّل الفلتر.</div>';
  document.getElementById('wrfMore').hidden=true;document.getElementById('wrfEndNote').textContent='';return;
 }
 appendMore();
 if('IntersectionObserver' in window){
  feedObserver=new IntersectionObserver(entries=>{if(!app.classList.contains('wrf-active')||!feedChapter)return;if(entries.some(x=>x.isIntersecting))appendMore()},{rootMargin:'350px 0px'});
  feedObserver.observe(document.getElementById('wrfMore'));startViewTracking();
 }
}
function appendMore(){
 if(!app.classList.contains('wrf-active')||!feedChapter||!feedEligible.length)return;
 var target=document.getElementById('wrfPosts');if(!target)return;
 var html='',remaining=feedView==='all'?BATCH:Math.min(BATCH,feedEligible.length-feedCursor);
 if(remaining<=0){document.getElementById('wrfMore').hidden=true;document.getElementById('wrfEndNote').textContent='وصلتي لنهاية اللائحة ✓';return}
 for(var i=0;i<remaining;i++){
  var p=feedView==='all'?dueReview():null;
  if(!p)p=feedEligible[feedCursor++%feedEligible.length];
  html+=renderPost(p,feedRendered++);
 }
 target.insertAdjacentHTML('beforeend',html);watchNewPosts();
 if(feedView!=='all'&&feedCursor>=feedEligible.length){document.getElementById('wrfMore').hidden=true;document.getElementById('wrfEndNote').textContent='وصلتي لنهاية اللائحة ✓'}
}
function orderMarkup(p,answered){
 if(answered)return '<p class="wrf-done-label">الجواب تسجّل ✓</p>';
 var selections=feedOrder.get(p.id)||[],items=ordered(p.tokens.map((_,i)=>i),p.id);
 return '<p class="wrf-done-label">ضغط على الكلمات بالترتيب الصحيح</p><div class="wrf-orderline" dir="ltr">'+
 (selections.length?selections.map(i=>safe(p.tokens[i])).join(' '):'<span style="color:#718876">Wähle die Wörter …</span>')+'</div>'+
 '<div class="wrf-tokenbanks">'+items.map(i=>'<button type="button" class="wrf-token" data-action="token" data-ix="'+i+'" '+(selections.includes(i)?'disabled':'')+'>'+safe(p.tokens[i])+'</button>').join('')+'</div>'+
 '<div class="wrf-ordertools"><button type="button" data-action="undo">↶ رجع كلمة</button><button type="button" data-action="reset">عاود من الأول</button></div>';
}

function postTier(p){
 // Every post progresses independently. Three standard levels,
 // followed by a final, unaided written-memory challenge.
 if(p.review)return 4;
 return Math.min(4,medalRank(p)+1);
}
function freeRecall(p,tier){
 return tier>=4||p.kind==='write'||(p.kind==='listen'&&tier>=3);
}
function expected(p,tier){
 if(p.kind==='error'&&freeRecall(p,tier))return p.fixed;
 if(p.kind==='vocab'&&tier>=4)return p.german||p.correct;
 return p.correct;
}
function visibleOptions(p,tier){
 var opts=p.options||[],limit=tier===1?4:tier===2?3:2;
 if(p.kind==='error')limit=2;
 return ordered([p.correct,...ordered(opts.filter(v=>v!==p.correct),p.id+':wrong').slice(0,limit-1)],p.id+':level'+tier);
}
function isAnswerCorrect(p,v,tier){
 return cleanAnswer(v)===cleanAnswer(expected(p,tier));
}
function hintFor(p,tier){
 var a=expected(p,tier),first=String(a).split(/\s+/)[0];
 if(p.kind==='write'||p.kind==='reverse')return tier===1?'بداية الجملة: '+first:'الحرف الأول: '+first.charAt(0);
 if(p.kind==='grammar')return 'الحرف الأول: '+String(a).charAt(0);
 if(p.kind==='article')return 'فكر فـ der / die / das';
 return 'سمع الجملة مزيان وركز على الحروف الكبيرة.';
}

function renderPost(p,instance){
 var a=AUTHORS[p.kind]||AUTHORS.vocab,d=feedData(),base=origin(p),record=d.answers[p.id],completed=!!(d.completed[base]||d.answers[base]),liked=!!d.likes[base],saved=!!d.saved[base];
 var rank=medalRank(base),tier=record?.level||postTier(p),typed=freeRecall(p,tier),isOrder=p.kind==='order'&&tier<4,expectedText=expected(p,tier);
 var dir=['grammar','vocab','article'].includes(p.kind)&&!(p.kind==='vocab'&&tier>=4)?'de':'ar';
 if(p.kind==='error'&&tier>=4)dir='de';
 var prompt=p.kind==='error'&&typed?'صحّح هاد الجملة: '+p.example:p.kind==='vocab'&&tier>=4?p.correct:p.prompt;
 var description={grammar:'اختار أو كتب الكلمة الناقصة',vocab:tier>=4?'كتب الجملة الألمانية من الذاكرة':'شنو معنى هاد الجملة؟',reverse:'ترجم هاد العبارة للألمانية',article:'اختار الأداة الصحيحة',order:tier>=4?'كتب الجملة الألمانية بلا كلمات جاهزة':'رتب الكلمات بالترتيب الصحيح',listen:'🔊 سمع الجملة ثم جاوب',write:'كتب الجملة بالألمانية من الذاكرة',error:typed?'اكتب التصحيح الكامل':'شكون فيهم الجملة اللي فيها خطأ؟'}[p.kind];
 var nextRank=medalRank(base),successBadge=record?.ok?'<div class="wrf-level-result">✦ الرتبة ديالك دابا: '+RANKS[nextRank].emoji+' '+RANKS[nextRank].title+(record.bonusXp?' · +'+record.bonusXp+' XP':'')+'</div>':'';
 var result=record?'<div class="wrf-answerbox'+(record.ok?'':' wrf-bad')+'" role="status" aria-live="polite"><b>'+(record.ok?(p.kind==='error'&&!typed?'✓ عرفتي الجملة اللي فيها الخطأ!':'✓ برافو، جواب صحيح!'):'↻ راجع الجواب وعاود جرّب')+'</b>'+
 '<p dir="auto">'+safe(p.kind==='error'&&!typed?'✅ '+p.fixed:expectedText)+'</p><small dir="auto">'+safe(p.detail||'')+'</small>'+successBadge+'</div>'+
 '<button type="button" class="wrf-more" style="margin-top:10px!important" data-action="retry">'+(nextRank===4?'↻ امتحن ذاكرتك من جديد':'↻ التحدّي الموالي · '+(nextRank<3?'Level '+(nextRank+1):'💎 الماسي'))+'</button>':'';
 var content='';
 if(isOrder)content=orderMarkup(p,!!record);
 else if(typed){
  content='<form class="wrf-write-form" autocomplete="off"><label for="wrf-input-'+instance+'">كتب جوابك هنا بالألمانية</label>'+
  '<input id="wrf-input-'+instance+'" name="wrAnswer" lang="de" dir="ltr" type="text" autocorrect="off" autocapitalize="off" spellcheck="false" maxlength="180" placeholder="Schreib deine Antwort …" required '+(record?'disabled':'')+' />'+
  (!record?'<div class="wrf-write-tools">'+(tier<3?'<button type="button" data-action="hint">💡 تلميحة</button>':'<span>🧠 من الذاكرة · بلا تلميحة</span>')+
  '<button type="submit" class="wrf-submit">تحقّق من الجواب ✓</button></div>':'')+
  '<p class="wrf-hint-text" hidden></p></form>';
 }else{
  var choices=visibleOptions(p,tier);
  content='<div class="wrf-choices" dir="'+(p.kind==='vocab'?'rtl':'ltr')+'">'+choices.map((option,i)=>{
   var selected=record&&record.choice===option,correct=record&&option===p.correct;
   return '<button type="button" class="wrf-choice'+(correct?' wrf-correct':'')+(selected&&!record.ok?' wrf-wrong':'')+'" data-action="vote" data-ix="'+i+'" '+(record?'disabled':'')+'>'+safe(option)+'</button>';
  }).join('')+'</div>';
 }
 var badge=medalBadge(rank,completed);
 var header='<div class="wrf-post-top"><div class="wrf-avatar" aria-hidden="true">'+a[1]+'</div><div class="wrf-author"><b>'+a[0]+' <span style="color:#d3f57f">✦</span></b><small dir="ltr">'+a[2]+'</small></div><span class="wrf-tag">'+(p.review?'🧠 REVIEW':'Kapitel '+feedChapter)+'</span></div>';
 return '<article class="wrf-post'+(completed?' wrf-answered':'')+' wrf-rank-'+rank+(p.review?' wrf-review-post':'')+'" data-rank="'+rank+'" data-post="'+safe(p.id)+'" data-root="'+safe(base)+'" data-instance="'+instance+'" aria-label="تمرين Kapitel '+feedChapter+' · '+RANKS[rank].title+'">'+
 header+
 '<div class="wrf-post-body"><div class="wrf-post-headline"><span class="wrf-category">'+a[3]+'</span>'+badge+'</div>'+
 '<p class="wrf-question" lang="'+dir+'">'+safe(prompt)+'</p><p class="wrf-sub">'+safe(description)+(p.kind==='article'?' · '+safe(p.subtitle||''):'')+'</p>'+
 '<div class="wrf-challenge-level">'+(tier===4?'💎 MEMORY MASTER · بلا اقتراحات':'LEVEL '+tier+' / 3')+(p.review?' · مراجعة '+(d.history[base]?.attempts||1):'')+'</div>'+
 medalRail(rank)+'</div>'+
 '<div class="wrf-quiz">'+((p.kind==='listen'&&!record)?'<button type="button" class="wrf-listen-btn" data-action="speak">🔊 سمع الجملة بالألمانية</button>':'')+content+result+'</div>'+
 '<div class="wrf-actions"><button type="button" data-action="like" aria-pressed="'+liked+'" aria-label="'+(liked?'حيد الإعجاب':'أعجبني')+'">'+(liked?'♥':'♡')+'</button>'+
 '<button type="button" data-action="speak" aria-label="سمع النطق بالألمانية">♫</button>'+
 '<button type="button" class="wrf-save" data-action="save" aria-pressed="'+saved+'" aria-label="'+(saved?'حيد من المحفوظات':'حفظ البوست')+'">'+(saved?'▣':'▢')+'</button></div>'+
 '<div class="wrf-caption"><b>'+a[0]+'</b> '+a[4]+(p.review?' <span class="wrf-review-caption">· اختبار استرجاع المعلومة</span>':'')+(record?' <span style="color:#d5f57f">· تم التصحيح ✓</span>':'')+'</div></article>';
}
function repaint(id){
 document.querySelectorAll('.wrf-post').forEach(el=>{
  if(el.dataset.post!==id)return;
  var p=feedPostById.get(id);if(!p)return;
  if(feedViewObserver)feedViewObserver.unobserve(el);
  if(feedDwell.has(el)){clearTimeout(feedDwell.get(el));feedDwell.delete(el)}
  el.outerHTML=renderPost(p,Number(el.dataset.instance));
 });
 watchNewPosts();updateStats();
}
function answered(p,choice,ok){
 var d=feedData(),base=origin(p),now=Date.now(),old=d.history[base]||null;
 var prevAt=old?.lastAt||0,elapsed=prevAt?now-prevAt:0,h=old||{attempts:0,errors:0,firstAt:now,delayedStreak:0};
 var tier=postTier(p),unassisted=!feedHints.has(p.id),genuineRecall=freeRecall(p,tier),previous=medalRank(base);
 h.attempts=(h.attempts||0)+1;h.lastAt=now;
 if(ok){
  h.lastCorrectAt=now;
  if(elapsed>=DAY_MS&&p.review&&genuineRecall&&unassisted){
   h.retainedAt=now;h.delayedStreak=Math.min(6,(h.delayedStreak||0)+1);
  }
 }else{h.errors=(h.errors||0)+1;h.delayedStreak=0;h.retainedAt=0}
 d.history[base]=h;
 var rank=previous;
 if(ok){
  if(previous===0&&tier>=1)rank=1;
  else if(previous===1&&tier>=2)rank=2;
  else if(previous===2&&tier>=3)rank=3;
  else if(previous===3&&tier>=4&&genuineRecall&&unassisted)rank=4;
 }
 d.mastery[base]={rank,earnedAt:ok&&rank>previous?now:d.mastery[base]?.earnedAt||0,diamondAt:rank===4?(d.mastery[base]?.diamondAt||now):0};
 // Each distinct rank is worth XP once. Old, already-paid progress stays paid.
 var paid=Math.max(0,Math.min(4,Number(d.rankRewards[base]||0)));
 if(d.awarded[base]&&paid===0)paid=1;
 var gained=0;
 if(ok&&rank>paid){
  for(var level=paid+1;level<=rank;level++)gained+=RANK_XP[level];
  d.rankRewards[base]=rank;st.xp+=gained;
 }
 var record={choice:String(choice),ok:!!ok,when:new Date(now).toISOString(),level:tier,recall:genuineRecall,assisted:!unassisted,rank,bonusXp:gained};
 d.answers[p.id]=record;d.answers[base]=record;d.completed[base]=true;
 if(!d.seen[base])d.seen[base]=now;
 if(ok&&rank>0)d.awarded[base]=true;
 if(!ok){
  var repeated=(feedRepeatCounts.get(base)||0)+(p.review?1:0);
  feedRepeatCounts.set(base,repeated);
  d.reviews[base]={dueAt:repeated>=2?now+600000:now,duePost:repeated>=2?0:feedRendered+6};
  feedReviewShown.delete(base);
 }else{
  var delay=DAY_MS*Math.min(14,h.delayedStreak===0?1:Math.pow(2,h.delayedStreak));
  d.reviews[base]={dueAt:now+delay,duePost:0};
 }
 feedHints.delete(p.id);feedOrder.delete(p.id);save();repaint(p.id);
}
function handleSubmit(ev){
 var form=ev.target.closest('.wrf-write-form');if(!form)return;
 ev.preventDefault();
 var card=form.closest('[data-post]');if(!card)return;
 var p=feedPostById.get(card.dataset.post);if(!p||feedData().answers[p.id])return;
 var answer=form.elements.namedItem('wrAnswer')?.value||'';
 if(!cleanAnswer(answer))return;
 answered(p,answer,isAnswerCorrect(p,answer,postTier(p)));
}
function handleClick(ev){
 var btn=ev.target.closest('[data-action]');if(!btn||!app.contains(btn))return;
 var action=btn.dataset.action;
 if(action==='home'){teardown();app.classList.remove('wrf-active');home();window.scrollTo(0,0);return}
 if(action==='chapter'){open(Number(btn.dataset.ch));return}
 if(action==='filter'){
  var value=btn.dataset.filter;if(!['all','new','saved'].includes(value))return;
  feedView=value;teardown();renderChapter();return
 }
 if(action==='more'){appendMore();return}
 var card=btn.closest('[data-post]');if(!card)return;
 var p=feedPostById.get(card.dataset.post);if(!p)return;
 var d=feedData(),base=origin(p);
 if(action==='like'){d.likes[base]=!d.likes[base];save();repaint(p.id);return}
 if(action==='save'){d.saved[base]=!d.saved[base];save();repaint(p.id);return}
 if(action==='speak'){speak(p.german||p.correct);return}
 if(action==='hint'){
  if(postTier(p)>=3)return;
  feedHints.add(p.id);
  var el=card.querySelector('.wrf-hint-text');if(el){el.hidden=false;el.textContent=hintFor(p,postTier(p))}
  return;
 }
 if(action==='retry'){delete d.answers[p.id];feedOrder.delete(p.id);feedHints.delete(p.id);save();repaint(p.id);return}
 if(d.answers[p.id])return;
 if(action==='vote'){
  var opts=visibleOptions(p,postTier(p)),i=Number(btn.dataset.ix);
  if(!Number.isInteger(i)||i<0||i>=opts.length)return;
  var v=opts[i];answered(p,v,isAnswerCorrect(p,v,postTier(p)));return;
 }
 if(p.kind!=='order')return;
 var sel=feedOrder.get(p.id)||[];
 if(action==='reset')sel=[];
 else if(action==='undo')sel=sel.slice(0,-1);
 else if(action==='token'){
  var index=Number(btn.dataset.ix);
  if(!Number.isInteger(index)||index<0||index>=p.tokens.length||sel.includes(index))return;
  sel=sel.concat([index]);
  if(sel.length===p.tokens.length){
   var sentence=sel.map(i=>p.tokens[i]).join(' ');
   answered(p,sentence,isAnswerCorrect(p,sentence,postTier(p)));return
  }
 }else return;
 feedOrder.set(p.id,sel);repaint(p.id);
}

})();
