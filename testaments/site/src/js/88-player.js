  /* ===== sit, third-person view, and a guide in your hands =====
     Sit: chairs and sofas offer "Sit" (E / tap). Any movement stands you up.
     View: V (or the View chip) switches between first and third person; the visitor is a quiet
           gallery mannequin. Guide: G (or the Guide chip) raises a printed museum guide;
           N or a tap on it turns the page. All copy comes from SITE / CHAPTERS / ROOMS. */
  var PL={seat:null,camT:EYE,third:false,tp:0,av:null,limbs:null,guide:null,gOpen:false,gT:0,page:0,pages:[],swing:0};
  var PL_SEATS={mid_century_lounge_chair:1,sofa_03:1,modern_arm_chair_01:1};

  /* ---------- sitting ---------- */
  function plSit(p){var a=p[3]+Math.PI,fx=Math.sin(p[3]),fz=Math.cos(p[3]);
    PL.seat={x:p[1]+fx*.12,z:p[2]+fz*.12,yaw:a,c:p.col};if(p.col)p.col.off=true;
    P.vx=P.vz=0;auto=null;P.yaw=a;P.pitch=-.05;toast(coarse?'Move the joystick to stand up.':'Press W A S D or E to stand up.')}
  function plStand(){var s=PL.seat;if(!s)return;PL.seat=null;
    P.x=s.x-Math.sin(s.yaw)*.95;P.z=s.z-Math.cos(s.yaw)*.95;if(s.c)setTimeout(function(){s.c.off=false},400)}
  HOOKS.afterBuild.push(function(){
    PROPS.forEach(function(p){if(!PL_SEATS[p[0]])return;
      var o=addInter(p[1],p[2],null,1.9,'Sit','Sit down',function(){if(PL.seat)plStand();else plSit(p)});p.inter=o});
  });

  /* ---------- the mannequin ---------- */
  function plAvatar(){
    var g=new T.Group(),m=new T.MeshStandardMaterial({color:0x2a2830,roughness:.38,metalness:.15}),
        j=new T.MeshStandardMaterial({color:0x6e42a3,roughness:.4,emissive:0x2a1650,emissiveIntensity:.6});
    function part(geo,mat,x,y,z,par){var o=new T.Mesh(geo,mat);o.position.set(x,y,z);(par||g).add(o);return o}
    part(new T.SphereGeometry(.13,24,18),m,0,1.62,0);                                   /* head */
    part(new T.CylinderGeometry(.05,.06,.12,12),m,0,1.47,0);                            /* neck */
    var torso=part(new T.CylinderGeometry(.2,.15,.62,18),m,0,1.12,0);torso.scale.z=.62; /* torso */
    part(new T.CylinderGeometry(.16,.17,.16,18),m,0,.78,0).scale.z=.7;                  /* hips */
    part(new T.TorusGeometry(.17,.012,6,32),j,0,.86,0).rotation.x=Math.PI/2;            /* a purple belt line */
    function limb(x,y,len,r){var piv=new T.Group();piv.position.set(x,y,0);g.add(piv);
      part(new T.CylinderGeometry(r,r*.8,len,12),m,0,-len/2,0,piv);part(new T.SphereGeometry(r*1.05,12,10),m,0,0,0,piv);return piv}
    PL.limbs={la:limb(-.26,1.38,.62,.05),ra:limb(.26,1.38,.62,.05),ll:limb(-.1,.74,.74,.075),rl:limb(.1,.74,.74,.075)};
    g.traverse(function(o){if(o.isMesh)o.castShadow=false});g.visible=false;scene.add(g);PL.av=g;
  }

  /* ---------- the guide (a folded printed booklet) ---------- */
  function plPages(){
    var L=[];
    L.push(function(x,w,h){x.fillStyle='#0b0b0d';x.fillRect(0,0,w,h);x.fillStyle='#fff';x.textAlign='center';
      x.font='500 120px "Bodoni Moda",serif';sp(x,'TESTAMENTS',w/2,h*.3,18,'center');
      x.textAlign='center';x.font='italic 400 70px "Bodoni Moda",serif';x.fillText('Understand the Why.',w/2,h*.42);
      x.fillStyle='#6E42A3';x.fillRect(w/2-60,h*.5,120,4);
      x.fillStyle='#d8d4ce';x.font='500 40px Inter,sans-serif';sp(x,'MUSEUM GUIDE',w/2,h*.6,10,'center');
      x.font='400 38px Inter,sans-serif';x.fillStyle='#a9a6a0';sp(x,'EVERY CHAPTER MATTERS.',w/2,h*.88,6,'center')});
    L.push(function(x,w,h){x.fillStyle='#f5f3ef';x.fillRect(0,0,w,h);x.fillStyle='#0b0b0d';x.textAlign='left';
      x.font='500 44px Inter,sans-serif';sp(x,'THE CHAPTERS',90,150,8,'left');x.fillStyle='#6E42A3';x.fillRect(90,180,90,4);
      CH.forEach(function(c,i){var y=330+i*300;x.fillStyle='#8a867f';x.font='500 36px Inter,sans-serif';sp(x,'CHAPTER '+c.num,90,y,6,'left');
        x.textAlign='left';x.fillStyle='#0b0b0d';x.font='400 104px "Bodoni Moda",serif';x.fillText(c.title,90,y+110);
        x.font='italic 400 52px "Bodoni Moda",serif';x.fillStyle='#3a3833';x.fillText(who(c)+' · '+(STATUS[c.status]||''),90,y+180)})});
    L.push(function(x,w,h){x.fillStyle='#f5f3ef';x.fillRect(0,0,w,h);x.fillStyle='#0b0b0d';x.textAlign='left';
      x.font='500 44px Inter,sans-serif';sp(x,'THE ROOMS',90,150,8,'left');x.fillStyle='#6E42A3';x.fillRect(90,180,90,4);
      var names=ROOMS.filter(function(r){return r.name&&!r.cor&&!(r.chapter&&r.part!=='intro')}).map(function(r){return r.name});
      x.textAlign='left';x.font='400 76px "Bodoni Moda",serif';names.forEach(function(n,i){x.fillStyle='#0b0b0d';x.fillText(n,90,320+i*136);x.fillStyle='#d9d5ce';x.fillRect(90,352+i*136,w-180,2)})});
    L.push(function(x,w,h){x.fillStyle='#0b0b0d';x.fillRect(0,0,w,h);x.textAlign='center';x.fillStyle='#d8d4ce';
      x.font='500 40px Inter,sans-serif';sp(x,'VISIT',w/2,240,10,'center');x.fillStyle='#fff';x.textAlign='center';
      x.font='400 96px "Bodoni Moda",serif';x.fillText(launchTxt,w/2,h*.36);
      x.font='italic 400 56px "Bodoni Moda",serif';x.fillStyle='#cfc9ee';x.fillText(pre?'Opening day':'Now open',w/2,h*.44);
      x.textAlign='center';x.fillStyle='#a9a6a0';x.font='400 52px Inter,sans-serif';x.fillText('testaments.press',w/2,h*.62);
      x.fillStyle='#6E42A3';x.fillRect(w/2-60,h*.7,120,4)});
    return L.map(function(fn){return ctex(1200,1600,function(x){fn(x,1200,1600)})});
  }
  function plGuide(){
    PL.pages=plPages();var g=new T.Group(),W=.21,H=.28;
    var back=new T.Mesh(new T.BoxGeometry(W*2+.01,H+.01,.004),new T.MeshBasicMaterial({color:0x0b0b0d}));back.position.z=-.003;g.add(back);
    PL.pl=new T.Mesh(new T.PlaneGeometry(W,H),new T.MeshBasicMaterial({map:PL.pages[0],toneMapped:false}));PL.pl.position.x=-W/2;PL.pl.rotation.y=.09;g.add(PL.pl);
    PL.pr=new T.Mesh(new T.PlaneGeometry(W,H),new T.MeshBasicMaterial({map:PL.pages[1],toneMapped:false}));PL.pr.position.x=W/2;PL.pr.rotation.y=-.09;g.add(PL.pr);
    g.traverse(function(o){if(o.material){o.material.depthTest=false;o.material.fog=false;o.renderOrder=999}});
    g.visible=false;cam.add(g);if(!cam.parent)scene.add(cam);PL.guide=g;
  }
  function plSpread(){var n=PL.pages.length,a=(PL.page*2)%n;PL.pl.material.map=PL.pages[a];PL.pr.material.map=PL.pages[(a+1)%n];PL.pl.material.needsUpdate=PL.pr.material.needsUpdate=true}
  function plGuideToggle(){PL.gOpen=!PL.gOpen;if(PL.gOpen&&PL.third)plView()}
  function plTurn(){if(!PL.gOpen)return;PL.page=(PL.page+1)%Math.ceil(PL.pages.length/2);plSpread();audClick()}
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
      if(mv&&play)plStand();else{P.x=PL.seat.x;P.z=PL.seat.z;P.vx=P.vz=0}}
    PL.camT+=((PL.seat?1.12:EYE)-PL.camT)*Math.min(1,dt*4);
    var dy=PL.camT-EYE;
    /* third person blend */
    PL.tp+=((PL.third&&mode!=='intro'&&mode!=='anim'?1:0)-PL.tp)*Math.min(1,dt*(S.reduced?20:5));
    var av=PL.av;av.visible=PL.tp>.05;
    if(av.visible){av.position.set(P.x,PL.seat?-.38:0,P.z);av.rotation.y=P.yaw+Math.PI;
      var sp2=Math.hypot(P.vx,P.vz);PL.swing+=dt*sp2*2.9;var amp=Math.min(1,sp2/3)*.55,s=Math.sin(PL.swing)*amp,L=PL.limbs;
      if(PL.seat){L.ll.rotation.x=L.rl.rotation.x=-1.45;L.la.rotation.x=L.ra.rotation.x=-.5}else{L.ll.rotation.x=s;L.rl.rotation.x=-s;L.la.rotation.x=-s*.8;L.ra.rotation.x=s*.8}}
    /* camera: lowered when seated; pulled behind the shoulder in third person, never through a wall */
    var k2=1,dist=3.1*PL.tp,hx=Math.sin(P.yaw),hz=Math.cos(P.yaw),ox=hx*dist,oz=hz*dist;
    if(dist>.01){var k=1;for(var t=.25;t<=1.001;t+=.125){var px=P.x+ox*t,pz=P.z+oz*t;for(var i=0;i<cols.length;i++){var c=cols[i];if(!c.off&&px>c.x1-.25&&px<c.x2+.25&&pz>c.z1-.25&&pz<c.z2+.25){k=Math.min(k,t-.15);break}}if(k<1)break}
      k=Math.max(.15,k);k2=k;ox*=k;oz*=k}
    cam.position.x+=ox;cam.position.z+=oz;cam.position.y+=dy+(.55+.5*(1-k2))*PL.tp-Math.max(0,P.pitch)*.0;
    if(PL.tp>.01)cam.rotation.x=P.pitch-(.2+.35*(1-k2))*PL.tp;
    /* the guide rises from below the frame */
    PL.gT+=((PL.gOpen&&play?1:0)-PL.gT)*Math.min(1,dt*(S.reduced?20:7));var gd=PL.guide;gd.visible=PL.gT>.01;
    if(gd.visible){var e=1-Math.pow(1-PL.gT,3),asp=innerWidth/innerHeight,nar=asp<1;gd.position.set(0,-.66+.47*e,nar?-.7:-.56);gd.rotation.x=-.55+.4*e;gd.scale.setScalar(nar?1.1:.82)}
  });
