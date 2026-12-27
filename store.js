/* مشترك بين الرئيسية / ومتجر الألعاب /play. الجزء الأول يستعمله الخادم أيضًا (api/home.js)، والثاني للمتصفح وحده.
   عند تعديل هذا الملف أو store.css ارفع الرقم ?v= في play.html وapi/home.js وVERSION في sw.js معًا، فلا تختلط نسخة قديمة بجديدة */
var S=(function(){
function svg(b,w,a){return'<svg width="'+w+'" height="'+w+'" viewBox="0 0 24 24" aria-hidden="true" '+a+'>'+b+'</svg>'}
var ln='fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width=',
I={play:svg('<path d="M8 5.2v13.6a1 1 0 0 0 1.5.9l11-6.8a1 1 0 0 0 0-1.8l-11-6.8A1 1 0 0 0 8 5.2z"/>',20,'fill="currentColor"'),
 win:svg('<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',20,ln+'"2.6"'),
 inst:svg('<path d="M12 4v11M6.5 10.5 12 16l5.5-5.5M5 20h14"/>',20,ln+'"2.8"'),
 x:svg('<path d="M6 6l12 12M18 6 6 18"/>',18,ln+'"3"')};
/* كل نص من games.json يمر من هنا: آمن للعرض، وأرقامه إنجليزية */
function T(s){return String(s==null?'':s).replace(/[٠-٩]/g,function(c){return c.charCodeAt(0)-1632}).replace(/[&<>"']/g,function(c){return'&#'+c.charCodeAt(0)+';'})}
function tc(g){return'--c:'+g.c[0]+';--ct:'+g.c[1]}
/* غلاف لعبة. بلا صورة أو بصورة معطوبة: الاسم نفسه يصير هو الصورة */
function art(g,cls,now){return g.image?'<img class="'+(cls||'')+'" src="'+T(g.image)+'" alt="'+T(g.name)+'"'+(now?'':' loading="lazy"')+' decoding="async" width="640" height="336" data-n="'+T(g.name)+'">':'<div class="noimg"><span>'+T(g.name)+'</span></div>'}
/* صورة تطبيق: شاشته في هاتف، أو أيقونته، أو شعار وقار */
function face(a,now){var l=(now===1?'':' loading="lazy"')+' data-a="'+T(a.id)+'">';
 return a.shot?'<span class="phone"><img src="'+T(a.shot)+'" alt="" width="390" height="800"'+l+'</span>':a.icon?'<img class="only" src="'+T(a.icon)+'" alt="" width="150" height="150"'+l:'<img class="only bare" src="/img/wqar-white.webp" alt="">'}
function bPlay(o){var n=o.app?'فتح':'تشغيل';return'<a class="b play y" href="'+T(o.url)+'" '+(o.app?'data-app':'data-r="'+T(o.id)+'" data-f="store"')+' aria-label="'+n+' '+T(o.name)+'">'+(o.app?I.win:I.play)+'<span>'+n+'</span></a>'}
/* الترويسة. على الحاسوب رابطان ظاهران، وعلى الجوال زر قائمة كما في وقار. cur: الصفحة الحالية */
function head(d,cur){var one=function(u,n,i){return'<a href="'+u+'"'+(u===cur?' aria-current="page"':'')+'>'+i+n+'</a>'},ins='<a class="ins" href="/play?install" hidden>'+I.inst+'<span>تثبيت المتجر</span></a>';
 return'<header class="hdr"><div class="wrap top"><a class="wl" href="/" aria-label="'+T(d.home.title)+'"><img src="/img/wqar-white.webp" alt=""></a>'+ins+
 '<button class="mb" type="button" aria-label="القائمة" aria-expanded="false" aria-controls="nav"><svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/></svg></button>'+
 '<nav id="nav" aria-label="أقسام المتجر">'+one('/','تطبيقات','<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/></svg>')+one('/play',T(d.site.name),'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 7h8a5 5 0 0 1 4.900 4l.8 4.200a2.600 2.600 0 0 1-4.700 1.900L15.500 15h-7L7 17.100a2.600 2.600 0 0 1-4.700-1.900L3.100 11A5 5 0 0 1 8 7zM8.500 9.500v3M7 11h3M15 11h.01M17 11h.01"/></svg>')+'</nav></div></header>'}
/* الفوتر: الشعار يمينًا والمنصات يسارًا، وليوتيوب أيقونة واحدة تفتح نافذة القناتين. الروابط والأسماء من games.json (home) */
var P={yt:'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.070 0 12 0 12s0 3.930.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.930 24 12 24 12s0-3.930-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z',tg:'M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z',x:'M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z'};
function pi(k){return'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+P[k]+'"/></svg>'}
function foot(d){var s=d.home.social,Y=s.yt,ot=' target="_blank" rel="noopener"',
 one=function(k,u,n,a){return'<a class="i '+k+'" href="'+T(u)+'"'+ot+' title="'+n+'" aria-label="'+n+'"'+(a||'')+'>'+pi(k)+'</a>'},h='';
 if(Y.length===1)h+=one('yt',Y[0].url,'يوتيوب');
 if(Y.length>1)h+='<span class="ytb">'+one('yt',Y[0].url,'يوتيوب',' role="button" aria-haspopup="true" aria-expanded="false" aria-controls="ytp"')+'<span class="pop" id="ytp" hidden>'+Y.map(function(y){return'<a href="'+T(y.url)+'"'+ot+'>'+pi('yt')+'<span>'+T(y.name)+'</span></a>'}).join('')+'</span></span>';
 if(s.tg)h+=one('tg',s.tg,'تليجرام');if(s.x)h+=one('x',s.x,'إكس');
 return'<div class="wrap"><a href="/" aria-label="'+T(d.home.title)+'"><img src="/img/wqar-white.webp" alt="" width="60" height="42" loading="lazy"></a>'+(h?'<div class="so">'+h+'</div>':'')+'</div>'}
return{I:I,T:T,head:head,foot:foot,tc:tc,art:art,face:face,bPlay:bPlay}})();
if(typeof module!=='undefined')module.exports=S;

/* D: بيانات الصفحة {games,apps}، تضعها الصفحة قبل استدعاء S.start */
if(typeof document!=='undefined')(function(){
var D={games:[],apps:[]},T=S.T,I=S.I,UA=navigator.userAgent||'',
 IOS=/iphone|ipad|ipod/i.test(UA)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),
 MOB=/Android|Mobile/i.test(UA)||IOS,
 INAPP=/FBAN|FBAV|Instagram|Line\/|MicroMessenger|Snapchat|TikTok|Telegram|WhatsApp|; wv\)/i.test(UA),
 standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
S.IOS=IOS;S.INAPP=INAPP;S.standalone=standalone;
/* زر «تثبيت المتجر» بجانب القائمة: يختفي لمن ثبّت، ويعود إن عرض المتصفح التثبيت من جديد (أي أن المتجر حُذف). set: 1 ثُبّت، 0 غير مثبّت */
S.ins=function(set){var k='pk_ins',on=false,b=document.querySelector('.ins');try{if(standalone||set===1)localStorage.setItem(k,'1');else if(set===0)localStorage.removeItem(k);on=localStorage.getItem(k)==='1'}catch(e){}
 if(b)b.hidden=!!standalone||set===1||on};
S.ins();
function find(L,id){return(L||[]).filter(function(o){return o.id===id})[0]}

/* صورة لم تُحمَّل: الغلاف يصير اسم اللعبة، والشاشة أيقونة، والأيقونة شعارًا، فلا يبقى إطار فارغ */
function broken(m){
 if(m.dataset.n){var h=m.closest('.art'),b=h&&h.querySelector('.bl'),d=document.createElement('div');if(b)b.remove();
  d.className='noimg';d.appendChild(document.createElement('span')).textContent=m.dataset.n;m.replaceWith(d)}
 else if(m.dataset.a){var a=find(D.apps,m.dataset.a),p=m.closest('.phone');if(m.closest('.fan')){p.remove();return}
  if(!a)return;var k=m.closest('.k'),g=k&&k.querySelector('.bgk');if(p){a.shot='';if(g)g.remove()}else a.icon='';(p||m).outerHTML=S.face(a)}
 else m.remove()}
addEventListener('error',function(e){var m=e.target;if(m&&m.tagName==='IMG')broken(m)},true);

/* صفحة التفاصيل: لها رابط خاص (#المعرّف)، وزر الرجوع يغلقها */
var dlg=S.dlg=document.createElement('dialog'),mine=false;document.body.appendChild(dlg);
function detail(id){
 var g=find(D.games,id),a=!g&&find(D.apps,id),o=g||a;if(!o)return false;
 var acts='<div class="acts">'+S.bPlay(o)+'</div>',ds=o.desc?'<p class="desc">'+T(o.desc)+'</p>':'',h='<button class="sq x" type="button" aria-label="إغلاق">'+I.x+'</button>';
 if(g){var R=g.tab?D.games.filter(function(x){return x.tab===g.tab&&x!==g}).slice(0,8):[];
  h+='<div class="dgame" style="'+S.tc(g)+'"><div class="art">'+(g.image?'<img class="bl" src="'+T(g.image)+'" alt="">':'')+S.art(g,'im',1)+'</div><div class="dt">'+(g.tab?'<p class="kind">'+T(g.tab)+'</p>':'')+'<h2 id="dh">'+T(g.name)+'</h2>'+ds+acts+'</div>'+
  (R.length?'<div class="more"><h3>ألعاب أخرى في '+T(g.tab)+'</h3><div class="row">'+R.map(function(x){return'<button type="button" data-d="'+T(x.id)+'" aria-label="'+T(x.name)+'" style="'+S.tc(x)+'">'+S.art(x)+'</button>'}).join('')+'</div></div>':'')+'</div>'}
 else h+='<div class="dapp" style="--c:'+a.c+'"><div class="dt">'+(a.icon?'<img class="ico" src="'+T(a.icon)+'" alt="">':'')+'<h2 id="dh">'+T(a.name)+'</h2>'+ds+acts+'</div><div class="side">'+S.face(a,1)+'</div></div>';
 dlg.innerHTML=h;dlg.setAttribute('aria-labelledby','dh');if(!dlg.open)dlg.showModal();dlg.scrollTop=0;document.documentElement.style.overflow='hidden';return true}
function sync(){var id='';try{id=decodeURIComponent(location.hash.slice(1))}catch(e){}
 if(!(id&&detail(id))&&dlg.open){mine=false;dlg.close()}}
dlg.addEventListener('close',function(){document.documentElement.style.overflow='';
 if(location.hash){if(mine)history.back();else history.replaceState(null,'',location.pathname+location.search)}mine=false});
dlg.addEventListener('click',function(e){if(e.target===dlg||e.target.closest('.x'))dlg.close()});
addEventListener('hashchange',sync);

var toastEl=document.createElement('div'),tt;toastEl.id='toast';toastEl.setAttribute('role','status');toastEl.hidden=true;
var pop='popover'in toastEl;if(pop)toastEl.popover='manual';document.body.appendChild(toastEl);
function toast(t,ms){if(pop&&!toastEl.hidden)toastEl.hidePopover();toastEl.textContent=t;toastEl.hidden=false;if(pop)toastEl.showPopover();
 clearTimeout(tt);tt=setTimeout(function(){if(pop)toastEl.hidePopover();toastEl.hidden=true},ms||6000)}
S.toast=toast;

document.addEventListener('click',function(e){
 var d=e.target.closest('[data-d]');
 if(d){if(dlg.open){history.replaceState(null,'','#'+d.dataset.d);detail(d.dataset.d)}else if(location.hash!=='#'+d.dataset.d){mine=true;location.hash=d.dataset.d}else detail(d.dataset.d);return}
 if(e.ctrlKey||e.metaKey||e.shiftKey||e.button)return;
 var a=e.target.closest('a[data-r],a[data-app]');
 /* تشغيل: التطبيق يفتح في موقعه المستقل دائمًا. واللعبة على الجوال داخل المتجر (/game) وعلى الحاسوب في موقعها مباشرة. وقبله تلاشٍ قصير */
 if(a){e.preventDefault();var ap='app'in a.dataset;if(ap&&chrome(a))return;var u=MOB&&!ap?'/game?id='+encodeURIComponent(a.dataset.r)+'&from='+a.dataset.f:a.href,still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  if(!still){document.documentElement.classList.add('bye')}setTimeout(function(){location.href=u},still?0:450)}});
/* أندرويد والمتجر مثبّت: الرابط العادي يُفتح داخل المتجر، لذا نستعمل intent:// لفتحه في Chrome نفسه (مع رابط احتياطي) */
function chrome(l){if(!standalone||!/Android/i.test(UA)||INAPP)return false;var x=new URL(l.href);
 location.href='intent://'+x.host+x.pathname+x.search+x.hash+'#Intent;scheme='+x.protocol.replace(':','')+';package=com.android.chrome;S.browser_fallback_url='+encodeURIComponent(l.href)+';end';return true}
addEventListener('pageshow',function(){document.documentElement.classList.remove('bye')});

/* الترويسة الزجاجية بعد النزول */
var root=document.documentElement,scr=function(){root.classList.toggle('scr',scrollY>10)};
addEventListener('scroll',scr,{passive:true});addEventListener('pageshow',scr);scr();
/* قائمة الجوال: تُغلق بالضغط خارجها أو Esc */
function menu(on){var b=document.querySelector('.mb');if(b&&(b.getAttribute('aria-expanded')==='true')!==on){b.setAttribute('aria-expanded',on)}}
document.addEventListener('click',function(e){var b=e.target.closest('.mb'),c=e.target.closest('#nav a[aria-current]');
 if(c&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){e.preventDefault();scrollTo({top:0})}
 menu(!!b&&b.getAttribute('aria-expanded')!=='true')});
document.addEventListener('keydown',function(e){var b=document.querySelector('.mb');if(e.key==='Escape'&&b&&b.getAttribute('aria-expanded')==='true'){menu(false);b.focus()}});
addEventListener('pageshow',function(){menu(false)});
/* نافذة قناتي يوتيوب: تُغلق بالضغط خارجها أو Esc. وبلا جافاسكربت تفتح الأيقونة القناة الأولى */
function yt(on){var p=document.getElementById('ytp');if(!p||p.hidden!==on)return;p.hidden=!on;p.previousElementSibling.setAttribute('aria-expanded',on);
 if(on){p.style.setProperty('--x','0px');var r=p.getBoundingClientRect(),w=root.clientWidth;p.style.setProperty('--x',(r.left<8?8-r.left:r.right>w-8?w-8-r.right:0)+'px')}}
document.addEventListener('click',function(e){var b=e.target.closest('.ytb>.i');
 if(b){if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();yt(b.nextElementSibling.hidden)}else if(!e.target.closest('.pop'))yt(false)});
document.addEventListener('keydown',function(e){var b=e.target.closest&&e.target.closest('.ytb>.i');
 if(b&&e.key===' '){e.preventDefault();yt(b.nextElementSibling.hidden)}
 if(e.key==='Escape'){var p=document.getElementById('ytp');if(p&&!p.hidden){yt(false);p.previousElementSibling.focus()}}});
addEventListener('blur',function(){yt(false)});

/* تُستدعى مرة بعد اكتمال الصفحة. الصور التي فشلت قبل تشغيل هذا الملف تُعالج هنا */
S.start=function(d){D=d;[].forEach.call(document.images,function(m){if(m.complete&&!m.naturalWidth&&m.getAttribute('src'))broken(m)});sync()};
if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js').catch(function(){});
})();
