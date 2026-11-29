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
 for(var k of ['answers','likes','saved','awarded','completed','seen','history','reviews'])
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
 '<p class="wrf-stage-tip">LEVEL '+s.stage+' / 3 · '+(s.stage===1?'بدا بالاختيارات والتلميحات الاختيارية':s.stage===2?'دابا اختيارات أقل وكتابة أكثر':'تحدّي الاسترجاع: كتب من راسك بلا تلميحات')+'</p>';
}
function updateStats(){
 var node=document.getElementById('wrfStats');if(!node)return;
 var s=chapterStats(feedChapter);
 for(var k of ['viewed','attempted','remembered','due']){
  var el=node.querySelector('[data-metric="'+k+'"]');if(el)el.textContent=s[k];
 }
 var ct=document.querySelector('.wrf-count');if(ct)ct.textContent='✓ '+s.attempted+' مجاوَب';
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
function renderPost(p,instance){
 var a=AUTHORS[p.kind],d=feedData(),answered=d.answers[p.id],completed=!!(answered||d.completed[p.id]),liked=!!d.likes[p.id],saved=!!d.saved[p.id];
 var order=p.kind==='order',german=p.kind==='grammar'||p.kind==='vocab',dir=german?'de':p.kind==='reverse'||order?'ar':'de';
 var subtitle=p.subtitle?' · '+safe(p.subtitle):'';
 var h='<article class="wrf-post'+(completed?' wrf-answered':'')+'" data-post="'+safe(p.id)+'" data-instance="'+instance+'" data-completed="'+completed+'" aria-label="تمرين Kapitel '+feedChapter+(completed?' · مجاوب عليه':'')+'">'+
 '<div class="wrf-post-top"><div class="wrf-avatar" aria-hidden="true">'+a[1]+'</div><div class="wrf-author"><b>'+a[0]+' <span style="color:#d3f57f">✦</span></b><small dir="ltr">'+a[2]+'</small></div><span class="wrf-tag">Kapitel '+feedChapter+'</span></div>'+
 '<div class="wrf-post-body"><div class="wrf-post-headline"><span class="wrf-category">'+a[3]+'</span>'+(completed?'<span class="wrf-activity wrf-complete-label">✦ مجاوب عليه</span>':'<span class="wrf-activity">✳ تدريب تفاعلي</span>')+'</div>'+
 '<p class="wrf-question" lang="'+dir+'">'+safe(p.prompt)+'</p>'+
 '<p class="wrf-sub">'+(order?'صايب هاد الجملة بالألمانية':p.kind==='grammar'?'اختار الكلمة الناقصة':p.kind==='article'?'اختار الأداة الصحيحة'+subtitle:p.kind==='reverse'?'اختار العبارة بالألمانية':'شنو معنى هاد الجملة؟')+'</p></div>'+
 '<div class="wrf-quiz">'+(order?orderMarkup(p,!!answered):
 '<div class="wrf-choices" dir="'+(p.kind==='vocab'?'rtl':'ltr')+'">'+p.options.map((option,i)=>{
  var selected=answered&&answered.choice===option,correct=answered&&option===p.correct;
  return '<button type="button" class="wrf-choice'+(correct?' wrf-correct':'')+(selected&&!answered.ok?' wrf-wrong':'')+'" data-action="vote" data-ix="'+i+'" '+(answered?'disabled':'')+'>'+safe(option)+'</button>';
 }).join('')+'</div>')+
 (answered?'<div class="wrf-answerbox'+(answered.ok?'':' wrf-bad')+'" role="status" aria-live="polite"><b>'+(answered.ok?'✓ برافو! جواب صحيح':'↻ زوين أنك جربتي! ها التصحيح')+'</b><p dir="auto">'+safe(p.correct)+'</p><small dir="auto">'+safe(p.detail||'')+'</small></div>'+
 '<button type="button" class="wrf-more" style="margin-top:10px!important" data-action="retry">↻ عاود هاد التمرين</button>':'')+
 '</div><div class="wrf-actions"><button type="button" data-action="like" aria-pressed="'+liked+'" aria-label="'+(liked?'حيد الإعجاب':'أعجبني')+'">'+(liked?'♥':'♡')+'</button>'+
 '<button type="button" data-action="speak" aria-label="سمع النطق بالألمانية">♫</button>'+
 '<button type="button" class="wrf-save" data-action="save" aria-pressed="'+saved+'" aria-label="'+(saved?'حيد من المحفوظات':'حفظ البوست')+'">'+(saved?'▣':'▢')+'</button></div>'+
 '<div class="wrf-caption"><b>'+a[0]+'</b> '+a[4]+(answered?' <span style="color:#d5f57f">· تم التصحيح ✓</span>':'')+'</div></article>';
 return h;
}
function repaint(id){
 document.querySelectorAll('.wrf-post').forEach(el=>{if(el.dataset.post!==id)return;
  var p=feedPool.find(x=>x.id===id);if(p)el.outerHTML=renderPost(p,Number(el.dataset.instance));
 });
 var count=document.querySelector('.wrf-count'),t=totalAnswered(feedChapter);
 if(count)count.textContent='✓ '+t.b+' صحيح · '+t.a+' مجاوَب';
}
function answered(p,choice,ok){
 var d=feedData();
 d.answers[p.id]={choice:String(choice),ok:!!ok,when:new Date().toISOString()};
 d.completed[p.id]=true; // Keep the gold identity even after a retry (which clears the answer).
 if(ok&&!d.awarded[p.id]){d.awarded[p.id]=true;st.xp+=5}
 feedOrder.delete(p.id);save();repaint(p.id);
}
function handleClick(ev){
 var btn=ev.target.closest('[data-action]');if(!btn||!app.contains(btn))return;
 var action=btn.dataset.action;
 if(action==='home'){teardown();app.classList.remove('wrf-active');home();window.scrollTo(0,0);return}
 if(action==='chapter'){open(Number(btn.dataset.ch));return}
 if(action==='filter'){
  var value=btn.dataset.filter;if(!['all','new','saved'].includes(value))return;
  feedView=value;teardown();renderChapter();return;
 }
 if(action==='more'){appendMore();return}
 var card=btn.closest('[data-post]');if(!card)return;
 var p=feedPool.find(x=>x.id===card.dataset.post);if(!p)return;
 var d=feedData();
 if(action==='like'){d.likes[p.id]=!d.likes[p.id];save();repaint(p.id);return}
 if(action==='save'){d.saved[p.id]=!d.saved[p.id];save();repaint(p.id);return}
 if(action==='speak'){speak(p.german||p.correct);return}
 if(action==='retry'){delete d.answers[p.id];feedOrder.delete(p.id);save();repaint(p.id);return}
 if(d.answers[p.id])return;
 if(action==='vote'){
  var i=Number(btn.dataset.ix);
  if(!Number.isInteger(i)||i<0||i>=p.options.length)return;
  var v=p.options[i];answered(p,v,v===p.correct);return;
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
   answered(p,sentence,sentence===p.correct);return;
  }
 }else return;
 feedOrder.set(p.id,sel);repaint(p.id);
}
})();
