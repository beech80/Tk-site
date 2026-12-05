  /* ===== coffee: order at the cart, carry it, sip it =====
     No payment: the site takes no money, so ordering is free and no prices are shown. */
  var COF={has:false,kind:'',sips:0,max:6,cup:null,steam:[],sipT:0,t:0,cart:{x:-8.15,z:-40.1}};
  var COF_MENU=[['Espresso','Short and strong'],['Americano','Espresso and hot water'],['Latte','Espresso and steamed milk'],['Cappuccino','Espresso, milk and foam'],['Hot chocolate','Rich and warm'],['Tea','Black tea, steeped']];
  function cofCup(){
    var g=new T.Group(),paper=new T.MeshStandardMaterial({color:0xf2eee6,roughness:.7}),sleeve=new T.MeshStandardMaterial({color:0x6E42A3,roughness:.6}),lid=new T.MeshStandardMaterial({color:0x1b1a1f,roughness:.45});
    var body=new T.Mesh(new T.CylinderGeometry(.042,.032,.12,28,1,true),paper);body.position.y=.06;g.add(body);
    var base=new T.Mesh(new T.CircleGeometry(.032,24),paper);base.rotation.x=Math.PI/2;g.add(base);
    var sl=new T.Mesh(new T.CylinderGeometry(.0425,.037,.05,28,1,true),sleeve);sl.position.y=.055;g.add(sl);
    var ld=new T.Mesh(new T.CylinderGeometry(.045,.044,.014,28),lid);ld.position.y=.126;g.add(ld);
    var tp=new T.Mesh(new T.CylinderGeometry(.036,.042,.008,28),lid);tp.position.y=.137;g.add(tp);
    /* TESTAMENTS on the sleeve */
    var tx=ctex(512,96,function(x){x.__fit=1;x.__plain=1;x.fillStyle='#fff';x.textAlign='center';x.font='500 52px "Bodoni Moda",serif';sp(x,'TESTAMENTS',256,66,6,'center')});
    var lab=new T.Mesh(new T.CylinderGeometry(.0428,.0375,.03,28,1,true,-.9,1.8),new T.MeshBasicMaterial({map:tx,transparent:true,toneMapped:false}));lab.position.y=.055;g.add(lab);
    for(var i=0;i<3;i++){var s=new T.Sprite(new T.SpriteMaterial({map:GLOW,color:0xffffff,transparent:true,opacity:0,depthWrite:false}));s.scale.set(.05,.05,1);g.add(s);COF.steam.push({s:s,o:i/3})}
    g.traverse(function(o){if(o.isMesh)o.frustumCulled=false});g.visible=false;return g}
  function cofOpen(){
    var h='<span class="lbl kick">The coffee cart</span><h2>Order a coffee</h2><p class="muted" style="margin-bottom:18px">Pick a drink to carry with you through the museum.</p><div class="cofMenu" id="cofMenu"></div>';
    openOv('coffee',h,'narrow');var m=$('cofMenu');
    COF_MENU.forEach(function(it){var b=document.createElement('button');b.type='button';var n=document.createElement('b');n.textContent=it[0];var d=document.createElement('span');d.textContent=it[1];b.appendChild(n);b.appendChild(d);
      b.addEventListener('click',function(){cofServe(it[0])});m.appendChild(b)});
  }
  function cofServe(kind){COF.has=true;COF.kind=kind;COF.sips=0;closeOv();cofChip();toast('Your '+kind.toLowerCase()+' is ready. '+(coarse?'Tap Sip to drink.':'Press C to take a sip.'))}
  function cofSip(){if(!COF.has||COF.sipT>0||mode!=='play')return;COF.sipT=.001}
  function cofChip(){var b=$('bSip');if(b)b.hidden=!COF.has}
  HOOKS.afterBuild.push(function(){
    COF.cup=cofCup();cam.add(COF.cup);if(!cam.parent)scene.add(cam);
    addInter(COF.cart.x,COF.cart.z,null,3.6,'Order','Order a coffee',cofOpen);
    var b=document.createElement('button');b.className='chip';b.id='bSip';b.type='button';b.textContent='Sip';b.title='Take a sip (C)';b.hidden=true;
    b.addEventListener('click',function(){cofSip();canvas.focus({preventScroll:true})});
    if(coarse)$('hud').appendChild(b);else{var tb=document.querySelector('.tbtns');tb.insertBefore(b,tb.firstChild)}
    document.addEventListener('keydown',function(e){if(e.code==='KeyC'&&mode==='play'&&$('ov').hidden&&!/INPUT|TEXTAREA/.test(e.target.tagName))cofSip()});
  });
  HOOKS.frame.push(function(dt){var c=COF.cup;if(!c)return;COF.t+=dt;
    var third=typeof PL!=='undefined'&&PL.tp>.5,guide=typeof PL!=='undefined'&&PL.gT>.05;
    /* in third person the cup rides in the mannequin's right hand */
    var want=third?PL.limbs.ra:cam;if(c.parent!==want){want.add(c)}
    c.visible=COF.has&&!guide;if(!c.visible)return;
    var k=0;if(COF.sipT>0){COF.sipT+=dt/1.6;var s=Math.min(1,COF.sipT);k=Math.sin(Math.PI*s);
      if(COF.sipT>=1){COF.sipT=0;COF.sips++;if(COF.sips>=COF.max){COF.has=false;cofChip();toast('All finished. The cart is always open for another.')}}}
    if(third){var ax=-.95-.9*k;PL.limbs.ra.rotation.x=ax;c.position.set(0,-.62,.02);c.rotation.set(-ax-.25*k*0,0,0);c.scale.setScalar(1.3)}
    else{var nar=innerWidth<innerHeight,bx=nar?-.07:.2,by=nar?-.27:-.2,bz=nar?-.55:-.45,sc=nar?.6:1,sw=S.reduced?0:Math.sin(COF.t*1.7)*.004,
        tx=nar?-.02:-.02,ty=nar?-.17:-.09,tz=bz+(nar?.1:.14);
      c.scale.setScalar(sc);c.position.set(bx+(tx-bx)*k*.85,by+(ty-by)*k+sw,bz+(tz-bz)*k);c.rotation.set(-1.1*k,0,.15*(1-k)-.05)}
    var full=1-COF.sips/COF.max;COF.steam.forEach(function(st){var f=(COF.t*.45+st.o)%1;st.s.position.set(Math.sin((f+st.o)*6)*.012,.15+f*.12,0);st.s.scale.setScalar(.04+f*.06);st.s.material.opacity=(S.reduced?.15:.28)*Math.sin(Math.PI*f)*full})});

  /* safety: a film or video must never keep playing once its window is gone */
  HOOKS.frame.push(function(){if(mode!=='play')return;var f=$('filmVid');if(f&&!f.paused&&$('film').hidden)f.pause();
    if(gate.hidden&&!gv.paused)gv.pause();var sv=$('screenVid');if(sv&&!sv.muted)sv.muted=true});
