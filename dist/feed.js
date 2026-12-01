/* Wortreise Feed — generated only from the existing chapter datasets.
 * No real users, remote social network, AI, or new Supabase tables.
 * Saved in the existing Wortreise progress snapshot through save().
 */
(function(){
'use strict';
var feedChapter=0, feedView='all', feedCursor=0, feedPool=[], feedEligible=[], feedObserver=null, feedViewObserver=null, feedOrder=new Map(), feedPostById=new Map(), feedReviewShown=new Set(), feedDwell=new Map(), feedRendered=0, feedLastReview=-99;
var BATCH=6, feedMixSeed=0, feedVisitNonce=0, feedAppearanceSeq=0, feedLastReturn=-99;
var COOLDOWN_MS=30*60*1000;
var feedCurrentResults=new Map(), feedShownBase=new Set(), feedReturnShown=new Set(), feedPendingHides=new Map(), feedPollTimer=null, feedScrollWatching=false, feedLastManualMotion=0;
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
 // Keep legacy mastery and rankRewards in storage unchanged: old progress
 // must not be deleted, but no rankings or XP tiers are displayed or used.
 for(var key of ['answers','likes','saved','awarded','completed','seen','history','reviews'])
  if(!d[key]||typeof d[key]!=='object')d[key]={};
 for(var id of Object.keys(d.answers)){
  if(id.includes('~'))continue;
  var record=d.answers[id];if(!record)continue;
  if(!d.completed[id])d.completed[id]=true;
  if(!d.history[id]){
   var when=Date.parse(record.when)||Date.now();
   d.history[id]={attempts:1,errors:record.ok?0:1,firstAt:when,lastAt:when,lastCorrectAt:record.ok?when:0,delayedStreak:0,retainedAt:0};
  }
 }
 return d;
}
var DAY_MS=86400000;
function origin(p){return p.baseId||p.id}
function cleanAnswer(value){
 return String(value==null?'':value).normalize('NFC')
 .replace(/[.!?;:،؛„“"'«»…]/g,'').replace(/\s+/g,' ').trim();
}
function belongsToChapter(id,ch){
 // Mixed Kapitel 13 is a view onto the original ids, never a copy of posts.
 var m=/^wrf:(\d+):/.exec(String(id||''));
 var source=m?Number(m[1]):0;
 return (ch===13||ch===14)?source>=1&&source<=12:source===ch;
}
function chapterStats(ch){
 var d=feedData(),viewed=0,attempted=0,remembered=0,due=0,now=Date.now();
 for(var id of Object.keys(d.seen))if(belongsToChapter(id,ch)&&!id.includes('~'))viewed++;
 for(var id of Object.keys(d.completed))if(belongsToChapter(id,ch)&&!id.includes('~')&&d.completed[id])attempted++;
 for(var id of Object.keys(d.history))if(belongsToChapter(id,ch)&&!id.includes('~')&&d.history[id]?.retainedAt)remembered++;
 for(var id of Object.keys(d.reviews)){
  if(!belongsToChapter(id,ch)||id.includes('~'))continue;
  if(d.reviews[id]?.dueAt<=now)due++;
 }
 return {viewed,attempted,remembered,due};
}
function statsHTML(ch){
 var s=chapterStats(ch);
 return '<div class="wrf-mastery" id="wrfStats" aria-label="حصيلة التعلم">'+
 '<div><b data-metric="viewed">'+s.viewed+'</b><small>👁 شفتي</small></div>'+
 '<div><b data-metric="attempted">'+s.attempted+'</b><small>✍️ جاوبتي</small></div>'+
 '<div><b data-metric="remembered">'+s.remembered+'</b><small>🧠 تذكرتي بعد نهار+</small></div>'+
 '<div><b data-metric="due">'+s.due+'</b><small>↻ للمراجعة</small></div></div>';
}
function updateStats(){
 var s=chapterStats(feedChapter),node=document.getElementById('wrfStats');
 if(node)for(var k of ['viewed','attempted','remembered','due']){
  var metric=node.querySelector('[data-metric="'+k+'"]');if(metric)metric.textContent=s[k];
 }
 var count=document.querySelector('.wrf-count');
 if(count)count.textContent='✓ '+s.attempted+' بوست مجاوَب';
}
function markSeen(base){
 var d=feedData();if(d.seen[base])return;
 d.seen[base]=Date.now();save();updateStats();
}
function watchNewPosts(){
 if(!feedViewObserver)return;
 document.querySelectorAll('.wrf-post').forEach(node=>{
  if(node.dataset.tracked==='true')return;
  node.dataset.tracked='true';feedViewObserver.observe(node);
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
   var el=e.target,base=el.dataset.root;if(!base)continue;
   if(e.isIntersecting&&e.intersectionRatio>=.5){
    if(!feedDwell.has(el)&&!feedData().seen[base]){
     var timer=setTimeout(()=>{
      feedDwell.delete(el);
      if(app.classList.contains('wrf-active')&&el.isConnected&&el.getBoundingClientRect().height>0)
       markSeen(base);
     },800);feedDwell.set(el,timer);
    }
   }else if(feedDwell.has(el)){clearTimeout(feedDwell.get(el));feedDwell.delete(el)}
  }
 },{threshold:[0,.5,.75]});watchNewPosts();
}
function cooldownLeft(base){
 var d=feedData(),last=Number(d.history[base]?.lastAt)||Date.parse(d.answers[base]?.when)||0;
 return d.completed[base]?Math.max(0,COOLDOWN_MS-(Date.now()-last)):0;
}
function isReady(base){return !!feedData().completed[base]&&!cooldownLeft(base)}
function makeAppearance(post){
 var base=origin(post),wasAnswered=!!feedData().completed[base]||feedShownBase.has(base);
 var instance=wasAnswered?Object.assign({},post,{
  id:base+'~try'+feedVisitNonce+'-'+(++feedAppearanceSeq),baseId:base,review:feedChapter===14
 }):post;
 feedShownBase.add(base);feedPostById.set(instance.id,instance);
 return instance;
}
function isStillDisplayedAfterAnswer(base){
 for(var pending of feedPendingHides.values())if(pending.base===base)return true;
 return false;
}
function returnCandidate(){
 if(feedChapter===14||feedView==='new'||(feedChapter===13&&feedRendered<12))return null;
 if(feedRendered-feedLastReturn<5&&feedCursor<feedEligible.length)return null;
 var d=feedData(),oldest=null,oldAt=Infinity;
 for(var p of feedPool){
  var base=p.id,h=d.history[base],last=Number(h?.lastAt)||Date.parse(d.answers[base]?.when)||0;
  if(!d.completed[base]||!last||Date.now()-last<COOLDOWN_MS||feedReturnShown.has(base)||isStillDisplayedAfterAnswer(base))continue;
  if(feedView==='saved'&&!d.saved[base])continue;
  if(last<oldAt){oldest=p;oldAt=last}
 }
 if(!oldest)return null;
 feedReturnShown.add(oldest.id);feedLastReturn=feedRendered;
 return oldest;
}
function hasReturnReady(){
 if(feedChapter===14||feedView==='new')return false;
 var d=feedData(),now=Date.now();
 return feedPool.some(p=>d.completed[p.id]&&!feedReturnShown.has(p.id)&&!isStillDisplayedAfterAnswer(p.id)&&
  (feedView!=='saved'||!!d.saved[p.id])&&
  (now-(Number(d.history[p.id]?.lastAt)||Date.parse(d.answers[p.id]?.when)||now)>=COOLDOWN_MS));
}
function queueReviewedPost(post){
 // Once an answered card disappears, reinsert it 6–13 places
 // below the already-rendered posts in the private review chapter.
 var base=origin(post),original=feedPostById.get(base);
 if(!original)return;
 var offset=6+Math.floor(Math.random()*8);
 var position=Math.min(feedEligible.length,feedCursor+offset);
 feedEligible.splice(position,0,original);
}
function removeAnsweredPost(id){
 var completedPost=feedPostById.get(id);
 document.querySelectorAll('.wrf-post').forEach(node=>{
  if(node.dataset.post!==id)return;
  if(feedViewObserver)feedViewObserver.unobserve(node);
  if(feedDwell.has(node)){clearTimeout(feedDwell.get(node));feedDwell.delete(node)}
  // The old node is already above the viewport. Removing it would
  // shorten the document while a finger is scrolling and cause a large
  // Safari jump. Replace its contents with an invisible SAME-HEIGHT
  // footprint; reclaim content without changing any scroll coordinates.
  var height=node.getBoundingClientRect().height;
  node.style.boxSizing='border-box';
  node.style.height=Math.max(0,height)+'px';
  node.style.minHeight='0';
  node.replaceChildren();
  node.classList.add('wrf-vacated');
  node.setAttribute('aria-hidden','true');
 });
 feedPendingHides.delete(id);
 feedCurrentResults.delete(id);
 // In the review hub, don't make a duplicate card available before
 // its predecessor disappears after two subsequent answers and scroll.
 if(feedChapter===14&&completedPost){
  queueReviewedPost(completedPost);
  appendMore();
 }
 // Other chapters continue via the existing bottom-feed pagination.
}
function checkPendingHides(){
 if(!feedPendingHides.size||!app.classList.contains('wrf-active'))return;
 var gone=[];
 document.querySelectorAll('.wrf-post').forEach(node=>{
  var pending=feedPendingHides.get(node.dataset.post);
  if(!pending||pending.after.size<2)return;
  var rect=node.getBoundingClientRect();
  // Only collapse posts already ABOVE the visible screen, once the user
  // has answered at least two DISTINCT later posts.
  if(rect.bottom<=0)gone.push(node.dataset.post);
 });
 for(var id of gone)removeAnsweredPost(id);
}
function noteLaterAnswer(base,position){
 if(!Number.isFinite(position))return;
 for(var pending of feedPendingHides.values())
  if(position>pending.position&&base!==pending.base)pending.after.add(base);
}
function queueHideAfterTwo(p,position){
 feedPendingHides.set(p.id,{base:origin(p),position,after:new Set()});
}
function onFeedGesture(){feedLastManualMotion=Date.now()}
function onFeedKeyboard(ev){
 if(['ArrowDown','ArrowUp','PageDown','PageUp',' ','End','Home'].includes(ev.key))
  onFeedGesture();
}
function onFeedScroll(){
 // A tap on a choice is not a scroll gesture. Ignore layout-induced
 // scroll events caused by opening feedback or closing the keyboard.
 if(feedLastManualMotion&&Date.now()-feedLastManualMotion<1500)checkPendingHides();
}
function startFeedScroll(){
 if(feedScrollWatching)return;
 window.addEventListener('scroll',onFeedScroll,{passive:true});
 window.addEventListener('touchmove',onFeedGesture,{passive:true});
 window.addEventListener('wheel',onFeedGesture,{passive:true});
 window.addEventListener('keydown',onFeedKeyboard);
 feedScrollWatching=true;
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
var GRAMMAR_TRANSLATIONS=[["سميتي توفيق.","منين نتا؟","ختي كتهضر بالعربية.","حنا ساكنين فكازا.","شنو سميتك؟","منين جاي؟","دابا كنتعلم الألمانية.","واش كيعجبك تسمع الموسيقى؟","آنا وباول كيتعلمو الألمانية.","السيدة ويبر، شنو سميتك؟"],["هاد التيليفون جديد.","هاد الصاك تقيل.","الطابعة خاسرة.","الكتاب → الكتب.","البنت → البنات.","سارة عندها خو، خوها سميتو علي.","عمر عندو خت، ختو خدامة هنا.","عندنا طوموبيل، طوموبيلنا صغيرة.","واش هادا كتابكم بجوج؟","أنا أستاذ فالمهنة ديالي."],["غادي ناخد قهوة.","حنا غادي نحجزو غرفة.","هي عندها حجز.","مّي بغات أتاي.","واش باغين غرفة فيها جوج بلايص للنوم؟","البارح كنت فالمتحف.","فين كنتو البارح؟","بشحال الغرفة فالليلة؟","واش نقدر نخلص بالكارت البنكية؟","غاديين اليوم للسينما."],["الساعة سبعة ونص.","الساعة العشرة وربع.","الكور كيبدا مع التسعود.","نهار الاثنين عندي الوقت.","كنوض مع السبعة.","ختي كتفرج فالتلفزة بالليل.","الكور كيبدا مع الثمنية.","اليوم ما نقدرش نخدم.","حنا كنخدمو من الثمنية حتى للطنعاش.","شحال كيدوم الكور؟"],["نتوما كيعجبكم الفرماج.","الوالدين ديالي كيعجبهم البطاطا.","أنا ما كناكلش اللحم.","القهوة ماشي سخونة.","أنا ما كيعجبنيش الحوت.","حنا كنشربو ثلاثة ديال كيسان الماء.","كنشري خبز طري.","الفرماج الفرنسي غالي.","غادي ناخد سلاطة صغيرة.","بغيت نخلص عافاك."],["البارح خدمت ثمان ساعات.","مشينا لرباط.","هي كتبات إيميل.","شربت القهوة.","هضرنا مع عمر.","فطرت مع الثمنية.","صحابي سمعو الموسيقى.","البارح كنت عيان.","ختي ما كانش عندها الوقت البارح.","قريت فالجامعة فبرلين."],["كنمشي بالطوبيس.","هي كتمشي بالطران.","حنا كنمشيو بالطوموبيل.","كنسافر مع صحابي.","حنا غاديين لبرلين.","هي مسافرة لسويسرا.","فالصيف باغين نمشيو للبحر.","شنو باغي تدير فالعطلة؟","فالشتا كيكون البرد بزاف.","الطران غادي يتحرك من هنا لعشر دقايق."],["محتاج الباسبور ديالي.","خاصني نشري فاليزة.","كنقلب على تريكو زرق.","الجاكيطة الحمرا زوينة.","أشمن قميجة عجباتك؟","غادي ناخد هاد الشال.","هاد السروال رخيص أكثر من الآخر.","هاد الروبة كبيرة بزاف.","كنشري الما حيت عطشان.","واش نقدر نجرب هاد القميجة؟"],["غادي نعيط ليك غدا.","الطابعة خاسرة، غادي نصلحها.","الإيميل وصل، غادي نقراه.","واش تقدر تعاونّي؟","الموعد نهار ثلاثة ماي.","غادي نجي نهار واحد يونيو.","بغيت نأجل الموعد.","الطابعة ما خداماش.","عافاك عيط ليا غدا.","غادي نجي متأخر بعشرين دقيقة."],["خاصك تشرب الما أكثر.","شرب الما أكثر عافاك!","هضرو بشوية عافاكم!","تفضل جلس عافاك.","ما تاكلش بزاف!","راسي كيوجعني.","رجليا كيوجعوني.","بغيت نجي، ولكن أنا مريض.","بغيتي أتاي ولا الما؟","خاصك تاخد الدوا."],["الكتاب كاين فوق الطابلة.","أنا فالكوزينة.","الكرسي حدا الناموسية.","واش تقدر تعاونّي؟","حنا كنعاونوه.","ممنوع التدخين هنا.","واش مسموح لينا نباركيو هنا؟","هاد الغرفة هي الأكبر.","الشقة فيها بالكون.","سير على اليسر عند الضوء."],["خويا غادي يكمل ثلاثين عام غدا.","شحال غادي يكون عمرك من بعد؟","البارح ما قدرتش نجي.","هي كان خاصها تخدم البارح.","حنا كنا باغين نمشيو للمتحف.","ملي كنت صغير ما كانش مسموح ليا نسافر بوحدي.","عيد ميلاد سعيد!","شكراً على الدعوة.","فوقاش كيفتح المتحف؟","غادي نجي بفرح حيث نهار السبت أنا عطلة."]];
function makePool(ch){
 if(ch===13||ch===14){
  // Random chapter bags: the first 12 posts cover every Kapitel once,
  // then reshuffle the active chapter order on each round. This avoids
  // random clumps while remaining a genuinely shuffled mixed feed.
  var bags=new Map();
  for(var n=1;n<=12;n++){
   var list=makePool(n);
   if(list.length)bags.set(n,ordered(list,'mix-posts:'+feedMixSeed+':'+n));
  }
  var mixed=[],round=0;
  while(bags.size){
   var cycle=ordered([...bags.keys()],'mix-chapters:'+feedMixSeed+':'+round++);
   for(var chapter of cycle){
    var bag=bags.get(chapter);
    if(!bag)continue;
    mixed.push(bag.pop());
    if(!bag.length)bags.delete(chapter);
   }
  }
  return mixed;
 }
 var pairs=pairsFor(ch),c=COURSE[ch-1],q=[[],[],[],[],[],[],[],[]],nouns=[],seenN=new Set();
 (c[2]||[]).forEach((e,i)=>{
  if(!Array.isArray(e)||!e[0]||!e[1])return;
  var answer=String(e[1]),opts=[answer,...String(e[2]||'').split('|').filter(Boolean)];
  opts=[...new Set(opts)];if(opts.length<2)return;
  var prompt=String(e[0]),right=prompt.replace('___',answer);
  q[0].push({id:'wrf:'+ch+':g'+i,ch,kind:'grammar',prompt,correct:answer,options:ordered(opts,'g'+ch+i),detail:String(e[3]||c[1]||''),german:right,translation:GRAMMAR_TRANSLATIONS[ch-1][i]});
  var wrong=prompt.replace('___',opts.find(v=>v!==answer));
  if(prompt.includes('___')&&wrong!==right&&wrong.length<150){
   q[7].push({id:'wrf:'+ch+':e'+i,ch,kind:'error',prompt:'فين كاين الخطأ؟',correct:wrong,fixed:right,options:ordered([right,wrong],'err'+ch+i),detail:'التصحيح: '+right+' · '+String(e[3]||c[1]||''),german:right,example:wrong,translation:GRAMMAR_TRANSLATIONS[ch-1][i]});
  }
 });
 pairs.forEach(([de,ar],i)=>{
  var othersAr=[...new Set(pairs.filter(x=>x[1]!==ar).map(x=>x[1]))];
  var othersDe=[...new Set(pairs.filter(x=>x[0]!==de).map(x=>x[0]))];
  if(othersAr.length>=2)q[1].push({id:'wrf:'+ch+':v'+i,ch,kind:'vocab',prompt:de,correct:ar,options:ordered([ar,...ordered(othersAr,'d'+ch+i).slice(0,3)],'a'+ch+i),detail:de+' = '+ar,german:de,translation:ar});
  if(othersDe.length>=2)q[2].push({id:'wrf:'+ch+':r'+i,ch,kind:'reverse',prompt:ar,correct:de,options:ordered([de,...ordered(othersDe,'e'+ch+i).slice(0,3)],'b'+ch+i),detail:de+' = '+ar,german:de,translation:ar});
  if(de.length<=110&&de.split(/\s+/).length>=2&&de.split(/\s+/).length<=14){
   q[5].push({id:'wrf:'+ch+':w'+i,ch,kind:'write',prompt:ar,correct:de,detail:de+' = '+ar,german:de,translation:ar});
   if(othersDe.length>=2)q[6].push({id:'wrf:'+ch+':l'+i,ch,kind:'listen',prompt:'🎧 سمع الجملة وركّز، ومن بعد جاوب',correct:de,options:ordered([de,...ordered(othersDe,'listen'+ch+i).slice(0,3)],'l'+ch+i),detail:de+' = '+ar,german:de,translation:ar});
  }
 });
 DAYS.filter(d=>Number(d.c)===ch).forEach(d=>(d.n||[]).forEach(([de,ar])=>{
  if(typeof de!=='string'||!/^(der|die|das) /i.test(de))return;
  var m=de.match(/^(der|die|das) (.+)$/i);if(!m||seenN.has(de))return;
  seenN.add(de);nouns.push({id:'wrf:'+ch+':a'+nouns.length,ch,kind:'article',prompt:m[2],correct:m[1].toLowerCase(),options:ordered(['der','die','das'],'art'+de),detail:de+' = '+String(ar||''),german:de,subtitle:String(ar||''),translation:String(ar||'')});
 }));
 q[3]=nouns;
 var ordSeen=new Set();
 DAYS.filter(d=>Number(d.c)===ch).forEach(d=>(d.cards||[]).forEach(([de,ar])=>{
  if(typeof de!=='string'||ordSeen.has(de)||de.includes('–')||de.includes('—'))return;
  var tokens=de.trim().split(/\s+/);
  if(tokens.length<3||tokens.length>9||de.length>108)return;
  ordSeen.add(de);
  q[4].push({id:'wrf:'+ch+':o'+q[4].length,ch,kind:'order',prompt:String(ar||'رتب الكلمات'),correct:de,german:de,tokens,detail:de+' = '+String(ar||''),translation:String(ar||'')});
 }));
 var merged=[],more=true;
 while(more){more=false;for(var b of q){if(b.length){merged.push(b.shift());more=true}}}
 return merged;
}
function totalAnswered(ch){
 var s=chapterStats(ch);return {a:s.attempted,b:Object.keys(feedData().answers).filter(id=>belongsToChapter(id,ch)&&!id.includes('~')&&feedData().answers[id]?.ok).length};
}
function storyStrip(selected){
 return '<div class="wrf-storystrip" aria-label="اختار الفصل">'+COURSE.map((c,i)=>{
  var n=i+1;return '<button type="button" class="wrf-story" data-action="chapter" data-ch="'+n+'" aria-current="'+(selected===n?'true':'false')+'"><span class="wrf-storyring"><span>'+n+'</span></span><small>Kapitel '+n+'</small></button>';
 }).join('')+
 '<button type="button" class="wrf-story wrf-story-mixed" data-action="chapter" data-ch="13" aria-current="'+(selected===13?'true':'false')+'"><span class="wrf-storyring"><span>∞</span></span><small>Mix 1–12</small></button>'+
 '<button type="button" class="wrf-story wrf-story-answered" data-action="chapter" data-ch="14" aria-current="'+(selected===14?'true':'false')+'"><span class="wrf-storyring"><span>↻</span></span><small>جاوبتي عليهم</small></button></div>';
}
function homeEntry(){
 return '<section class="wrf-entry"><div><span class="wrf-kicker">NEU · WORTI FEED</span><h2>📱 Worti Feed</h2><p>اختار فصل أو Mix Random، وكل بوست جاوبتي عليه كيلتحق بقسم «جاوبتي عليهم» باش تقدر تعاود تدرب عليه.</p></div><button type="button" id="wrfHomeOpen">دخل للـFeed ✦</button></section>';
}
window.wrFeedHomeEntry=homeEntry;
window.wrFeedBindHome=function(){
 var b=document.getElementById('wrfHomeOpen');if(b)b.addEventListener('click',()=>open(0));
};
function teardown(){
 if(feedObserver){feedObserver.disconnect();feedObserver=null}
 if(feedViewObserver){feedViewObserver.disconnect();feedViewObserver=null}
 if(feedPollTimer){clearInterval(feedPollTimer);feedPollTimer=null}
 if(feedScrollWatching){
  window.removeEventListener('scroll',onFeedScroll);
  window.removeEventListener('touchmove',onFeedGesture);
  window.removeEventListener('wheel',onFeedGesture);
  window.removeEventListener('keydown',onFeedKeyboard);
  feedScrollWatching=false
 }
 feedLastManualMotion=0;
 feedPendingHides.clear();
 stopDwell();feedOrder.clear();feedPostById.clear();feedReviewShown.clear();
 feedCurrentResults.clear();feedShownBase.clear();feedReturnShown.clear();
}
function header(title){
 return '<div class="wrf-top"><button type="button" class="wrf-back" data-action="home">↩ الرئيسية</button><div><span class="wrf-top-label">SPEKTRUM LAB · SOCIAL LEARNING</span><strong>'+title+'</strong></div><span aria-hidden="true" style="font-size:21px">✦</span></div>';
}
function open(ch){
 teardown();clearPracticeFeedback();app.classList.remove('conv-active');app.classList.add('wrf-active');session=null;
 feedChapter=Number(ch)||0;feedView='all';feedCursor=0;feedRendered=0;feedLastReview=-99;feedPool=[];feedEligible=[];
 if(feedChapter===13||feedChapter===14)feedMixSeed=(Date.now()^Math.floor(Math.random()*0x100000000))>>>0;
 if(feedChapter<1||feedChapter>14){feedChapter=0;renderPicker()}
 else{feedData().lastChapter=feedChapter;save();renderChapter()}
 window.scrollTo(0,0);
}
window.wrFeedHub=open;
function renderPicker(){
 app.innerHTML='<div class="wrf-shell">'+header('Worti Feed')+
 '<div class="wrf-chapterhead"><span class="wrf-kicker">EXPLORE · 12 KAPITEL + MIX + REVIEW</span><h1>تعلم الألمانية وانت كتسكرولي ✨</h1><p>12 فصول، Kapitel 13 للمراجعة Random، وقسم خاص بجميع البوستات اللي سبق جاوبتي عليها.</p></div>'+
 storyStrip(0)+'<div class="wrf-note">✦ هادو حسابات تعليمية افتراضية داخل Wortreise، ماشي منشورات ناس حقيقيين. البوست كيرجع للـFeed الأصلي بعد 30 دقيقة، وقسم «جاوبتي عليهم» كيسمح ليك تعاود تجربو.</div>'+
 '<div class="wrf-selhead"><h2>اختار الفصل ديالك</h2><p>كل شخصية كتشارك بوستات بطريقة مختلفة: اختيارات، ترتيب الكلمات، استماع، كتابة وتصحيح الأخطاء.</p></div>'+
 '<div class="wrf-chapters">'+COURSE.map((c,i)=>{var n=i+1,t=chapterStats(n);return '<button type="button" class="wrf-chaptercard" data-action="chapter" data-ch="'+n+'"><b>Kapitel '+n+'</b><strong>'+safe(c[0])+'</strong><small>👁 '+t.viewed+' شفتي · ✍️ '+t.attempted+' جاوبتي · 🧠 '+t.remembered+' تذكرتي</small></button>'}).join('')+
 '<button type="button" class="wrf-chaptercard wrf-mixcard" data-action="chapter" data-ch="13"><b>Kapitel 13 · ALLE KAPITEL</b><strong>🔀 مراجعة شاملة · Mix Random</strong><small>تمارين من Kapitel 1 حتى 12، عشوائيين ومتنوّعين · التقدم ديالك محفوظ</small></button>'+
 '<button type="button" class="wrf-chaptercard wrf-reviewedcard" data-action="chapter" data-ch="14"><b>↻ MEINE ANTWORTEN · REVIEW</b><strong>📚 البوستات اللي جاوبتي عليهم</strong><small>عاود جاوب فكل بوست · كيتبدّل الترتيب · كل محاولة كتتحسب</small></button></div></div>';
 app.querySelector('.wrf-shell').addEventListener('click',handleClick);
}
function filtered(){
 var d=feedData();
 if(feedChapter===14){
  var reviewed=feedPool.filter(p=>!!d.completed[p.id]);
  if(feedView==='saved')return reviewed.filter(p=>!!d.saved[p.id]);
  return reviewed;
 }
 // A post vanishes from its source feed after answering. It returns
 // through returnCandidate once 30 minutes have elapsed.
 if(feedView==='saved')return feedPool.filter(p=>!!d.saved[p.id]&&!d.completed[p.id]);
 return feedPool.filter(p=>!d.completed[p.id]);
}
function renderChapter(){
 stopDwell();if(feedObserver){feedObserver.disconnect();feedObserver=null}
 if(feedViewObserver){feedViewObserver.disconnect();feedViewObserver=null}
 if(feedPollTimer){clearInterval(feedPollTimer);feedPollTimer=null}
 feedReviewShown.clear();feedPostById.clear();feedOrder.clear();
 feedCurrentResults.clear();feedShownBase.clear();feedReturnShown.clear();feedPendingHides.clear();
 feedPool=makePool(feedChapter);
 for(var post of feedPool)feedPostById.set(post.id,post);
 feedEligible=filtered();feedCursor=0;feedRendered=0;feedLastReview=-99;feedLastReturn=-99;
 feedVisitNonce=Date.now().toString(36)+'_'+Math.floor(Math.random()*99999);
 feedAppearanceSeq=0;
 var reviewHub=feedChapter===14,mixed=feedChapter===13;
 var heading=reviewHub?'📚 البوستات اللي جاوبتي عليهم':mixed?'المراجعة الشاملة · Alle Kapitel':COURSE[feedChapter-1][0];
 var description=reviewHub?'جاوب وشوف التصحيح؛ البوست كيبقى ظاهر حتى تجاوب على جوج بوستات من بعدو وتسكرولي لتحت، ومن بعد كيرجع فالمراجعة وسط بوستات أخرى.':mixed?'تمارين Random من جميع الفصول. البوست كيبقى حتى تجاوب على جوج بوستات من بعدو، ويرجع للـFeed بعد 30 دقيقة.':'جاوب وشوف التصحيح، وكمل السكرول وجاوب على جوج بوستات من بعدو باش يختفي. كيرجع بعد 30 دقيقة.';
 var t=chapterStats(feedChapter);
 app.innerHTML='<div class="wrf-shell">'+header(reviewHub?'Worti Feed · Review':'Worti Feed · Kapitel '+feedChapter)+
 '<div class="wrf-chapterhead"><span class="wrf-kicker">'+(reviewHub?'REVIEW · MEINE ANTWORTEN':mixed?'KAPITEL 13 · MIX 1–12':'KAPITEL '+feedChapter+' · DEIN FEED')+'</span><h1>'+safe(heading)+'</h1><p>'+description+'</p></div>'+
 storyStrip(feedChapter)+statsHTML(feedChapter)+
 '<div class="wrf-controls"><div class="wrf-pills"><button type="button" data-action="filter" data-filter="all" aria-pressed="'+(feedView==='all')+'">📱 كل البوستات</button>'+
 (!reviewHub?'<button type="button" data-action="filter" data-filter="new" aria-pressed="'+(feedView==='new')+'">✨ مازال</button>':'')+
 '<button type="button" data-action="filter" data-filter="saved" aria-pressed="'+(feedView==='saved')+'">🔖 المحفوظات</button>'+
 ((mixed||reviewHub)?'<button type="button" data-action="shuffle" class="wrf-shuffle">🔀 خلط جديد</button>':'')+
 '</div><span class="wrf-count">✓ '+t.attempted+' بوست مجاوَب</span></div>'+
 '<div class="wrf-posts" id="wrfPosts" role="feed" aria-label="'+(reviewHub?'مراجعة البوستات المجاوب عليها':mixed?'تمارين عشوائية من الفصول 1 حتى 12':'تمارين الفصل '+feedChapter)+'"></div>'+
 '<div class="wrf-bottom"><button type="button" class="wrf-more" id="wrfMore" data-action="more">↓ بوستات أخرى</button><span id="wrfEndNote">سكرولي باش يبان ليك المزيد</span></div></div>';
 var shell=app.querySelector('.wrf-shell');shell.addEventListener('click',handleClick);shell.addEventListener('submit',handleSubmit);startFeedScroll();
 if(!feedEligible.length){
  document.getElementById('wrfPosts').innerHTML='<div class="wrf-empty">'+
   (reviewHub?'مازال ما جاوبتي على حتى بوست. دخل لشي فصل وجاوب باش يتجمعو ليك هنا.':'دابا ما بقا حتى بوست جديد. اللي جاوبتي عليه كيرجع من بعد 30 دقيقة؛ وتقدر تلقاه فقسم المراجعة.')+'</div>';
 }
 appendMore();
 if('IntersectionObserver' in window){
  feedObserver=new IntersectionObserver(entries=>{if(!app.classList.contains('wrf-active')||!feedChapter)return;if(entries.some(x=>x.isIntersecting))appendMore()},{rootMargin:'350px 0px'});
  feedObserver.observe(document.getElementById('wrfMore'));startViewTracking();
 }
 if(!reviewHub){
  // Re-check when the tab stays open; background tabs re-check on return
  // through the normal scroll/pagination path.
  feedPollTimer=setInterval(()=>{
   if(!app.classList.contains('wrf-active')||!feedChapter||feedChapter===14)return;
   if(hasReturnReady())appendMore();
  },60000);
 }
}
function appendMore(){
 if(!app.classList.contains('wrf-active')||!feedChapter)return;
 var target=document.getElementById('wrfPosts');if(!target)return;
 var html='',count=0;
 for(var i=0;i<BATCH;i++){
  var p=null;
  if(feedChapter===14){
   if(feedCursor>=feedEligible.length)break;
   p=feedEligible[feedCursor++];
  }else{
   p=returnCandidate();
   if(!p&&feedCursor<feedEligible.length)p=feedEligible[feedCursor++];
  }
  if(!p)break;
  var appearance=makeAppearance(p);
  html+=renderPost(appearance,feedRendered++);count++;
 }
 if(count)target.insertAdjacentHTML('beforeend',html);
 watchNewPosts();
 var more=document.getElementById('wrfMore'),note=document.getElementById('wrfEndNote');
 if(feedChapter===14){
  more.hidden=feedCursor>=feedEligible.length;
  note.textContent=more.hidden?'جاوب على بوست باش يرجع ليك لتحت فالمراجعة.':'سكرولي باش يبان ليك المزيد';
 }else{
  more.hidden=false;
  note.textContent=feedCursor>=feedEligible.length&&!hasReturnReady()?'ما كاين حتى بوست متاح دابا · اللي جاوبتي عليه كيرجع من بعد 30 دقيقة':'سكرولي باش يبان ليك المزيد';
 }
}
function orderMarkup(p,answered){
 if(answered)return '<p class="wrf-done-label">الجواب تسجّل ✓</p>';
 var selections=feedOrder.get(p.id)||[],items=ordered(p.tokens.map((_,i)=>i),p.id);
 return '<p class="wrf-done-label">ضغط على الكلمات بالترتيب الصحيح</p><div class="wrf-orderline" dir="ltr">'+
 (selections.length?selections.map(i=>safe(p.tokens[i])).join(' '):'<span style="color:#718876">Wähle die Wörter …</span>')+'</div>'+
 '<div class="wrf-tokenbanks">'+items.map(i=>'<button type="button" class="wrf-token" data-action="token" data-ix="'+i+'" '+(selections.includes(i)?'disabled':'')+'>'+safe(p.tokens[i])+'</button>').join('')+'</div>'+
 '<div class="wrf-ordertools"><button type="button" data-action="undo">↶ رجع كلمة</button><button type="button" data-action="reset">عاود من الأول</button></div>';
}

function targetGerman(p){return String(p.german||p.fixed||p.correct||'').trim()}
function isAnswerCorrect(p,value){
 return cleanAnswer(value).toLocaleLowerCase('de-DE')===cleanAnswer(p.correct).toLocaleLowerCase('de-DE');
}
function labelFor(p){
 return {grammar:'كمّل الفراغ',vocab:'شنو معنى هاد العبارة؟',reverse:'ترجم للّألمانية',article:'اختار الأداة الصحيحة',order:'رتب الكلمات',listen:'اسمع وكتب',write:'كتب من الذاكرة',error:'لقَى الجملة اللي فيها الخطأ'}[p.kind]||'تمرين';
}
function feedbackMarkup(p,record){
 if(!record)return '';
 var german=String(p.german||p.fixed||p.correct||'').trim();
 var meaning=String(p.translation||'').trim();
 if(!meaning&&p.kind==='vocab')meaning=String(p.correct||'');
 if(!meaning&&p.kind==='article')meaning=String(p.subtitle||'');
 if(!meaning&&p.detail){
  var equal=p.detail.indexOf(' = ');
  if(equal>=0)meaning=p.detail.slice(equal+3).trim();
  else if(/[\u0600-\u06FF]/.test(p.detail)&&p.kind==='grammar')meaning=p.detail;
 }
 return '<div class="wrf-answerbox'+(record.ok?'':' wrf-bad')+'" role="status" aria-live="polite"><b>'+
 (record.ok?'✓ برافو! جواب صحيح':'↻ ماشي هاد الجواب · شوف التصحيح')+
 (record.bonusXp?' · +'+record.bonusXp+' XP':'')+'</b>'+
 '<p class="wrf-feedback-de" lang="de" dir="ltr">'+safe(german)+'</p>'+
 '<div class="wrf-meaning" lang="ar" dir="rtl"><strong>المعنى بالدارجة</strong><p>'+safe(meaning||'الترجمة غير متوفرة لهاد العبارة')+'</p></div>'+
 ((p.kind==='grammar'||p.kind==='error')&&p.detail?'<small class="wrf-grammar-tip">💡 '+safe(p.detail)+'</small>':'')+
 '<p class="wrf-scroll-note">↓ كمل Scroll وجاوب على جوج بوستات من بعد، عاد كيختفي هادا.</p></div>';
}
function renderPost(p,instance){
 var d=feedData(),base=origin(p),a=AUTHORS[p.kind]||AUTHORS.vocab;
 var record=feedCurrentResults.get(p.id)||null,completed=!!d.completed[base],liked=!!d.likes[base],saved=!!d.saved[base];
 var kind=p.kind,choice=['grammar','vocab','reverse','article','error'].includes(kind);
 var order=kind==='order',typing=kind==='listen'||kind==='write';
 var prompt=kind==='listen'?'🎧':kind==='error'?'شكون هي الجملة اللي فيها الخطأ؟':p.prompt;
 var promptLang=kind==='listen'||kind==='reverse'||kind==='write'||kind==='order'||kind==='error'?'ar':'de';
 var instruction={
  grammar:'اختار الكلمة اللي كتكمل الجملة الألمانية',
  vocab:'شنو المعنى الصحيح بالدارجة؟',
  reverse:'اختار العبارة الصحيحة بالألمانية',
  article:'اختار der أو die أو das',
  order:'رتب الكلمات باش تركب جملة ألمانية صحيحة',
  listen:'سمع النطق الألماني، ومن بعد اكتب الجملة اللي سمعتي',
  write:'كتب الجملة بالألمانية من الذاكرة بلا اقتراحات',
  error:'اختار الجملة الغلط، ومن بعد شوف التصحيح'
 }[kind]||'جاوب على التمرين';
 var result=feedbackMarkup(p,record);
 var task='';
 if(choice){
  var options=p.options||[];
  task='<div class="wrf-choices" dir="'+(kind==='vocab'?'rtl':'ltr')+'">'+options.map((v,i)=>{
   var correct=record&&v===p.correct,wrong=record&&!record.ok&&v===record.choice;
   return '<button type="button" class="wrf-choice'+(correct?' wrf-correct':'')+(wrong?' wrf-wrong':'')+'" data-action="vote" data-ix="'+i+'" '+(record?'disabled':'')+'>'+safe(v)+'</button>';
  }).join('')+'</div>';
 }else if(order)task=orderMarkup(p,!!record);
 else if(typing){
  task=(kind==='listen'&&!record?'<button type="button" class="wrf-listen-btn" data-action="speak">🔊 اضغط وسمع بالألمانية</button>':'')+
  '<form class="wrf-write-form" autocomplete="off"><label for="wrf-input-'+instance+'">'+
  (kind==='listen'?'اكتب شنو سمعتي بالألمانية':'كتب الجملة الألمانية من الذاكرة')+'</label>'+
  '<input id="wrf-input-'+instance+'" name="wrAnswer" lang="de" dir="ltr" type="text" autocorrect="off" autocapitalize="off" spellcheck="false" maxlength="180" placeholder="'+(kind==='listen'?'Was hast du gehört?':'Schreib den Satz …')+'" '+(record?'disabled':'required')+' />'+
  (!record?'<div class="wrf-write-tools"><span>'+(kind==='listen'?'🎧 سمع وكتب':'🧠 استرجع من الذاكرة')+'</span><button type="submit" class="wrf-submit">تأكد من الجواب ✓</button></div>':'')+
  '</form>';
 }
 // No rank, level, medals or progress ladder. Only a discreet answered flag.
 var tries=Number(d.history[base]?.attempts)||0;
 var status=record?'<span class="wrf-activity wrf-complete-label">✓ تجاوب</span>':
  completed?'<span class="wrf-activity wrf-complete-label">↻ تقدر تعاود</span>':'<span class="wrf-activity">✳ تدريب تفاعلي</span>';
 var triesLabel=tries?'<span class="wrf-attempt-count" aria-label="عدد المحاولات">🔁 '+tries+' '+(tries===1?'مرة':'مرات')+'</span>':'';
 var permitAudio=kind==='vocab'||kind==='listen'||!!record;
 return '<article class="wrf-post'+(completed?' wrf-answered':'')+(p.review?' wrf-review-post':'')+'" data-post="'+safe(p.id)+'" data-root="'+safe(base)+'" data-instance="'+instance+'" aria-label="تمرين Kapitel '+p.ch+' · '+safe(labelFor(p))+'">'+
 '<div class="wrf-post-top"><div class="wrf-avatar" aria-hidden="true">'+a[1]+'</div><div class="wrf-author"><b>'+a[0]+' <span style="color:#d3f57f">✦</span></b><small dir="ltr">'+a[2]+'</small></div><div class="wrf-post-meta"><span class="wrf-tag">Kapitel '+p.ch+'</span>'+triesLabel+'</div></div>'+
 '<div class="wrf-post-body"><div class="wrf-post-headline"><span class="wrf-category">'+safe(a[3])+'</span>'+status+'</div>'+
 '<p class="wrf-question" lang="'+promptLang+'">'+safe(prompt)+'</p><p class="wrf-sub">'+safe(instruction)+'</p></div>'+
 '<div class="wrf-quiz">'+task+result+'</div>'+
 '<div class="wrf-actions"><button type="button" data-action="like" aria-pressed="'+liked+'" aria-label="'+(liked?'حيد الإعجاب':'أعجبني')+'">'+(liked?'♥':'♡')+'</button>'+
 (permitAudio?'<button type="button" data-action="speak" aria-label="سمع النطق بالألمانية">♫</button>':'')+
 '<button type="button" class="wrf-save" data-action="save" aria-pressed="'+saved+'" aria-label="'+(saved?'حيد من المحفوظات':'حفظ البوست')+'">'+(saved?'▣':'▢')+'</button></div>'+
 '<div class="wrf-caption"><b>'+a[0]+'</b> '+a[4]+(record?' <span style="color:#dbffa2">· تم التصحيح ✓</span>':'')+'</div></article>';
}
function repaint(id){
 // Never replace the <article> or a focused answer button on iOS.
 // Rebuilding the root with outerHTML caused WebKit to jump the viewport
 // and triggered scroll anchoring when the answer panel changed height.
 var p=feedPostById.get(id);if(!p)return;
 var record=feedCurrentResults.get(id),d=feedData(),base=origin(p);
 document.querySelectorAll('.wrf-post').forEach(el=>{
  if(el.dataset.post!==id)return;
  var like=el.querySelector('[data-action="like"]'),saved=el.querySelector('[data-action="save"]');
  if(like){var active=!!d.likes[base];like.textContent=active?'♥':'♡';like.setAttribute('aria-pressed',String(active))}
  if(saved){var active=!!d.saved[base];saved.textContent=active?'▣':'▢';saved.setAttribute('aria-pressed',String(active))}
  if(record){
   el.classList.add('wrf-answered');
   var status=el.querySelector('.wrf-activity');
   if(status){status.textContent='✓ تجاوب';status.classList.add('wrf-answered-status')}
   var options=p.options||[];
   el.querySelectorAll('.wrf-choice').forEach((button,i)=>{
    var selected=options[i];
    button.classList.toggle('wrf-correct',selected===p.correct);
    button.classList.toggle('wrf-wrong',!record.ok&&selected===record.choice);
    // Keep the element and keyboard focus in place: do not replace
    // the option or native-disable the focused element.
    button.setAttribute('aria-disabled','true');
    button.style.pointerEvents='none';
   });
   if(p.kind==='order'){
    var orderedLine=el.querySelector('.wrf-orderline');
    if(orderedLine)orderedLine.textContent=record.choice;
    el.querySelectorAll('.wrf-token,[data-action="undo"],[data-action="reset"]').forEach(button=>{
     button.setAttribute('aria-disabled','true');button.style.pointerEvents='none';
    });
   }
   if(p.kind==='listen'||p.kind==='write'){
    var input=el.querySelector('input[name="wrAnswer"]');
    if(input){input.readOnly=true;input.setAttribute('aria-readonly','true')}
    var submit=el.querySelector('.wrf-submit');
    if(submit){submit.setAttribute('aria-disabled','true');submit.style.pointerEvents='none'}
   }
   var quiz=el.querySelector('.wrf-quiz');
   if(quiz&&!quiz.querySelector('.wrf-answerbox')){
    // Append beneath existing choices instead of replacing the card.
    quiz.insertAdjacentHTML('beforeend',feedbackMarkup(p,record));
   }
   var caption=el.querySelector('.wrf-caption');
   if(caption&&!caption.querySelector('.wrf-done-caption'))
    caption.insertAdjacentHTML('beforeend',' <span class="wrf-done-caption">· تم التصحيح ✓</span>');
   var actions=el.querySelector('.wrf-actions');
   if(actions&&!actions.querySelector('[data-action="speak"]')){
    var saveBtn=actions.querySelector('[data-action="save"]');
    if(saveBtn)saveBtn.insertAdjacentHTML('beforebegin','<button type="button" data-action="speak" aria-label="سمع النطق بالألمانية">♫</button>');
   }
   // Count is already shown on revisits; don't grow the initial
   // header after the first answer and move the question down.
   var attempts=el.querySelector('.wrf-attempt-count'),tries=Number(d.history[base]?.attempts)||0;
   if(attempts)attempts.textContent='🔁 '+tries+' '+(tries===1?'مرة':'مرات');
  }else if(p.kind==='order'){
   var selected=feedOrder.get(p.id)||[];
   var line=el.querySelector('.wrf-orderline');
   if(line)line.textContent=selected.length?selected.map(i=>p.tokens[i]).join(' '):'Wähle die Wörter …';
   el.querySelectorAll('.wrf-token').forEach(button=>{
    var index=Number(button.dataset.ix);
    button.disabled=selected.includes(index);
   });
  }
 });
 updateStats();
}

function answered(p,choice,ok){
 var d=feedData(),base=origin(p),now=Date.now();
 if(feedCurrentResults.has(p.id))return;
 var old=d.history[base]||null,elapsed=old?.lastAt?now-old.lastAt:0;
 var h=old||{attempts:0,errors:0,firstAt:now,delayedStreak:0};
 h.attempts=(h.attempts||0)+1;h.lastAt=now;
 if(ok){
  h.lastCorrectAt=now;
  if(elapsed>=DAY_MS&&p.review&&['listen','write'].includes(p.kind)){
   h.retainedAt=now;h.delayedStreak=Math.min(6,(h.delayedStreak||0)+1);
  }
 }else{h.errors=(h.errors||0)+1;h.delayedStreak=0;h.retainedAt=0}
 d.history[base]=h;
 var gained=ok&&!d.awarded[base]?5:0;
 if(gained){d.awarded[base]=true;st.xp+=gained}
 var record={choice:String(choice),ok:!!ok,when:new Date(now).toISOString(),mode:p.kind,bonusXp:gained,flowVersion:8};
 feedCurrentResults.set(p.id,record);
 // Store only the most recent answer on the original ID. Repeat-attempt
 // sessions do NOT grow the synced progress JSON with thousands of ~try IDs.
 d.answers[base]=record;d.completed[base]=true;
 if(!d.seen[base])d.seen[base]=now;
 // A new answer resets the 30-minute cooldown in source Feeds.
 // In Meine Antworten it instead re-enters the shuffled queue below.
 d.reviews[base]={dueAt:now+COOLDOWN_MS,duePost:0,flowVersion:8};
 feedReturnShown.delete(base);
 feedLastManualMotion=0; // require a fresh *user* scroll after every answer
 var card=[...document.querySelectorAll('.wrf-post')].find(el=>el.dataset.post===p.id);
 var position=card?Number(card.dataset.instance):feedRendered-1;
 if(!Number.isFinite(position)||position<0)position=feedRendered-1;
 noteLaterAnswer(base,position);
 queueHideAfterTwo(p,position);
 feedOrder.delete(p.id);save();repaint(p.id);
}
function handleSubmit(ev){
 var form=ev.target.closest('.wrf-write-form');if(!form)return;
 ev.preventDefault();
 var card=form.closest('[data-post]');if(!card)return;
 var p=feedPostById.get(card.dataset.post);if(!p||feedCurrentResults.has(p.id))return;
 var answer=form.elements.namedItem('wrAnswer')?.value||'';
 if(!cleanAnswer(answer))return;
 answered(p,answer,isAnswerCorrect(p,answer));
}
function handleClick(ev){
 var btn=ev.target.closest('[data-action]');if(!btn||!app.contains(btn))return;
 var action=btn.dataset.action;
 if(action==='home'){teardown();app.classList.remove('wrf-active');home();window.scrollTo(0,0);return}
 if(action==='chapter'){open(Number(btn.dataset.ch));return}
 if(action==='shuffle'&&(feedChapter===13||feedChapter===14)){open(feedChapter);return}
 if(action==='filter'){
  var v=btn.dataset.filter;if(!['all','new','saved'].includes(v))return;
  feedView=v;teardown();renderChapter();return;
 }
 if(action==='more'){appendMore();return}
 var card=btn.closest('[data-post]');if(!card)return;
 var p=feedPostById.get(card.dataset.post);if(!p)return;
 var d=feedData(),base=origin(p);
 if(action==='like'){d.likes[base]=!d.likes[base];save();repaint(p.id);return}
 if(action==='save'){d.saved[base]=!d.saved[base];save();repaint(p.id);return}
 if(action==='speak'){speak(p.german||p.fixed||p.correct);return}
 if(feedCurrentResults.has(p.id))return; // One submission per appearance, unlimited attempts later.
 if(action==='vote'){
  if(!Array.isArray(p.options))return;
  var index=Number(btn.dataset.ix);
  if(!Number.isInteger(index)||index<0||index>=p.options.length)return;
  var value=p.options[index];answered(p,value,isAnswerCorrect(p,value));return;
 }
 if(p.kind!=='order')return;
 var selections=feedOrder.get(p.id)||[];
 if(action==='reset')selections=[];
 else if(action==='undo')selections=selections.slice(0,-1);
 else if(action==='token'){
  var ix=Number(btn.dataset.ix);
  if(!Number.isInteger(ix)||ix<0||ix>=p.tokens.length||selections.includes(ix))return;
  selections=selections.concat([ix]);
  if(selections.length===p.tokens.length){
   var sentence=selections.map(i=>p.tokens[i]).join(' ');
   answered(p,sentence,isAnswerCorrect(p,sentence));return;
  }
 }else return;
 feedOrder.set(p.id,selections);repaint(p.id);
}
})();
