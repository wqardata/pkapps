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
function bPlay(o){return'<a class="b play y" href="'+T(o.url)+'" data-r="'+T(o.id)+'" data-f="'+(o.app?'home':'store')+'" aria-label="تشغيل '+T(o.name)+'">'+I.play+'<span>تشغيل</span></a>'}
function bWin(o,l,cls){return'<a class="b sec w'+(l?'':' ic')+(cls?' '+cls:'')+'" data-w="'+(o.app?'a':'g')+'" href="'+T(o.url)+'" target="_blank" rel="noopener" title="فتح في نافذة أخرى" aria-label="فتح '+T(o.name)+' في نافذة أخرى">'+I.win+(l?'<span>فتح في نافذة أخرى</span>':'')+'</a>'}
return{I:I,T:T,tc:tc,art:art,face:face,bPlay:bPlay,bWin:bWin}})();
if(typeof module!=='undefined')module.exports=S;

/* D: بيانات الصفحة {games,apps}، تضعها الصفحة قبل استدعاء S.start */
if(typeof document!=='undefined')(function(){
var D={games:[],apps:[]},T=S.T,I=S.I,UA=navigator.userAgent||'',
 IOS=/iphone|ipad|ipod/i.test(UA)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),
 MOB=/Android|Mobile/i.test(UA)||IOS,
 INAPP=/FBAN|FBAV|Instagram|Line\/|MicroMessenger|Snapchat|TikTok|Telegram|WhatsApp|; wv\)/i.test(UA),
 standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
S.IOS=IOS;S.INAPP=INAPP;S.standalone=standalone;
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
 var acts='<div class="acts">'+S.bPlay(o)+S.bWin(o,1)+'</div>',ds=o.desc?'<p class="desc">'+T(o.desc)+'</p>':'',h='<button class="sq x" type="button" aria-label="إغلاق">'+I.x+'</button>';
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
 var a=e.target.closest('a[data-r]'),w=e.target.closest('a.w');
 /* تشغيل: على الجوال داخل المتجر (/game) فلا يخرج المستخدم منه، وعلى الحاسوب موقع اللعبة أو التطبيق مباشرة. وقبله تلاشٍ قصير */
 if(a){e.preventDefault();var u=MOB?'/game?id='+encodeURIComponent(a.dataset.r)+'&from='+a.dataset.f:a.href,still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  if(!still){document.documentElement.classList.add('bye')}setTimeout(function(){location.href=u},still?0:450)}
 /* فتح في نافذة أخرى: صفحة ويب عادية خارج المتجر، وهناك يظهر تثبيتها المستقل إن كانت تدعمه.
    أندرويد والمتجر مثبّت: الرابط العادي يُفتح داخل المتجر، لذا نستعمل intent:// لفتحه في Chrome نفسه (مع رابط احتياطي) */
 if(w){if(standalone&&/Android/i.test(UA)&&!INAPP){e.preventDefault();var x=new URL(w.href);
   location.href='intent://'+x.host+x.pathname+x.search+x.hash+'#Intent;scheme='+x.protocol.replace(':','')+';package=com.android.chrome;S.browser_fallback_url='+encodeURIComponent(w.href)+';end'}
  var seen=0;try{seen=localStorage.getItem('pk_tip_win');localStorage.setItem('pk_tip_win','1')}catch(z){}
  if(!seen)toast(w.dataset.w==='a'?'فُتح التطبيق في المتصفح. لتثبيته كتطبيق مستقل اختر «تثبيت التطبيق» من قائمة المتصفح.':'فُتحت اللعبة في المتصفح. لتثبيتها كتطبيق مستقل اختر «تثبيت التطبيق» من قائمة المتصفح.',9000)}});
addEventListener('pageshow',function(){document.documentElement.classList.remove('bye')});

/* تُستدعى مرة بعد اكتمال الصفحة. الصور التي فشلت قبل تشغيل هذا الملف تُعالج هنا */
S.start=function(d){D=d;[].forEach.call(document.images,function(m){if(m.complete&&!m.naturalWidth&&m.getAttribute('src'))broken(m)});sync()};
if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js').catch(function(){});
})();
