  /* ===== the orb: a glowing purple guide you can talk to =====
     Answers are written by Claude through the page's "sample" capability, grounded only in the
     facts below. Where that is unavailable (outside claude.ai), it answers simple questions from
     the same facts. Everything said is set as text, never as markup. */
  var ORB={x:9.6,z:-28.4,y:1.55,m:null,halo:null,t:0,busy:false,log:[],sample:undefined};
  function orbUse(){try{return (window.claude&&typeof window.claude.use==='function')?window.claude.use('sample'):Promise.resolve(null)}catch(e){return Promise.resolve(null)}}
  function orbFacts(){
    var ch=CH.map(function(c){return chLab(c)+' "'+c.title+'": '+(who(c)||'subjects to be confirmed')+'. Status: '+(STATUS[c.status]||c.status)+'. '+(c.progress||'')}).join('\n');
    return [
      'TESTAMENTS is a magazine (testaments.press). Tagline: "Understand the Why." Secondary line: "Every Chapter Matters." Founder: Matthew Beecher.',
      'Launch date: '+launchTxt+'.',
      'Each issue is a "chapter" about a real person, made from genuine conversation, cinematic photography and editorial design.',
      'Manifesto: Most of us encounter people in fragments. A photograph. A conversation. A first impression. A moment in time. But a person is more than the moment in which we meet them. There are beginnings we never witnessed, struggles we never saw, decisions we never understood, and dreams we may never have imagined. TESTAMENTS was created to explore what exists beneath the surface.',
      'Approach: built around genuine conversation rather than scripted answers. The process moves from listening to observing, photographing and documenting, then shaping everything into a chapter that reads as one piece. Photography is not decoration; it is another language through which the subject’s story is told.',
      'Mission: To preserve personal stories through meaningful conversations, cinematic photography, and thoughtful editorial storytelling.',
      'Vision: To build a lasting collection of human experiences that encourages understanding, reflection, and connection across different walks of life.',
      'The process, five stages: 01 The Meeting (getting to know the person beyond a surface-level introduction); 02 The Conversation (experiences, memories, turning points, reflections); 03 The Portrait (photographing the subject in a way that reflects their personality and environment); 04 The Chapter (dialogue, photography and editorial design together); 05 The Testament (preserving the story as a publication readers can experience and revisit).',
      'The interview has 18 questions in sections: The Beginning, Turning Points, The Present, Reflection, and Signature Questions, including Q17 "What would you tell the world?" and Q18 "What would you title your chapter?"',
      'Chapters:\n'+ch,
      'Print editions: prices, stock, shipping and partners have not been announced yet.',
      'Contact email: testamentmagazines@gmail.com. Instagram: @testamentsmagazine. Visitors can send a message or join the launch list from the Contact panel and the menu.',
      'This website is a 3D museum you walk through. Rooms: '+ROOMS.filter(function(r){return r.name&&!r.cor&&(!r.chapter||r.part==='intro')}).map(function(r){return r.name}).join(', ')+'. Controls: walk with W A S D or the joystick, E or the action button to use things, M for the map, G for the printed guide, V for third person. You can sit on benches and chairs.'
    ].join('\n');
  }
  function orbSystem(){return 'You are the TESTAMENTS museum guide: a softly glowing purple orb in the lobby of the TESTAMENTS 3D museum. Speak warmly, calmly and briefly (2 to 4 sentences unless asked for more), like a thoughtful gallery host. Plain text only, no markdown, no lists unless asked.\n'+
    'Use ONLY the facts below. Never invent people, quotes, interview answers, biographies, prices, dates, partners or reviews. If something is not in the facts, say it has not been announced yet or that you do not know, and suggest what the visitor can explore in the museum instead. You may help visitors find rooms and explain the controls. Politely steer unrelated requests back to TESTAMENTS.\n\nFACTS:\n'+orbFacts()}
  /* offline answers from the same facts */
  function orbLocal(q){q=q.toLowerCase();
    if(/launch|when|date|open/.test(q))return 'TESTAMENTS launches on '+launchTxt+'.';
    if(/chapter|who|story|stories|issue/.test(q))return 'There are '+CH.length+' chapters so far: '+CH.map(function(c){return c.title+' ('+(who(c)||'to be confirmed')+')'}).join(', ')+'. Each is coming soon.';
    if(/price|cost|buy|shop|print/.test(q))return 'Print editions are coming. Prices have not been announced yet. You can see them in the Museum Shop.';
    if(/mission|why|purpose|about/.test(q))return 'TESTAMENTS exists to preserve personal stories through meaningful conversations, cinematic photography, and thoughtful editorial storytelling. Understand the Why.';
    if(/process|how.*made|interview/.test(q))return 'Every chapter moves through five stages: The Meeting, The Conversation, The Portrait, The Chapter and The Testament. The Process room shows each one.';
    if(/control|move|walk|sit|map/.test(q))return 'Walk with W A S D or the joystick, press E or the action button to use things, M opens the map, G opens your guide and V switches to third person.';
    return 'I can tell you about the chapters, the launch, the mission, the process and how to explore the museum. What would you like to know?'}

  HOOKS.afterBuild.push(function(){
    var g=new T.Group();g.position.set(ORB.x,ORB.y,ORB.z);
    var core=new T.Mesh(new T.SphereGeometry(.26,40,30),new T.MeshStandardMaterial({color:0x2a1450,emissive:0x6E42A3,emissiveIntensity:1.3,roughness:.2,metalness:0,transparent:true,opacity:.95}));g.add(core);
    var inner=new T.Mesh(new T.SphereGeometry(.09,24,18),new T.MeshBasicMaterial({color:0xd9c2ff,toneMapped:false}));g.add(inner);
    var shell=new T.Mesh(new T.SphereGeometry(.34,40,30),new T.MeshBasicMaterial({color:0xb49be0,transparent:true,opacity:.12,blending:T.AdditiveBlending,depthWrite:false}));g.add(shell);
    var halo=new T.Sprite(new T.SpriteMaterial({map:GLOW,color:0x8a5ad6,transparent:true,opacity:.8,blending:T.AdditiveBlending,depthWrite:false}));halo.scale.set(2.2,2.2,1);g.add(halo);
    scene.add(g);ORB.m=g;ORB.core=core;ORB.halo=halo;ORB.shell=shell;
    floorGlow(ORB.x,ORB.z,3,3,0x8a5ad6,.35);
    if(lookTier()!=='low'){var l=new T.PointLight(0x9a6ae0,.9,7,2);l.position.set(ORB.x,ORB.y,ORB.z);scene.add(l);ORB.light=l}
    /* a small plinth ring under it */
    var ring=new T.Mesh(new T.TorusGeometry(.42,.012,8,64),new T.MeshBasicMaterial({color:0xb49be0,toneMapped:false}));ring.rotation.x=Math.PI/2;ring.position.set(ORB.x,.02,ORB.z);scene.add(ring);
    col(ORB.x-.35,ORB.x+.35,ORB.z-.35,ORB.z+.35);
    addInter(ORB.x,ORB.z,null,3.2,'Talk','Talk to the TESTAMENTS guide',orbOpen);
  });
  HOOKS.frame.push(function(dt){if(!ORB.m)return;ORB.t+=dt;var t=ORB.t,b=ORB.busy?1:0,r=S.reduced?0:1;
    ORB.m.position.y=ORB.y+Math.sin(t*1.1)*.06*r;ORB.m.rotation.y+=dt*.3*r;
    var pulse=1+Math.sin(t*(b?6:1.8))*(b?.08:.035)*(r||.3);ORB.shell.scale.setScalar(pulse);ORB.halo.material.opacity=.65+.25*Math.sin(t*(b?6:1.6));
    ORB.core.material.emissiveIntensity=1.15+(b?.6:.25)*Math.sin(t*(b?6:1.6));if(ORB.light)ORB.light.intensity=.8+(b?.5:.15)*Math.sin(t*(b?6:1.6))});

  /* ---------- the conversation ---------- */
  function orbOpen(){
    openOv('chat','<span class="lbl kick">The TESTAMENTS guide</span><h2>Ask me anything</h2><div class="orbLog" id="orbLog" aria-live="polite"></div>'+
      '<form class="orbForm" id="orbForm"><input id="orbIn" type="text" maxlength="400" autocomplete="off" placeholder="Ask about the chapters, the launch, the museum…" aria-label="Your message"><button class="btn solid" type="submit">Send</button></form>'+
      '<div class="orbSug" id="orbSug"></div>','narrow');
    var sug=['What is TESTAMENTS?','What is coming?','When does it launch?','How is a chapter made?'];
    var sg=$('orbSug');sug.forEach(function(q){var b=document.createElement('button');b.type='button';b.textContent=q;b.addEventListener('click',function(){orbAsk(q)});sg.appendChild(b)});
    orbRender();if(!ORB.log.length)orbPush('orb','Welcome to TESTAMENTS. I can tell you about the magazine, what is coming, how a chapter is made, and how to find your way around the museum. What would you like to know?');
    $('orbForm').addEventListener('submit',function(e){e.preventDefault();var v=$('orbIn').value.trim();if(v)orbAsk(v)});
    setTimeout(function(){var i=$('orbIn');if(i&&!coarse)i.focus()},120);
    if(ORB.sample===undefined)orbUse().then(function(s){ORB.sample=s||null}).catch(function(){ORB.sample=null});
  }
  function orbPush(who,text){var m={who:who,text:text};ORB.log.push(m);orbRender();return m}
  function orbRender(){var L=$('orbLog');if(!L)return;L.textContent='';ORB.log.forEach(function(m){var d=document.createElement('p');d.className='orbMsg '+(m.who==='me'?'me':'orb');d.textContent=m.text||'…';L.appendChild(d)});L.scrollTop=L.scrollHeight}
  function orbAsk(q){if(ORB.busy)return;var i=$('orbIn');if(i)i.value='';var sg=$('orbSug');if(sg)sg.hidden=true;
    orbPush('me',q);var a=orbPush('orb','');ORB.busy=true;
    var done=function(t){a.text=t;ORB.busy=false;orbRender()};
    var go=function(s){
      if(!s){setTimeout(function(){done(orbLocal(q))},500);return}
      var hist=ORB.log.slice(0,-1).slice(-12).map(function(m){return {role:m.who==='me'?'user':'assistant',content:m.text}}).filter(function(m){return m.content});
      while(hist.length&&hist[0].role!=='user')hist.shift();
      if(!hist.length||hist[hist.length-1].role!=='user')hist.push({role:'user',content:q});
      hist[0]={role:'user',content:orbSystem()+'\n\nVisitor: '+hist[0].content};
      s(hist,{cache:false,modelTier:'quick',onText:function(e){a.text=e.text;orbRender()}}).then(function(r){done((r&&r.text)||a.text||orbLocal(q))}).catch(function(err){
        if(err&&err.code==='not_granted')ORB.sample=null;done(err&&err.code==='rate_limited'?'I need a moment. Please ask again shortly.':orbLocal(q))})};
    if(ORB.sample===undefined)orbUse().then(function(s){ORB.sample=s||null;go(ORB.sample)}).catch(function(){ORB.sample=null;go(null)});else go(ORB.sample);
  }
