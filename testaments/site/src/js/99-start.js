  window.Museum={state:function(){var r=roomAt(P.x,P.z);return {mode:mode,x:P.x,z:P.z,yaw:P.yaw,room:r.id,near:near&&near.label,ov:ovKind}},set:function(x,z,yaw){P.x=x;P.z=z;P.yaw=yaw;P.pitch=0}};
  boot();
  /* dev: quality switch and what one frame costs */
  window.Museum.q=function(q){S.quality=q;quality();resize()};
  window.Museum.fx=function(n){FX.lock=true;FX.level=n;LK.w=0};
  window.Museum.stats=function(){var i=R.info,a=i.autoReset;i.autoReset=false;i.reset();if(HOOKS.render)HOOKS.render();else R.render(scene,cam);var o={calls:i.render.calls,tris:i.render.triangles,tex:i.memory.textures,geo:i.memory.geometries,tier:lookTier(),post:LK.post,pr:R.getPixelRatio(),fx:FX.level};i.autoReset=a;return o};
  window.Museum.ui=function(k,i){closeOv();({product:function(){openProduct(CH[i||0])},chapter:function(){openChapter(CH[i||0])},about:function(){openInfo("faq")},map:openMap,menu:openMenu,contact:openContact,list:openChapterList,reader:function(){openReader()}})[k]()};
  window.Museum.seats=function(){return inter.filter(function(o){return o.verb==='Sit'&&o.ap}).map(function(o){return {label:o.label,x:o.x,z:o.z,ap:o.ap}})};
  window.Museum.seated=function(){return !!(typeof PL!=='undefined'&&PL.seat)};
  window.Museum.aoView=function(on){if(LK.gtao){LK.gtao.output=on?5:0;return true}return LK.gtao};
  window.Museum.dbg=function(){return inter.filter(function(o){return Math.hypot(o.x-P.x,o.z-P.z)<4}).map(function(o){return [o.label,o.off,+o.x.toFixed(2),+o.z.toFixed(2),o.r,o.nx,o.nz,sightClear(P.x,P.z,o.x,o.z)]}).concat([['P',P.x.toFixed(2),P.z.toFixed(2),P.yaw.toFixed(2)]]).concat(cols.filter(function(c){return !c.off&&P.x>c.x1-1&&P.x<c.x2+1&&P.z>c.z1-1&&P.z<c.z2+1}).map(function(c){return ['col',c.x1.toFixed(2),c.x2.toFixed(2),c.z1.toFixed(2),c.z2.toFixed(2)]}))};

  /* after a recovery reload: skip the film and intro, put the visitor back where they were */
  (function(){var rs=null;try{rs=JSON.parse(sessionStorage.getItem('tk.resume')||'null');sessionStorage.removeItem('tk.resume')}catch(e){}
    if(!rs||Date.now()-rs.t>120000)return;
    setTimeout(function(){var b=$('enterBtn');if(b)b.click()},50);
    var done=false;HOOKS.frame.push(function(){if(done)return;var gi=$('goIn');if(mode==='intro'&&gi&&!$('intro').hidden)gi.click();
      if(mode==='play'){done=true;teleport(rs.x,rs.z,rs.yaw,true)}})})();
