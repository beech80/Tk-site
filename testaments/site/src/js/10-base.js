  var $=function(id){return document.getElementById(id)};
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function store(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}}
  var coarse=window.matchMedia('(pointer: coarse)').matches;
  var CH=CHAPTERS.filter(function(c){return c.status!=='draft'});
  function chLab(c){return c&&SITE.chapterLabels!==false?chLab(c):''}
  function chNum(c){return c&&SITE.chapterLabels!==false?c.num:''}
  function chJoin(c){var l=chLab(c);return l?l+' · '+c.title:c.title}
  function chap(s){return CH.filter(function(c){return c.slug===s})[0]}
  function who(c){return c?(c.subjects.length?c.subjects.join(' & '):(c.subjectsNote||'')):''}
  function photo(id){return PHOTOS.filter(function(p){return p.id===id})[0]}
  function src(id){return 'assets/photos/'+id+'.jpg'}
  var STATUS={'coming-soon':'Coming soon',published:'Published',archived:'Archive'};
  function edState(c){var s=c.edition.state;return s==='available'?(c.edition.stock===0?'Sold out':'Available'):s==='preorder'?'Preorder':s==='sold-out'?'Sold out':'Coming soon'}
  function money(e){return new Intl.NumberFormat('en-US',{style:'currency',currency:e.currency||'USD'}).format(e.price)}

  var launch=new Date(SITE.launchDate+'T00:00:00'),launchTxt=launch.toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'}),days=Math.ceil((launch-new Date())/864e5),pre=days>0;
  $('gateLaunch').textContent=pre?'Launching '+launchTxt:'';$('introLaunch').textContent=pre?'Opening '+launchTxt+' · '+days+(days===1?' day':' days'):'';

  var S={sens:1,speed:1,quality:'auto',reduced:window.matchMedia('(prefers-reduced-motion: reduce)').matches,skipIntro:false,bob:true,smooth:true,invertY:false};
  try{var st=JSON.parse(store('t.museum')||'{}');for(var k in st)S[k]=st[k]}catch(e){}
  function save(){store('t.museum',JSON.stringify(S))}

  /* ---------- film gate ---------- */
  var gate=$('gate'),gv=$('gateVideo'),gateDone=false;
  if(S.reduced){gv.removeAttribute('autoplay');try{gv.pause()}catch(e){}}
  var gateSnd=function(){var b=$('soundBtn');b.setAttribute('aria-pressed',String(!gv.muted));b.textContent=gv.muted?'Sound off':'Sound on'};
  $('soundBtn').addEventListener('click',function(e){e.stopPropagation();gateUserMuted=!gv.muted;gv.muted=!gv.muted;if(!gv.muted)gv.play().catch(function(){});gateSnd()});
  /* sound always on: browsers only allow audible playback after a tap. If this one blocks it, the film waits on
     "Tap to begin" and that first tap starts it from the beginning with sound, so it is never watched silently */
  var gateUserMuted=false;
  (function(){
    var tap=$('gateTap');
    var start=function(e){if(e){e.preventDefault();e.stopPropagation()}tap.hidden=true;gate.classList.remove('waiting');try{gv.currentTime=0}catch(x){}gv.muted=false;var p=gv.play();if(p&&p.catch)p.catch(function(){gv.muted=true;gv.play().catch(function(){})});gateSnd();setTimeout(function(){$('enterBtn').focus()},60)};
    tap.addEventListener('click',start);
    gv.muted=false;var p=gv.play();
    if(p&&p.then)p.then(gateSnd).catch(function(){try{gv.pause();gv.currentTime=0}catch(x){}gv.muted=true;gateSnd();tap.hidden=false;gate.classList.add('waiting');setTimeout(function(){tap.focus()},60)});else gateSnd();
  })();
  $('enterBtn').addEventListener('click',function(){gateDone=true;gate.classList.add('out');setTimeout(function(){try{gv.pause()}catch(e){}gate.hidden=true},S.reduced?0:1100);afterGate()});
  setTimeout(function(){$('enterBtn').focus()},60);
  function replayFilm(){closeOv();gate.hidden=false;gate.classList.remove('out');try{gv.currentTime=0;if(!S.reduced)gv.play().catch(function(){})}catch(e){}pauseFor();setTimeout(function(){$('enterBtn').focus()},60)}

