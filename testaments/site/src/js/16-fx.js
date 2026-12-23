  /* ======================================================================
     FX: soft contact shadows (screen-space ambient occlusion) and polished
     floor reflections, both read from the depth of the frame just drawn.
     Hand-written for three.js r128 (ready-made passes such as n8ao need a
     newer three.js). One half-size pass + two blur passes; blended in the
     final pass of 15-look.js.
     FX.level: 2 = shadows and reflections, 1 = shadows, 0 = neither.
     Phones on 'auto' get the whole post pass too. If frames run slow the
     level steps down by itself, and a phone that ever loses its 3D view
     goes back to plain drawing for good.
     ====================================================================== */
  var FX={level:2,lock:false,acc:[],plain:false,rt:null,rt2:null,mat:null,blur:null};
  try{FX.plain=localStorage.getItem('t.plain')==='1'}catch(e){}
  function fxPhone(){return coarse&&S.quality==='auto'&&!FX.plain}
  function fxLost(){if(coarse&&LK.post){try{localStorage.setItem('t.plain','1')}catch(e){}}}
  /* first frame at each size: if the browser refused any of it, fall back to plain drawing */
  function fxCheck(){var g=R.getContext(),e=g.getError();if(e)throw new Error('gl '+e)}

  var FX_Z='uniform vec2 uNF;float fxLin(float d){return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}\n';
  /* depth-aware enlarge from the half-size buffer, so shading never bleeds over an edge */
  var FX_UP='uniform float uFx;uniform sampler2D tFx;uniform sampler2D tDepth;uniform vec2 uFxT;\n'+FX_Z+
    'vec4 fxUp(vec2 uv){float z=fxLin(texture2D(tDepth,uv).r);vec2 p=uv/uFxT-.5;vec2 f=fract(p);vec2 b=(floor(p)+.5)*uFxT;vec4 s=vec4(0.0);float ws=0.0;\n'+
    'for(int i=0;i<4;i++){vec2 o=vec2(i==1||i==3?1.0:0.0,i>1?1.0:0.0);vec2 q=b+o*uFxT;float zq=fxLin(texture2D(tDepth,q-uFxT*.25).r);\n'+
    'float w=(o.x>.5?f.x:1.0-f.x)*(o.y>.5?f.y:1.0-f.y)/(.002+abs(zq-z)/z)+1e-5;s+=texture2D(tFx,q)*w;ws+=w;}return s/ws;}';

  function fxInit(sm){
    FX.mat=sm(['#define N '+(coarse?9:14)+'\n#define M '+(coarse?16:26),
      'uniform sampler2D tSrc;uniform sampler2D tDepth;uniform vec2 uTx;uniform mat4 uIP;uniform mat4 uCW;uniform mat4 uVP;uniform vec3 uCam;uniform float uPS;uniform float uRefl;varying vec2 vUv;',FX_Z,
      /* always read depth at the centre of a pixel: on the seam between two, rounding tilts the surface */
      'vec3 vp(vec2 uv){uv=(floor(uv/uTx)+.5)*uTx;vec4 p=uIP*vec4(vec3(uv,texture2D(tDepth,uv).r)*2.0-1.0,1.0);return p.xyz/p.w;}',
      'float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}',
      'void main(){vec2 u0=(floor(vUv/uTx-.25)+.5)*uTx;float d=texture2D(tDepth,u0).r;if(d>=.99999){gl_FragColor=vec4(0.0,0.0,0.0,1.0);return;}',
      ' vec3 P=vp(u0);vec3 l=vp(u0-vec2(uTx.x,0.0)),r=vp(u0+vec2(uTx.x,0.0)),b=vp(u0-vec2(0.0,uTx.y)),t=vp(u0+vec2(0.0,uTx.y));',
      ' vec3 dx=abs(l.z-P.z)<abs(r.z-P.z)?P-l:r-P,dy=abs(b.z-P.z)<abs(t.z-P.z)?P-b:t-P;vec3 n=normalize(cross(dx,dy));',
      ' float rnd=ign(gl_FragCoord.xy);',
      /* contact shading: nearby surfaces inside 0.7 m that rise above this one block soft light */
      ' const float R=.7;float rad=min(R*uPS/-P.z,.28),sum=0.0;float asp=uTx.x/uTx.y;',
      ' for(int i=0;i<N;i++){float a=(float(i)+rnd)/float(N);float th=6.2831853*(a*5.0+rnd);vec2 q=u0+vec2(cos(th)*asp,sin(th))*rad*a*a;',
      '  vec3 v=vp(q)-P;float vv=dot(v,v),vn=dot(v,n)-.012-.0022*-P.z;float f=max(1.0-vv/(R*R),0.0);sum+=f*f*max(vn,0.0)/sqrt(vv+.0004);}',
      ' float ao=clamp(1.0-sum*3.4/float(N),0.0,1.0);ao=mix(ao*ao*.55+ao*.45,1.0,smoothstep(28.0,45.0,-P.z));',
      /* reflections: only the flat floor (and the plaza), walked through this frame\'s depth */
      ' vec3 c=vec3(0.0);vec3 W=(uCW*vec4(P,1.0)).xyz;',
      ' if(uRefl>0.0&&abs(W.y-.001)<.007&&uCam.y>.3){vec3 V=normalize(W-uCam);float cs=-V.y;',
      '  vec3 D=normalize(vec3(V.x,cs,V.z)+vec3(ign(gl_FragCoord.yx+7.0)-.5,rnd-.5,ign(gl_FragCoord.xy+31.0)-.5)*.035);',
      '  float s=.06*(1.0+rnd),pt=0.0;bool hit=false;vec2 uv=vUv;float T=0.0;',
      '  for(int i=0;i<M;i++){vec4 h=uVP*vec4(W+D*s,1.0);if(h.w<=.05)break;uv=h.xy/h.w*.5+.5;if(uv.x<0.0||uv.x>1.0||uv.y<0.0||uv.y>1.0)break;',
      '   float z=fxLin(texture2D(tDepth,uv).r),dz=h.w-z;if(dz>0.0&&dz<(s-pt)*1.3+.12){hit=true;T=s;break;}pt=s;s=s*'+(coarse?'1.36':'1.215')+'+.03;}',
      '  if(hit){float lo=pt,hi=T;for(int i=0;i<5;i++){float m=(lo+hi)*.5;vec4 h=uVP*vec4(W+D*m,1.0);vec2 u=h.xy/h.w*.5+.5;if(h.w>fxLin(texture2D(tDepth,u).r)){hi=m;uv=u;}else lo=m;}',
      '   vec2 e=smoothstep(vec2(0.0),vec2(.12,.10),uv)*smoothstep(vec2(0.0),vec2(.12,.10),1.0-uv);',
      '   float F=mix(.10,.62,pow(1.0-cs,3.0));vec3 k=min(texture2D(tSrc,uv).rgb,vec3(1.6));',
      '   c=k*F*e.x*e.y*uRefl/(1.0+hi*.085);}}',
      ' gl_FragColor=vec4(c,ao);}'].join('\n'),
      {tSrc:{value:null},tDepth:{value:null},uTx:{value:new T.Vector2()},uIP:{value:new T.Matrix4()},uCW:{value:new T.Matrix4()},uVP:{value:new T.Matrix4()},uCam:{value:new T.Vector3()},uPS:{value:1},uRefl:{value:0},uNF:{value:new T.Vector2()}});
    FX.blur=sm('uniform sampler2D tSrc;uniform sampler2D tDepth;uniform vec2 uDir;uniform vec2 uTx;varying vec2 vUv;\n'+FX_Z+
      'void main(){vec2 k=uTx*.25;float z=fxLin(texture2D(tDepth,vUv-k).r);vec4 s=texture2D(tSrc,vUv);float ws=1.0;\nfor(int i=-3;i<=3;i++){if(i==0)continue;vec2 q=vUv+uDir*float(i);float zq=fxLin(texture2D(tDepth,q-k).r);float w=max(0.0,1.0-abs(zq-z)/(z*.09))*(1.0-abs(float(i))*.2);s+=texture2D(tSrc,q)*w;ws+=w;}gl_FragColor=s/ws;}',
      {tSrc:{value:null},tDepth:{value:null},uDir:{value:new T.Vector2()},uTx:{value:new T.Vector2()},uNF:{value:new T.Vector2()}});
  }
  function fxTargets(w,h,o){['rt','rt2'].forEach(function(k){if(FX[k])FX[k].dispose();FX[k]=new T.WebGLRenderTarget(Math.ceil(w/2),Math.ceil(h/2),o)})}
  /* returns the half-size texture (rgb = reflection to add, a = light that reaches the surface), or null when off */
  function fxRun(w,h){
    fxWatch();
    if(!FX.level||(typeof PL!=='undefined'&&PL.sharp))return null;
    var u=FX.mat.uniforms,D=LK.rt.depthTexture;
    u.tSrc.value=LK.rt.texture;u.tDepth.value=D;u.uTx.value.set(1/w,1/h);u.uIP.value.copy(cam.projectionMatrixInverse);u.uCW.value.copy(cam.matrixWorld);
    u.uVP.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);u.uCam.value.copy(cam.position);u.uNF.value.set(cam.near,cam.far);
    u.uPS.value=cam.projectionMatrix.elements[5]*.5;u.uRefl.value=FX.level>1?.8:0;
    lookPass(FX.mat,FX.rt);
    var b=FX.blur.uniforms;b.tDepth.value=D;b.uTx.value.set(1/FX.rt.width,1/FX.rt.height);b.uNF.value.set(cam.near,cam.far);
    b.tSrc.value=FX.rt.texture;b.uDir.value.set(1/FX.rt.width,0);lookPass(FX.blur,FX.rt2);
    b.tSrc.value=FX.rt2.texture;b.uDir.value.set(0,1/FX.rt.height);lookPass(FX.blur,FX.rt);
    FX.rt.texture.image=FX.rt.texture.image||{};FX.rt.texture.image.width=FX.rt.width;FX.rt.texture.image.height=FX.rt.height;
    return FX.rt.texture;
  }
  /* smoothness first: the middle frame time of each 80 frames (or 4 seconds) decides */
  function fxWatch(){
    var n=performance.now(),d=n-(FX.last||n);FX.last=n;
    if(FX.lock||mode!=='play'||d<=0||d>1500||document.hidden)return;
    FX.acc.push(d);FX.sum=(FX.sum||0)+d;if(FX.acc.length<80&&(FX.sum<4000||FX.acc.length<10))return;
    var m=FX.acc.sort(function(a,b){return a-b})[FX.acc.length>>1];FX.acc=[];FX.sum=0;
    if(m<29)return;
    if(FX.level>0)FX.level--;else if(coarse)FX.plain=true;
  }
