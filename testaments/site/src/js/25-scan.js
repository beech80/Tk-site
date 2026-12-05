  /* ===== scanned surfaces (Poly Haven, CC0): terrazzo floors, board-formed concrete walls, plaster ceilings,
     limestone ashlar trim and columns, dark granite plaza pavers and precast stone paths =====
     Layered over the designed materials as world-aligned (triplanar-picked) detail: the scan's light and dark
     pattern modulates the existing colour (normalised by the scan's average, so tones stay as designed), its
     roughness map varies the sheen, and its luminance drives a small bump so grain catches grazing light.
     A second, much larger sample breaks up tiling at distance. Chains onto any shader patch already on the material.
     p = {s:scale (repeats per metre), a:albedo strength, r:roughness strength, b:bump strength, m:diff mean, rm:rough mean} */
  var SCAN={tex:{}};
  function scanTex(name){if(SCAN.tex[name])return SCAN.tex[name];var t=new T.TextureLoader().load('assets/surfaces/'+name+'.jpg',function(tt){texShrink(tt,/_diff$/.test(name)?512:256)});
    t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());if(/_diff$/.test(name))t.encoding=T.sRGBEncoding;return SCAN.tex[name]=t}
  function scanApply(m,set,p){if(!m)return;
    var low=typeof S!=='undefined'&&(S.quality==='low'||(S.quality==='auto'&&typeof coarse!=='undefined'&&coarse));
    var A=scanTex(set+'_diff'),Rg=scanTex(set+'_rough'),prev=m.onBeforeCompile,bump=low?0:p.b,
      key=(m.customProgramCacheKey?m.customProgramCacheKey():'')+'|scan-'+set+(bump?'b':'');
    m.onBeforeCompile=function(sh,r){if(prev)prev.call(this,sh,r);
      sh.uniforms.scA={value:A};sh.uniforms.scR={value:Rg};sh.uniforms.scP={value:new T.Vector4(p.s,p.a,p.r,p.m)};sh.uniforms.scQ={value:new T.Vector2(p.rm,bump)};
      if(sh.vertexShader.indexOf('vScW')<0){sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vScW;\nvarying vec3 vScN;')
        .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvScW=(modelMatrix*vec4(transformed,1.0)).xyz;vScN=normalize(mat3(modelMatrix)*objectNormal);')}
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vScW;\nvarying vec3 vScN;\nuniform sampler2D scA;uniform sampler2D scR;uniform vec4 scP;uniform vec2 scQ;\nvec3 scGrad;')
        .replace('#include <map_fragment>','#include <map_fragment>\n'+
          'vec3 scB=abs(normalize(vScN));int scAx=scB.y>max(scB.x,scB.z)?1:(scB.x>scB.z?0:2);\n'+
          'vec2 scUV=(scAx==1?vScW.xz:(scAx==0?vScW.zy:vScW.xy))*scP.x;\n'+
          'vec3 scC=texture2D(scA,scUV).rgb;float scL=dot(scC,vec3(.299,.587,.114))/scP.w;\n'+
          'float scM=dot(texture2D(scA,scUV*.137+vec2(.31,.17)).rgb,vec3(.299,.587,.114))/scP.w;\n'+
          'float scDist=length(vScW-cameraPosition);float scNear=1.0-smoothstep(10.0,45.0,scDist);\n'+
          'float scK=mix(clamp(mix(1.0,scM,.5),.6,1.5),clamp(scL,.3,2.4),.35+.65*scNear);\n'+
          'diffuseColor.rgb*=mix(1.0,scK,scP.y);\n'+
          'scGrad=vec3(0.0);if(scQ.y>0.0){vec2 scE=vec2(1.5/1024.0,0.0);'+
          'float scHx=dot(texture2D(scA,scUV+scE.xy).rgb,vec3(.333))-dot(scC,vec3(.333));float scHy=dot(texture2D(scA,scUV+scE.yx).rgb,vec3(.333))-dot(scC,vec3(.333));'+
          'vec2 scG=vec2(scHx,scHy)/scP.w*scQ.y*scNear;scGrad=scAx==1?vec3(scG.x,0.0,scG.y):(scAx==0?vec3(0.0,scG.y,scG.x):vec3(scG.x,scG.y,0.0));}\n'+
          'float scRough=texture2D(scR,scUV).r/scQ.x;')
        .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*mix(1.0,scRough,scP.z),.04,1.0);')
        .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nif(scQ.y>0.0){vec3 scVG=(viewMatrix*vec4(scGrad,0.0)).xyz;normal=normalize(normal-(scVG-dot(scVG,normal)*normal));}')};
    m.customProgramCacheKey=function(){return key};m.needsUpdate=true}
  /* register after 15-look's own material hook (it registers one microtask after load) */
  Promise.resolve().then(function(){Promise.resolve().then(function(){HOOKS.afterMaterials.push(function(){try{
    scanApply(MAT.floor,'floor',{s:.42,a:1,r:.85,b:.25,m:.1586,rm:.525});
    scanApply(MAT.wall,'wall',{s:.3,a:.75,r:.5,b:.28,m:.2368,rm:.737});
    scanApply(MAT.whiteWall,'wall',{s:.3,a:.26,r:.3,b:.08,m:.2368,rm:.737});
    scanApply(MAT.ceil,'ceil',{s:.22,a:.5,r:.3,b:.25,m:.2377,rm:.80});
    scanApply(MAT.stone,'stone',{s:.4,a:.55,r:.5,b:.3,m:.3598,rm:.506});
    scanApply(MAT.col,'stone',{s:.5,a:.4,r:.5,b:.2,m:.3598,rm:.506});
    scanApply(MAT.ground,'pave',{s:.35,a:.8,r:.7,b:.45,m:.0749,rm:.544});
    scanApply(MAT.path,'path',{s:.45,a:.65,r:.6,b:.45,m:.1423,rm:.777});
  }catch(e){console.warn('scan',e)}})})});
