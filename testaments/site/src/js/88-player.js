  /* ===== sit, third-person view, and a guide in your hands =====
     Sit: chairs and sofas offer "Sit" (E / tap). Any movement stands you up.
     View: V (or the View chip) switches between first and third person; the visitor is a quiet
           gallery mannequin. Guide: G (or the Guide chip) raises a printed museum guide;
           N or a tap on it turns the page. All copy comes from SITE / CHAPTERS / ROOMS. */
  var PL={seat:null,camT:EYE,third:false,tp:0,av:null,limbs:null,guide:null,gOpen:false,gT:0,page:0,pages:[],swing:0};
  var PL_SEATS={mid_century_lounge_chair:1,sofa_03:1,modern_arm_chair_01:1};

  /* ---------- sitting ---------- */
  function plSeat(q){if(!q.c){for(var i=0;i<cols.length;i++){var c=cols[i];if(q.x>c.x1&&q.x<c.x2&&q.z>c.z1&&q.z<c.z2){q.c=c;break}}}
    PL.seat=q;if(q.c)q.c.off=true;PL.offd=inter.filter(function(o){return !o.off&&o!==PL.standI});PL.offd.forEach(function(o){o.off=true});if(PL.standI)PL.standI.off=false;P.vx=P.vz=0;auto=null;P.yaw=q.yaw;P.pitch=-.05;toast(coarse?'Move the joystick to stand up.':'Press W A S D or E to stand up.')}
  function plSit(p){plSeat({x:p[1]+Math.sin(p[3])*.12,z:p[2]+Math.cos(p[3])*.12,yaw:p[3]+Math.PI,c:p.col,h:0})}
  function plStand(){var s=PL.seat;if(!s)return;PL.seat=null;(PL.offd||[]).forEach(function(o){o.off=false});PL.offd=null;if(PL.standI)PL.standI.off=true;
    if(s.cin){P.x=s.x;P.z=-46.5;P.yaw=0}else{P.x=s.x-Math.sin(s.yaw)*.95;P.z=s.z-Math.cos(s.yaw)*.95}if(s.c)setTimeout(function(){s.c.off=false},400)}
  /* benches: sit at the spot nearest you, facing away from the bench on your side (or a fixed way, e.g. the screen) */
  function plBench(b){var cx=(b.x1+b.x2)/2,cz=(b.z1+b.z2)/2,alongX=(b.x2-b.x1)>=(b.z2-b.z1),len=alongX?b.x2-b.x1:b.z2-b.z1;
    var bo=addInter(cx,cz,null,len/2+1.3,'Sit','Sit on the bench',function(){if(PL.seat){plStand();return}
      var x,z,yaw;if(alongX){x=Math.max(b.x1+.35,Math.min(b.x2-.35,P.x));var sd=b.face!=null?0:(P.z>cz?1:-1);z=cz+sd*.08;yaw=b.face!=null?b.face:(sd>0?0:Math.PI)}
      else{z=Math.max(b.z1+.35,Math.min(b.z2-.35,P.z));var sx=P.x>cx?1:-1;x=cx+sx*.08;yaw=b.face!=null?b.face:(sx>0?-Math.PI/2:Math.PI/2)}
      /* yaw 0 looks toward -z; to face +z we turn around */
      if(b.face==null&&alongX)yaw=sd>0?Math.PI:0;
      plSeat({x:x,z:z,yaw:yaw,h:b.h||0})});
    bo.ap=alongX?[cx,cz+(b.z2-b.z1)/2+.6,0]:[cx+(b.x2-b.x1)/2+.6,cz,Math.PI/2]}
  HOOKS.afterBuild.push(function(){
    PROPS.forEach(function(p){if(!PL_SEATS[p[0]])return;
      var o=addInter(p[1],p[2],null,1.9,'Sit','Sit down',function(){if(PL.seat)plStand();else plSit(p)});p.inter=o;o.ap=[p[1]+Math.sin(p[3])*1.1,p[2]+Math.cos(p[3])*1.1,p[3]]});
    var B=[];scene.updateMatrixWorld(true);
    scene.traverse(function(o){if(o.isMesh&&o.material===MAT.bench){var bb=new T.Box3().setFromObject(o);if(bb.max.y<.7)B.push({x1:bb.min.x,x2:bb.max.x,z1:bb.min.z,z2:bb.max.z})}});
    [-1,1].forEach(function(s){B.push({x1:s*7.8-.35,x2:s*7.8+.35,z1:-21.5,z2:-18.5});[17,25].forEach(function(z){B.push({x1:s*12.6-.3,x2:s*12.6+.3,z1:z-1.2,z2:z+1.2})})});
    /* every cinema row, from the side aisles: sit in the end seat, facing the screen */
    [{z:-52.6,y:0,n:'front'},{z:-50.4,y:.2,n:'middle'},{z:-48.2,y:.4,n:'back'}].forEach(function(r){[-1,1].forEach(function(sd){
      var ax=-17.25+sd*(4.35+.75),seatX=-17.25+sd*(4.1-.45);
      var o=addInter(ax,r.z,null,1.6,'Sit','Sit in the '+r.n+' row',function(){if(PL.seat){plStand();return}plSeat({x:seatX,z:r.z,yaw:Math.atan2(seatX+17.25,r.z+57.7),h:r.y,cin:1})});
      o.ap=[ax+sd*.6,r.z,sd>0?Math.PI/2:-Math.PI/2]})});
    addInter(-17.25,-46.3,null,1.25,'Sit','Take a seat in the cinema',function(){if(PL.seat){plStand();return}plSeat({x:Math.max(-20.5,Math.min(-14,P.x)),z:-50.4,yaw:0,h:.2,cin:1})});
    B.forEach(plBench);
    /* single chairs: the reading-table chairs and the Process installation chairs (front = local +z) */
    var CHS=[];[-1,1].forEach(function(sd){[-.8,.8].forEach(function(dz){CHS.push({x:-21.2+sd*.995,z:-42.9+dz,ry:sd>0?-Math.PI/2:Math.PI/2})})});
    scene.traverse(function(o){var g=o.geometry&&o.geometry.parameters;if(o.isMesh&&g&&g.width===.45&&g.height===.06&&g.depth===.43&&o.parent&&o.parent!==scene){var v=new T.Vector3();o.parent.getWorldPosition(v);CHS.push({x:v.x,z:v.z,ry:o.parent.rotation.y})}});
    CHS.forEach(function(c){var fx=Math.sin(c.ry),fz=Math.cos(c.ry),o=addInter(c.x,c.z,null,1.5,'Sit','Sit down',function(){if(PL.seat){plStand();return}plSeat({x:c.x,z:c.z,yaw:c.ry+Math.PI,h:0})});
      o.ap=[c.x+fx*.9,c.z+fz*.9,Math.atan2(fx,fz)]});
    PL.standI=addInter(0,0,null,3,'Stand','Stand up',function(){plStand()});PL.standI.off=true;
  });

  /* ---------- the mannequin ---------- */
  function plAvatar(){
    /* a gallery mannequin: lathed, softly faceted shell, matte charcoal, a thin violet seam at the joints.
       Pivots: hips / knees / shoulders / elbows; PL.limbs.ra is the right shoulder (hand ~.62 below it). */
    var g=new T.Group(),m=new T.MeshStandardMaterial({color:0x2b2a30,roughness:.62,metalness:.05}),
        j=new T.MeshStandardMaterial({color:0x3e2d5c,roughness:.55,metalness:.1,emissive:0x2a1650,emissiveIntensity:.18}),
        lo=coarse?14:28;
    function lathe(pts,mat,par,y,sz){var v=pts.map(function(p){return new T.Vector2(p[0],p[1])});
      var o=new T.Mesh(new T.LatheGeometry(v,lo),mat||m);o.position.y=y||0;if(sz)o.scale.z=sz;(par||g).add(o);return o}
    function ball(r,mat,par,x,y,z){var o=new T.Mesh(new T.SphereGeometry(r,lo,Math.max(8,lo/2)),mat||m);o.position.set(x||0,y||0,z||0);par.add(o);return o}
    function piv(par,x,y,z){var p=new T.Group();p.position.set(x,y,z||0);par.add(p);return p}
    /* tapered segment hanging down from its pivot: radius r0 at top to r1 at len, rounded ends */
    function seg(par,len,r0,r1,sz){var n=8,pts=[[0,0]];for(var i=0;i<=n;i++){var t=i/n,r=r0+(r1-r0)*t,b=Math.sin(Math.PI*t)*.12*(r0+r1)/2;
        var e=t<.08?Math.sqrt(t/.08):t>.92?Math.sqrt((1-t)/.08):1;pts.push([(r+b)*(.35+.65*e),-len*t])}pts.push([0,-len]);
      return lathe(pts.reverse().map(function(p){return p}),m,par,0,sz)}
    var HIP=.93,pel=piv(g,0,HIP,0);PL.pel=pel;
    /* pelvis + abdomen + chest in one lathe profile (y relative to hip line) */
    lathe([[0,-.1],[.1,-.09],[.155,-.04],[.165,.04],[.14,.16],[.13,.24],[.15,.34],[.18,.44],[.19,.5],[.17,.56],[.1,.6],[.055,.62],[0,.62]],m,pel,0,.66);
    lathe([[.142,.235],[.146,.25],[.142,.265]].map(function(p){return[p[0]*1.01,p[1]]}),j,pel,0,.68);   /* violet waist seam */
    var neck=piv(pel,0,.6,0);lathe([[0,0],[.05,0],[.044,.07],[.046,.12],[0,.12]],m,neck);
    var head=piv(neck,0,.12,.01);PL.head=head;
    lathe([[0,-.02],[.045,-.01],[.075,.04],[.092,.11],[.095,.17],[.085,.23],[.055,.27],[0,.285]],m,head,0,1.12).rotation.x=-.08;
    /* shoulders: a soft yoke ball, then upper arm, elbow, forearm, hand */
    function arm(sd){var sh=piv(pel,sd*.205,.5,0);ball(.052,j,sh);seg(sh,.29,.048,.036);
      var el=piv(sh,0,-.29,0);ball(.037,j,el);seg(el,.26,.036,.027);
      var hd=piv(el,0,-.26,0);lathe([[0,0],[.028,-.01],[.034,-.05],[.026,-.085],[0,-.095]],m,hd,0,.55);sh.el=el;return sh}
    function leg(sd){var hp=piv(pel,sd*.09,-.02,0);ball(.07,m,hp);seg(hp,.44,.078,.05);
      var kn=piv(hp,0,-.44,0);ball(.05,j,kn);seg(kn,.43,.05,.032);
      var an=piv(kn,0,-.43,0);ball(.033,m,an);var ft=lathe([[0,0],[.035,.01],[.04,.06],[.03,.15],[0,.17]],m,an,-.04,.0);ft.rotation.x=Math.PI/2;ft.scale.set(1,1,.6);ft.position.set(0,-.04,-.03);
      hp.kn=kn;hp.an=an;return hp}
    PL.limbs={la:arm(-1),ra:arm(1),ll:leg(-1),rl:leg(1)};
    g.traverse(function(o){if(o.isMesh)o.castShadow=false});g.visible=false;scene.add(g);PL.av=g;
  }

  /* ---------- the guide: a six-page printed booklet ---------- */
  var GW=1240,GH=1640,GM=118,INK='#111114',IVORY='#f4f1ea',MUTE='#8b867d',VIO='#6E42A3';
  function gHead(x,dark,n){x.textAlign='left';x.fillStyle=dark?'#8d8a93':MUTE;x.font='500 38px Inter,sans-serif';sp(x,'TESTAMENTS · MUSEUM GUIDE',GM,104,5,'left');
    x.fillStyle=dark?'rgba(255,255,255,.16)':'rgba(17,17,20,.14)';x.fillRect(GM,130,GW-GM*2,2);
    x.textAlign='center';x.fillStyle=dark?'#8d8a93':MUTE;x.font='500 38px Inter,sans-serif';x.fillText(String(n).padStart(2,'0'),GW/2,GH-82)}
  function gTitle(x,k,t,y,dark){x.textAlign='left';x.fillStyle=VIO;x.fillRect(GM,y-160,64,4);
    x.fillStyle=dark?'#b9a6e3':VIO;x.font='600 40px Inter,sans-serif';sp(x,k,GM,y-104,6,'left');
    x.fillStyle=dark?'#fff':INK;x.font='400 140px "Bodoni Moda",serif';x.fillText(t,GM,y+50)}
  function gPaper(x,dark){var g=x.createLinearGradient(0,0,GW,GH);
    if(dark){g.addColorStop(0,'#141318');g.addColorStop(1,'#0b0b0e')}else{g.addColorStop(0,'#f7f4ee');g.addColorStop(1,'#efebe2')}
    x.fillStyle=g;x.fillRect(0,0,GW,GH)}
  function plPages(){
    var P_=[];
    /* 1  cover */
    P_.push(function(x){gPaper(x,1);x.strokeStyle='rgba(255,255,255,.18)';x.lineWidth=2;x.strokeRect(64,64,GW-128,GH-128);
      x.textAlign='center';x.fillStyle='#fff';x.font='500 165px "Bodoni Moda",serif';sp(x,'TESTAMENTS',GW/2,GH*.38,20,'center');
      x.fillStyle=VIO;x.fillRect(GW/2-50,GH*.43,100,4);
      x.textAlign='center';x.fillStyle='#e9e6f2';x.font='italic 400 95px "Bodoni Moda",serif';x.fillText('Understand the Why.',GW/2,GH*.52);
      x.fillStyle='#b9a6e3';x.font='600 42px Inter,sans-serif';sp(x,'MUSEUM GUIDE',GW/2,GH*.8,10,'center');
      x.fillStyle='#8d8a93';x.font='500 38px Inter,sans-serif';sp(x,'TESTAMENTS.PRESS',GW/2,GH*.86,8,'center')});
    /* 2  welcome + contents */
    P_.push(function(x){gPaper(x,0);gHead(x,0,2);gTitle(x,'WELCOME','Inside',380,0);
      x.textAlign='left';x.fillStyle='#3b3832';x.font='italic 400 72px "Bodoni Moda",serif';
      x.fillText('Every person carries a story.',GM,560);x.fillText('Every chapter reveals a journey.',GM,636);
      var items=[['The Chapters','03'],['The Rooms','04'],['How to explore','05'],['Visit','06']];
      items.forEach(function(it,i){var y=860+i*150;x.fillStyle='rgba(17,17,20,.12)';x.fillRect(GM,y+42,GW-GM*2,2);
        x.textAlign='left';x.fillStyle=INK;x.font='400 82px "Bodoni Moda",serif';x.fillText(it[0],GM,y);
        x.textAlign='right';x.fillStyle=VIO;x.font='600 45px Inter,sans-serif';x.fillText(it[1],GW-GM,y)})});
    /* 3  chapters */
    P_.push(function(x){gPaper(x,0);gHead(x,0,3);gTitle(x,'NOW SHOWING','The Chapters',380,0);
      CH.forEach(function(c,i){var y=600+i*300;x.textAlign='left';
        x.fillStyle=MUTE;x.font='600 40px Inter,sans-serif';sp(x,'CHAPTER '+c.num,GM,y,6,'left');
        x.textAlign='right';x.fillStyle=VIO;x.font='600 35px Inter,sans-serif';sp(x,(STATUS[c.status]||'').toUpperCase(),GW-GM,y,5,'right');
        x.textAlign='left';x.fillStyle=INK;x.font='400 125px "Bodoni Moda",serif';x.fillText(c.title,GM,y+128);
        x.fillStyle='#4a463f';x.font='italic 400 62px "Bodoni Moda",serif';x.fillText(who(c),GM,y+196);
        if(i<CH.length-1){x.fillStyle='rgba(17,17,20,.12)';x.fillRect(GM,y+230,GW-GM*2,2)}})});
    /* 4  rooms */
    P_.push(function(x){gPaper(x,0);gHead(x,0,4);gTitle(x,'THE BUILDING','The Rooms',380,0);
      var main=ROOMS.filter(function(r){return r.name&&!r.cor&&!r.chapter&&r.id!=='vestibule'}).map(function(r){return r.name}),
          ch=CH.map(function(c){return 'Chapter '+c.num+' · '+c.title});
      function list(lbl,arr,y){x.textAlign='left';x.fillStyle=MUTE;x.font='600 38px Inter,sans-serif';sp(x,lbl,GM,y,6,'left');
        arr.forEach(function(n,i){var yy=y+88+i*90;x.fillStyle=INK;x.font='400 75px "Bodoni Moda",serif';x.fillText(n,GM+40,yy);
          x.fillStyle=VIO;x.beginPath();x.arc(GM+10,yy-18,7,0,7);x.fill()});return y+88+arr.length*90}
      var y=list('GALLERIES',main,540);list('CHAPTER WINGS',ch,y+50)});
    /* 5  how to explore (the real controls) */
    P_.push(function(x){gPaper(x,0);gHead(x,0,5);gTitle(x,'GETTING AROUND','How to explore',380,0);
      var rows=coarse?[['Joystick','Walk'],['Drag','Look around'],['Tap','Walk to a spot'],['Action button','Open, sit, read'],['Map','Every room'],['View','First or third person'],['Guide','Open this guide']]
                     :[['W A S D','Walk'],['Mouse','Look around'],['Shift','Walk faster'],['E','Open, sit, read'],['M','Map of every room'],['V','First or third person'],['G  ·  N','Guide  ·  turn the page']];
      rows.forEach(function(r,i){var y=600+i*124;x.textAlign='left';x.fillStyle=INK;x.font='600 50px Inter,sans-serif';x.fillText(r[0],GM,y);
        x.fillStyle='#4a463f';x.font='italic 400 65px "Bodoni Moda",serif';x.fillText(r[1],GM+(coarse?470:400),y);
        x.fillStyle='rgba(17,17,20,.1)';x.fillRect(GM,y+40,GW-GM*2,2)})});
    /* 6  visit */
    P_.push(function(x){gPaper(x,1);gHead(x,1,6);gTitle(x,'VISIT','Opening',380,1);
      x.textAlign='left';x.fillStyle='#fff';x.font='400 120px "Bodoni Moda",serif';x.fillText(launchTxt,GM,640);
      x.fillStyle='#b9a6e3';x.font='italic 400 68px "Bodoni Moda",serif';x.fillText(pre?days+(days===1?' day to go':' days to go'):'Now open',GM,730);
      x.fillStyle='rgba(255,255,255,.16)';x.fillRect(GM,860,GW-GM*2,2);
      x.fillStyle='#d9d6df';x.font='500 55px Inter,sans-serif';x.fillText('testaments.press',GM,960);
      x.textAlign='center';x.fillStyle='#fff';x.font='400 88px "Bodoni Moda",serif';sp(x,'EVERY CHAPTER',GW/2,GH*.78,10,'center');sp(x,'MATTERS.',GW/2,GH*.78+92,10,'center')});
    var maxA=R.capabilities.getMaxAnisotropy();
    return P_.map(function(fn){var t=ctex(GW,GH,function(x){x.__fit=1;x.__plain=1;fn(x)});t.anisotropy=maxA;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t});
  }
  function plGuide(){
    PL.pages=plPages();var g=new T.Group(),W=.2,H=W*GH/GW;PL.gw=W;
    function mat(t){return new T.MeshBasicMaterial({map:t,toneMapped:false,fog:false,depthTest:false,transparent:true})}
    /* cover board + soft shadow under the booklet */
    var sh=new T.Mesh(new T.PlaneGeometry(W*2.5,H*1.3),new T.MeshBasicMaterial({map:GLOW,color:0x000000,transparent:true,opacity:.55,depthTest:false,fog:false}));sh.position.set(0,-.012,-.012);g.add(sh);
    var board=new T.Mesh(new T.PlaneGeometry(W*2+.012,H+.012),new T.MeshBasicMaterial({color:0x0c0c0f,depthTest:false,fog:false}));board.position.z=-.006;g.add(board);
    /* pages tilt gently toward the spine like an open book */
    function page(side){var piv=new T.Group();piv.rotation.y=side*-.1;var m=new T.Mesh(new T.PlaneGeometry(W,H),mat(null));m.position.x=side*W/2;piv.add(m);g.add(piv);return m}
    PL.pl=page(-1);PL.pr=page(1);
    /* gutter shading along the fold */
    var gut=ctex(256,8,function(x){var gr=x.createLinearGradient(0,0,256,0);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(.42,'rgba(0,0,0,.22)');gr.addColorStop(.5,'rgba(0,0,0,.38)');gr.addColorStop(.58,'rgba(0,0,0,.22)');gr.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gr;x.fillRect(0,0,256,8)});
    var gm=new T.Mesh(new T.PlaneGeometry(W*.34,H),new T.MeshBasicMaterial({map:gut,transparent:true,depthTest:false,fog:false}));gm.position.z=.002;g.add(gm);
    /* the turning leaf: front = old right page, back = new left page */
    var leaf=new T.Group();g.add(leaf);PL.leaf=leaf;
    PL.lf=new T.Mesh(new T.PlaneGeometry(W,H),mat(null));PL.lf.position.x=W/2;PL.lf.position.z=.004;leaf.add(PL.lf);
    PL.lb=new T.Mesh(new T.PlaneGeometry(W,H),mat(null));PL.lb.position.x=W/2;PL.lb.rotation.y=Math.PI;PL.lb.position.z=.004;leaf.add(PL.lb);leaf.visible=false;
    var ro=0;g.traverse(function(o){if(o.isMesh)o.renderOrder=990+(ro++)});PL.lf.renderOrder=PL.lb.renderOrder=1200;gm.renderOrder=1100;
    g.visible=false;cam.add(g);if(!cam.parent)scene.add(cam);PL.guide=g;PL.flip=0;plSpread();
  }
  function plSpread(){var n=PL.pages.length,a=(PL.page*2)%n;PL.pl.material.map=PL.pages[a];PL.pr.material.map=PL.pages[(a+1)%n];PL.pl.material.needsUpdate=PL.pr.material.needsUpdate=true}
  function plGuideToggle(){PL.gOpen=!PL.gOpen;if(PL.gOpen&&PL.third)plView();if(PL.gOpen&&!PL.hinted){PL.hinted=1;toast(coarse?'Tap the guide to turn the page.':'Press N or click to turn the page. G closes the guide.')}}
  function plTurn(){if(!PL.gOpen||PL.flip>0)return;var n=PL.pages.length,spreads=n/2,a=(PL.page*2)%n,next=(PL.page+1)%spreads,b=next*2;
    PL.lf.material.map=PL.pages[a+1];PL.lb.material.map=PL.pages[b];PL.lf.material.needsUpdate=PL.lb.material.needsUpdate=true;
    PL.pr.material.map=PL.pages[b+1];PL.pr.material.needsUpdate=true;PL.page=next;PL.flip=S.reduced?.999:.001;PL.leaf.visible=true;audClick()}
  function plView(){PL.third=!PL.third;if(PL.third)PL.gOpen=false;var b=$('bView');if(b)b.setAttribute('aria-pressed',String(PL.third))}

  /* ---------- HUD chips + keys ---------- */
  HOOKS.afterBuild.push(function(){
    plAvatar();plGuide();
    var tb=document.querySelector('.tbtns');if(tb){
      var gb=document.createElement('button');gb.className='chip';gb.id='bGuide';gb.type='button';gb.textContent='Guide';gb.title='Guide (G)';
      var vb=document.createElement('button');vb.className='chip';vb.id='bView';vb.type='button';vb.textContent='View';vb.title='Camera view (V)';
      if(coarse){$('hud').appendChild(gb);$('hud').appendChild(vb)}else{tb.insertBefore(vb,tb.firstChild);tb.insertBefore(gb,tb.firstChild)}
      gb.addEventListener('click',function(){plGuideToggle();canvas.focus({preventScroll:true})});vb.addEventListener('click',function(){plView();canvas.focus({preventScroll:true})})}
    document.addEventListener('keydown',function(e){if(mode!=='play'||!$('ov').hidden||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
      if(e.code==='KeyG')plGuideToggle();else if(e.code==='KeyV')plView();else if(e.code==='KeyN')plTurn()});
    canvas.addEventListener('pointerup',function(e){if(PL.gOpen&&PL.gT>.9&&e.clientY>innerHeight*.35)plTurn()});
  });

  /* ---------- per frame: after the loop has placed the camera ---------- */
  HOOKS.frame.push(function(dt){
    if(!PL.av)return;var play=mode==='play';
    /* seated: hold position, lower the eye; any movement stands up */
    if(PL.seat){var mv=keys.KeyW||keys.KeyA||keys.KeyS||keys.KeyD||keys.ArrowUp||keys.ArrowDown||keys.ArrowLeft||keys.ArrowRight||Math.hypot(joy.x,joy.y)>.3;
      if(mv&&play)plStand();else{P.x=PL.seat.x;P.z=PL.seat.z;P.vx=P.vz=0;PL.standI.x=P.x-Math.sin(P.yaw)*.5;PL.standI.z=P.z-Math.cos(P.yaw)*.5}}
    PL.camT+=((PL.seat?1.12+(PL.seat.h||0):EYE)-PL.camT)*Math.min(1,dt*4);
    var dy=PL.camT-EYE;
    /* third person blend */
    PL.tp+=((PL.third&&mode!=='intro'&&mode!=='anim'?1:0)-PL.tp)*Math.min(1,dt*(S.reduced?20:5));
    var av=PL.av;av.visible=PL.tp>.05;
    if(av.visible){var st=PL.seat,L=PL.limbs,sp2=Math.hypot(P.vx,P.vz);av.position.set(P.x,st?-.46+(st.h||0):0,P.z);av.rotation.y=P.yaw+Math.PI;
      PL.swing+=dt*sp2*2.6;var w=st?0:Math.min(1,sp2/2.5),ph=PL.swing,s=Math.sin(ph),c2=Math.cos(ph),cup=typeof COF!=='undefined'&&COF.has;
      PL.seatK=(PL.seatK||0)+((st?1:0)-(PL.seatK||0))*Math.min(1,dt*6);var q=PL.seatK,br=Math.sin((PL.br=(PL.br||0)+dt)*1.6)*.012;
      /* walk: thigh swing, knee bends on the passing (swing) phase, a little bob and counter-rotation */
      function lg(l,p){var sw=Math.sin(p)*.5*w,kn=Math.max(0,Math.sin(p+1.3))*.85*w+.04;
        l.rotation.x=sw*(1-q)-1.52*q;l.kn.rotation.x=kn*(1-q)+1.5*q;l.an.rotation.x=(-sw*.4-kn*.3)*(1-q)}
      lg(L.ll,ph);lg(L.rl,ph+Math.PI);
      function ar(a,p,hold){a.rotation.x=(-Math.sin(p)*.42*w)*(1-q)-.35*q;a.rotation.z=(a===L.la?-1:1)*(.07-.04*q);a.el.rotation.x=hold?0:-(.18+.3*w*(.5+.5*Math.sin(-p+.4)))*(1-q)-1.0*q}
      ar(L.la,ph+Math.PI);ar(L.ra,ph,cup);
      PL.pel.position.y=.93+(Math.abs(c2)*.035-.02)*w*(1-q)+br*.3;PL.pel.rotation.y=s*.08*w;PL.pel.rotation.x=.04*w-.05*q+br;PL.head.rotation.x=.05*q-br}
    /* camera: lowered when seated; pulled behind the shoulder in third person, never through a wall */
    var k2=1,dist=3.1*PL.tp,hx=Math.sin(P.yaw),hz=Math.cos(P.yaw),ox=hx*dist,oz=hz*dist;
    if(dist>.01){var k=1;for(var t=.25;t<=1.001;t+=.125){var px=P.x+ox*t,pz=P.z+oz*t;for(var i=0;i<cols.length;i++){var c=cols[i];if(!c.off&&px>c.x1-.25&&px<c.x2+.25&&pz>c.z1-.25&&pz<c.z2+.25){k=Math.min(k,t-.15);break}}if(k<1)break}
      k=Math.max(.15,k);k2=k;ox*=k;oz*=k}
    cam.position.x+=ox;cam.position.z+=oz;cam.position.y+=dy+(.55+.5*(1-k2))*PL.tp-Math.max(0,P.pitch)*.0;
    if(PL.tp>.01)cam.rotation.x=P.pitch-(.2+.35*(1-k2))*PL.tp;
    /* the guide rises from below the frame */
    PL.gT+=((PL.gOpen&&play?1:0)-PL.gT)*Math.min(1,dt*(S.reduced?20:7));var gd=PL.guide;gd.visible=PL.gT>.01;
    if(PL.flip>0){PL.flip=Math.min(1,PL.flip+dt*2.4);var fe=PL.flip<.5?2*PL.flip*PL.flip:1-Math.pow(-2*PL.flip+2,2)/2;PL.leaf.rotation.y=-.1*(1-fe)+(-Math.PI+.1)*fe;PL.leaf.position.z=.02*Math.sin(Math.PI*fe);if(PL.flip>=1){PL.flip=0;PL.leaf.visible=false;plSpread()}}
    /* phones: draw at full screen sharpness while the guide is held open */
    var sharp=coarse&&PL.gT>.6;if(sharp!==PL.sharp){PL.sharp=sharp;if(sharp)R.setPixelRatio(Math.min(window.devicePixelRatio||1,3));else quality();HOOKS.resize.forEach(function(f){f(innerWidth,innerHeight)})}
    if(gd.visible){var e=1-Math.pow(1-PL.gT,3),asp=innerWidth/innerHeight,nar=asp<1;gd.position.set(0,-.66+(nar?.67:.55)*e,nar?-.7:-.56);gd.rotation.x=-.55+.49*e;gd.scale.setScalar(nar?1.36:.98)}
  });
