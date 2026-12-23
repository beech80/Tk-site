  /* ===== real 3D furnishings (Poly Haven, CC0 public domain: polyhaven.com) =====
     glTF models with PBR textures, loaded after the museum is built so they never delay the
     first view. Each placement: model, x, z, facing yaw (radians), scale, collider half-size. */
  var PROPS=[
    /* About: a reading corner at the west end */
    ['mid_century_lounge_chair',-37.2,-10.9,2.2,1,.55],
    ['mid_century_lounge_chair',-37.2,-15.1,.94,1,.55],
    ['modern_coffee_table_01',-36.4,-13,0,1,.45],
    ['marble_bust_01',-36.4,-13,-.6,.9,0,.39],
    /* Lobby: tall plants in the south corners */
    ['potted_plant_02',-12.4,-7.6,0,3.8,.95],
    ['potted_plant_02',12.4,-10.4,1.3,3.8,.95],
    /* Reading room: a sofa facing the reading table */
    ['sofa_03',-21.2,-39.15,Math.PI,1,1.4,0,.5],
    /* Shop: vessels and a succulent */
    ['brass_vase_01',25.6,-39.6,0,1.3,.25],
    ['antique_ceramic_vase_01',25.6,-40.6,0,1.4,.25],
    ['potted_plant_04',9.4,-39.6,0,3,.3],
    ['modern_arm_chair_01',24.6,-43.2,-1.9,1,.5],
    ['modern_arm_chair_01',24.6,-45.8,-1.25,1,.5],
    ['side_table_01',25.2,-44.5,0,1,.32],
    /* Reading room: side table by the sofa, books on the reading table */
    ['side_table_01',-18.9,-39.4,0,1,.32],
    ['book_encyclopedia_set_01',-21.6,-42.9,1.571,1.1,0,.79],
    /* Reading room: a coffee cart along the east wall */
    ['CoffeeCart_01',-8.15,-40.1,-Math.PI/2,1,1.1],
    /* more greenery */
    ['potted_plant_02',-19.2,-7.2,0,3.4,.85],
    ['potted_plant_02',38.8,-7.2,0,3.4,.85],
    ['potted_plant_02',38.8,-18.8,2,3.4,.85],
    ['potted_plant_02',26,-56.8,1,3.4,.85]
  ];
  function propsLoad(){
    if(!T.GLTFLoader)return;
    var ld=new T.GLTFLoader(),cache={},maxA=R.capabilities.getMaxAnisotropy(),low=lookTier()==='low';
    function get(id,cb){if(cache[id]){if(cache[id].done)cb(cache[id].done);else cache[id].push(cb);return}cache[id]=[cb];
      ld.load('assets/models/'+id+'/'+id+'.json',function(g){var q=cache[id];cache[id]={done:g};q.forEach(function(f){f(g)})},undefined,function(e){console.warn('props: '+id,e)})}
    furnLoad(ld);
    var pend=PROPS.slice();
    HOOKS.frame.push(function(){if(!pend.length||mode==='load')return;
      for(var i=pend.length-1;i>=0;i--){var p=pend[i];if(Math.hypot(P.x-p[1],P.z-p[2])<30){pend.splice(i,1);propsPlace(p)}}});
    function propsPlace(p){
      get(p[0],function(g){
        var o=g.scene.clone(true);o.position.set(p[1],p[6]||0,p[2]);o.rotation.y=p[3];o.scale.setScalar(p[4]);
        o.traverse(function(m){if(!m.isMesh)return;m.material=m.material.clone();var mt=m.material;['map','normalMap','roughnessMap','metalnessMap','aoMap'].forEach(function(k){if(mt[k])texShrink(mt[k],k==='map'?512:256)});
          ['map','normalMap','roughnessMap','metalnessMap','aoMap'].forEach(function(k){if(mt[k])mt[k].anisotropy=low?1:Math.min(8,maxA)});
          mt.envMapIntensity=.6;if(low)mt.normalMap=null;
          m.castShadow=false;m.receiveShadow=false});
        scene.add(o);if(!p[6]){var bb=new T.Box3().setFromObject(o);furnPool((bb.min.x+bb.max.x)/2,(bb.min.z+bb.max.z)/2,(bb.max.x-bb.min.x)*(p[0].indexOf('plant')>0?.62:1),(bb.max.z-bb.min.z)*(p[0].indexOf('plant')>0?.62:1),0)}
        if(p[5]){var hz=p[7]||p[5];p.col=col(p[1]-p[5],p[1]+p[5],p[2]-hz,p[2]+hz)}
      });
    }
  }
  HOOKS.afterBuild.push(function(){
    if(T.GLTFLoader){propsLoad();return}
    var s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js';
    s.onload=function(){try{propsLoad()}catch(e){console.warn('props',e)}};s.onerror=function(){console.warn('props: loader unavailable')};document.head.appendChild(s);
  });
