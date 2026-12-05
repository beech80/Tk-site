  /* ===== scanned surfaces (Poly Haven, CC0): real terrazzo floors and board-formed concrete walls =====
     Layered over the designed materials as world-aligned detail: the scan's light and dark pattern
     modulates the existing colour (normalised by the scan's average, so tones stay as designed) and
     its roughness map varies the sheen. Chains onto any shader patch already on the material. */
  var SCAN={tex:{}};
  function scanTex(name){if(SCAN.tex[name])return SCAN.tex[name];var t=new T.TextureLoader().load('assets/surfaces/'+name+'.jpg');
    t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());if(/_diff$/.test(name))t.encoding=T.sRGBEncoding;return SCAN.tex[name]=t}
  function scanApply(m,set,scale,mean,albedo,rough,roughMean){if(!m)return;
    var A=scanTex(set+'_diff'),Rg=scanTex(set+'_rough'),prev=m.onBeforeCompile,key=(m.customProgramCacheKey?m.customProgramCacheKey():'')+'|scan-'+set;
    m.onBeforeCompile=function(sh,r){if(prev)prev.call(this,sh,r);
      sh.uniforms.scA={value:A};sh.uniforms.scR={value:Rg};sh.uniforms.scP={value:new T.Vector4(scale,albedo,rough,mean)};sh.uniforms.scRM={value:roughMean};
      if(sh.vertexShader.indexOf('vScW')<0){sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vScW;\nvarying vec3 vScN;')
        .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvScW=(modelMatrix*vec4(transformed,1.0)).xyz;vScN=normalize(mat3(modelMatrix)*objectNormal);')}
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vScW;\nvarying vec3 vScN;\nuniform sampler2D scA;uniform sampler2D scR;uniform vec4 scP;uniform float scRM;')
        .replace('#include <map_fragment>','#include <map_fragment>\nvec3 scB=abs(normalize(vScN));vec2 scUV=(scB.y>max(scB.x,scB.z)?vScW.xz:(scB.x>scB.z?vScW.zy:vScW.xy))*scP.x;\nvec3 scC=texture2D(scA,scUV).rgb;float scL=dot(scC,vec3(.299,.587,.114))/scP.w;\nfloat scDist=length(vScW-cameraPosition);float scFade=1.0-smoothstep(14.0,40.0,scDist)*.6;\ndiffuseColor.rgb*=mix(1.0,clamp(scL,.35,2.2),scP.y*scFade);\nfloat scRough=texture2D(scR,scUV).r/scRM;')
        .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*mix(1.0,scRough,scP.z),.05,1.0);')};
    m.customProgramCacheKey=function(){return key};m.needsUpdate=true}
  /* register after 15-look's own material hook (it registers one microtask after load) */
  Promise.resolve().then(function(){Promise.resolve().then(function(){HOOKS.afterMaterials.push(function(){try{
    scanApply(MAT.floor,'floor',.42,.1586,.55,.7,.525);
    scanApply(MAT.wall,'wall',.3,.2368,.5,.4,.737);
    scanApply(MAT.whiteWall,'wall',.3,.2368,.22,.25,.737);
  }catch(e){console.warn('scan',e)}})})});
