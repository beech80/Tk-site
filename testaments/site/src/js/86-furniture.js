  /* ===== upholstered furniture, modelled with Sculta (tools/furniture.py) =====
     One small file. Each part is drawn once for all its copies (instancing). Until it arrives,
     or if it cannot load, the simple built-in shapes stay. */
  var FURN={old:{},cine:null,pool:null};
  /* soft, dark pool on the floor under a piece of furniture */
  function furnPool(x,z,w,d,y){
    if(!FURN.pool){var t=ctex(128,128,function(c,W,H){var g=c.createRadialGradient(W/2,H/2,0,W/2,H/2,W/2);g.addColorStop(0,'rgba(0,0,0,.95)');g.addColorStop(.5,'rgba(0,0,0,.62)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,W,H)});t.encoding=T.LinearEncoding;
      FURN.pool={g:new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),m:new T.MeshBasicMaterial({map:t,transparent:true,opacity:.62,depthWrite:false,fog:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4})}}
    var o=new T.Mesh(FURN.pool.g,FURN.pool.m);o.scale.set(w*1.35+.12,1,d*1.35+.12);o.position.set(x,.018+(y||0),z);o.renderOrder=1;scene.add(o)}
  /* velvet and leather: a soft bright edge where the surface turns away */
  function furnCloth(hex,rough,sheen,env){var m=new T.MeshStandardMaterial({color:hex,roughness:rough,envMapIntensity:env});
    m.onBeforeCompile=function(s){s.fragmentShader=s.fragmentShader.replace('#include <aomap_fragment>','#include <aomap_fragment>\nfloat fz=1.0-clamp(dot(normal,normalize(vViewPosition)),0.0,1.0);reflectedLight.directDiffuse*=1.0+'+sheen.toFixed(2)+'*fz*fz;reflectedLight.indirectDiffuse*=1.0+'+sheen.toFixed(2)+'*fz*fz;')};
    m.customProgramCacheKey=function(){return 'furn'+sheen};return m}
  function furnLoad(ld){
    ld.load('assets/models/furniture/furniture.json',function(g){try{furnPlace(g)}catch(e){console.warn('furniture',e)}},undefined,function(){console.warn('furniture: not loaded')})}
  function furnPlace(g){
    var part={};g.scene.updateMatrixWorld(true);
    g.scene.traverse(function(o){if(!o.isMesh)return;var n=o.name;if(!/^(club|chair|cine|bench)_/.test(n)&&o.parent)n=o.parent.name;var q=o.geometry.clone().applyMatrix4(o.matrixWorld);(part[n]=part[n]||[]).push(q)});
    /* list: [x, y, z, facing, length scale] */
    function put(name,mat,list){(part[name]||[]).forEach(function(geo){
      var im=new T.InstancedMesh(geo,mat,list.length),m=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),b=new T.Box3();
      geo.computeBoundingBox();list.forEach(function(p,i){m.compose(new T.Vector3(p[0],p[1],p[2]),q.setFromAxisAngle(up,p[3]||0),new T.Vector3(p[4]||1,1,1));im.setMatrixAt(i,m);b.union(geo.boundingBox.clone().applyMatrix4(m))});
      geo.boundingSphere=b.getBoundingSphere(new T.Sphere());scene.add(im)})}
    function gone(a){(a||[]).forEach(function(o){o.visible=false})}
    var M=libMats(),velvet=furnCloth(0x1c1426,.9,2.2,.4),warm=furnCloth(0x332b24,.9,1.4,.4),leather=furnCloth(0x0f0c0a,.44,.5,.8);
    if(part.club_shell&&FURN.old.club){var cl=[];[-1,1].forEach(function(s){cl.push([-15.8+s*1.15,0,-41.4,-s*Math.PI/2]);furnPool(-15.8+s*1.15,-41.4,.8,.8,0)});
      put('club_shell',velvet,cl);put('club_seat',velvet,cl);put('club_skirt',velvet,cl);put('club_base',M.brass,cl);gone(FURN.old.club)}
    if(part.chair_seat&&FURN.old.chair){var ch=[];[-1,1].forEach(function(s){[-.8,.8].forEach(function(dz){ch.push([-21.2+s*.995,0,-42.9+dz,-s*Math.PI/2]);furnPool(-21.2+s*.995,-42.9+dz,.42,.42,0)})});
      put('chair_seat',warm,ch);put('chair_back',warm,ch);put('chair_legs',M.brass,ch);gone(FURN.old.chair)}
    if(part.cine_seat&&FURN.cine){var c=FURN.cine,se=[],ar=[],pw=c.rw/8;c.rows.forEach(function(r){for(var k=0;k<=8;k++){if(k<8)se.push([c.x-c.rw/2+pw*(k+.5),r.y,r.z,Math.PI]);ar.push([c.x-c.rw/2+pw*k,r.y,r.z,Math.PI])}});
      put('cine_seat',velvet,se);put('cine_back',velvet,se);put('cine_head',velvet,se);put('cine_arm',leather,ar);put('cine_post',M.dark,ar);gone(FURN.old.cine)}
    if(part.bench_top){var be=[],old=[];scene.traverse(function(o){if(!o.isMesh||o.material!==MAT.bench)return;var b=new T.Box3().setFromObject(o);if(b.max.y>.7||b.min.y>.1||b.max.y-b.min.y<.35)return;
        var lx=b.max.x-b.min.x,lz=b.max.z-b.min.z;if(Math.max(lx,lz)<2)return;be.push([(b.min.x+b.max.x)/2,0,(b.min.z+b.max.z)/2,lx>lz?0:Math.PI/2,Math.max(lx,lz)/3]);old.push(o)});
      if(be.length){put('bench_top',leather,be);put('bench_base',M.dark,be);put('bench_legs',M.brass,be);gone(old)}}
    LK.shFrames=2;
  }
