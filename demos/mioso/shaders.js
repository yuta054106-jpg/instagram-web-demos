const waterVertex = `
attribute vec2 aCorner;
void main() {
  gl_Position=vec4(aCorner,0.0,1.0);
}
`;
const waterFragment = `
precision highp float;
uniform vec2 uResolution;
uniform vec2 uTexel;
uniform sampler2D uWater;
uniform sampler2D uLabel;
uniform vec4 uBody;
uniform vec3 uTint;
uniform vec2 uRotation;
uniform vec2 uTilt;
uniform vec2 uLight;
uniform float uReveal;
uniform float uTime;
uniform float uMorph;
uniform float uLightMode;
uniform vec4 uDrops[4];
uniform vec4 uVortex[3];
uniform vec4 uRings[4];

float saturate(float x) { return clamp(x,0.0,1.0); }
float roundBox(vec3 p,vec3 b,float r) {
  vec3 q=abs(p)-b+r;
  return length(max(q,0.0))+min(max(q.x,max(q.y,q.z)),0.0)-r;
}
float cylinder(vec3 p,float radius,float halfHeight) {
  vec2 q=abs(vec2(length(p.xz),p.y))-vec2(radius,halfHeight);
  return min(max(q.x,q.y),0.0)+length(max(q,0.0));
}
vec3 bottleSpace(vec3 p) {
  p.y-=uBody.y-.19+uReveal*.55;
  p.yz=mat2(uTilt.x,-uTilt.y,uTilt.y,uTilt.x)*p.yz;
  p.xz=mat2(uRotation.x,-uRotation.y,uRotation.y,uRotation.x)*p.xz;
  p.x+=sin(p.y*6.0-uTime*12.0)*uMorph*.069;
  p.z+=sin(p.y*4.8+uTime*10.0)*uMorph*.036;
  return p;
}
vec2 productMap(vec3 world) {
  vec3 p=bottleSpace(world);
  float capRadius=uBody.y<.45?uBody.x*.91:min(uBody.x,uBody.z)*.83;
  float capHeight=uBody.w*.47;
  float body=roundBox(p,vec3(uBody.x,uBody.y,uBody.z),uBody.y<.45?.15:.095);
  float cap=cylinder(p-vec3(0.,uBody.y+capHeight*.78,0.),capRadius,capHeight);
  float neck=cylinder(p-vec3(0.,uBody.y+.025,0.),capRadius*.83,.07);
  vec2 result=body<neck?vec2(body,1.):vec2(neck,1.);
  if(cap<result.x) result=vec2(cap,2.);
  return result;
}
vec2 objectMap(vec3 p) {
  vec2 result=productMap(p);
  float drops=10.;
  for(int i=0;i<4;i++) {
    vec4 drop=uDrops[i];
    if(drop.w>.005) {
      float sphere=length(p-drop.xyz)-drop.w;
      float merge=max(.018-abs(sphere-drops),0.)/.018;
      drops=min(sphere,drops)-merge*merge*.0045;
    }
  }
  return drops<result.x?vec2(drops,3.):result;
}
vec3 normalAt(vec3 p) {
  const float e=.0025;
  return normalize(
     vec3(1.,-1.,-1.)*objectMap(p+vec3(1.,-1.,-1.)*e).x+
     vec3(-1.,-1.,1.)*objectMap(p+vec3(-1.,-1.,1.)*e).x+
     vec3(-1.,1.,-1.)*objectMap(p+vec3(-1.,1.,-1.)*e).x+
     vec3(1.,1.,1.)*objectMap(p+vec3(1.,1.,1.)*e).x);
}
float wave(vec2 uv) {
  return texture2D(uWater,clamp(uv,vec2(.005),vec2(.995))).r-.50196;
}
vec2 curled(vec2 uv) {
  for(int i=0;i<3;i++) {
    vec4 v=uVortex[i];
    vec2 delta=uv-v.xy;
    float f=exp(-dot(delta,delta)*30.)*v.z*v.w;
    uv+=vec2(-delta.y,delta.x)*f*.79;
  }
  return uv;
}
float rippleReflection(vec2 uv) {
  float result=0.;
  for(int i=0;i<4;i++) {
    vec4 pulse=uRings[i];
    if(pulse.w>.005) {
      vec2 delta=(uv-pulse.xy)*vec2(uResolution.x/uResolution.y,1.);
      float crest=length(delta)-(.006+pulse.z*.41);
      float fade=exp(-pulse.z*3.8)*exp(-crest*crest*810.);
      result+=sin(crest*101.)*fade*pulse.w;
    }
  }
  return clamp(result,-.9,.9);
}
vec3 studio(vec3 dir) {
  vec3 shade=mix(vec3(.245,.435,.393),vec3(.873,.929,.835),saturate(dir.y*.68+.54));
  float key=exp(-abs(dir.x-(uLight.x-.5)*.68+.56)*10.)*
            exp(-abs(dir.y-(uLight.y-.5)*.42-.25)*2.4);
  float fill=exp(-abs(dir.x-.61)*21.)*exp(-abs(dir.y-.08)*2.8);
  return shade+key*vec3(.48,.47,.37)+fill*vec3(.22,.29,.25);
}
vec3 backdrop(vec2 uv,vec3 rd) {
  vec3 color=mix(vec3(.58,.75,.689),vec3(.88,.929,.862),saturate(uv.y*.98+.13));
  float streak=exp(-pow((uv.x-uv.y*.54-.07)*3.7,2.));
  color+=streak*vec3(.1,.092,.076);
  vec2 warped=curled(uv);
  float h=wave(warped);
  float glint=wave(warped+vec2(uTexel.x,0.))-wave(warped-vec2(uTexel.x,0.));
  float ripple=rippleReflection(warped);
  color+=h*.13+glint*.28+ripple*.025;
  if(rd.y>=-.027) return color;
  float distance=min(34.,-1.55/rd.y);
  vec2 w=rd.xz*distance+vec2(0.,4.9);
  vec2 flow=warped-uv;
  float wx=wave(warped+vec2(uTexel.x,0.))-wave(warped-vec2(uTexel.x,0.));
  float wy=wave(warped+vec2(0.,uTexel.y))-wave(warped-vec2(0.,uTexel.y));
  float s=w.x+flow.x*4.;
  float z=w.y+flow.y*4.;
  float ridge=sin(z*8.1+s*2.+sin(s*2.7-uTime*.82)*1.42+uTime*1.24);
  float ridge2=sin(z*4.8-s*2.1+sin(s*4.2+uTime*.37)*1.1-uTime*.88);
  float softRidge=ridge*ridge2;
  vec3 normal=normalize(vec3(wx*2.1+.018*ridge,1.,wy*2.2+.035*ridge2));
  vec3 reflected=studio(reflect(rd,normal));
  float fresnel=pow(1.-saturate(dot(-rd,normal)),3.8);
  vec3 water=mix(vec3(.28,.54,.49),reflected,.31+fresnel*.56);
  float sheen=pow(max(0.,softRidge),5.)*.19;
  float localShade=exp(-1.38*w.x*w.x-.95*w.y*w.y)*.24;
  float lane=exp(-pow(w.x-(uLight.x-.5)*1.9+.61,2.)*1.47);
  water+=vec3(.63,.77,.57)*sheen*(.4+lane*.85);
  water+=(h*.49+wx*.83-wy*.91)*vec3(.87,1.05,1.14);
  water+=smoothstep(.035,.37,abs(wx)+abs(wy))*.085;
  water+=ripple*vec3(.076,.111,.095);
  float reflection=exp(-w.x*w.x*4.2)*exp(-pow((w.y-.63)*1.36,2.))*.15;
  water=mix(water,uTint*.37,reflection);
  water=mix(water,vec3(.13,.32,.30),localShade);
  return mix(color,water,1.-smoothstep(-.082,-.027,rd.y));
}
vec3 paintBottle(vec3 p,vec3 n,vec3 rd,float material,vec2 uv,vec3 back) {
  float facing=saturate(dot(n,-rd));
  float fresnel=.048+.85*pow(1.-facing,4.2);
  vec3 lightDir=normalize(vec3((uLight.x-.5)*3.5-1.1,1.35,(uLight.y-.5)*1.55+1.25));
  vec3 halfAngle=normalize(lightDir-rd);
  float spec=pow(saturate(dot(n,halfAngle)),material>2.5?98.:69.);
  vec3 reflectDir=reflect(rd,n);
  vec3 refractDir=refract(rd,n,material>2.5?.75:.716);
  vec3 reflected=studio(reflectDir);
  vec3 bent=studio(refractDir+vec3((uLight.x-.5)*.16,(uLight.y-.5)*.13,0.));
  vec3 color=mix(bent,reflected,fresnel*.87);
  if(material>2.5) {
    return mix(back,color,.75)+spec*vec3(.52,.53,.47)+fresnel*.17;
  }
  vec3 local=bottleSpace(p);
  if(material>1.5) {
    float flutes=.049*sin(44.*atan(local.x,local.z));
    vec3 metal=vec3(.32,.38,.323)+reflected*.58+flutes;
    return metal+spec*vec3(.48,.44,.31)+max(n.y,0.)*.12;
  }
  float fluid=1.-smoothstep(.14,.18,local.y+sin(local.x*5.+uTime*3.)*.022*uMorph);
  color=mix(color,uTint*(.64+.32*facing),.30+fluid*.26);
  float bevel=pow(1.-facing,2.);
  color=mix(color,reflected,fresnel*.55);
  float side=smoothstep(.77,1.,abs(local.x)/uBody.x);
  color-=bevel*vec3(.16,.18,.15)+side*vec3(.062,.074,.06);
  color+=exp(-pow((local.x/uBody.x+.74-(uLight.x-.5)*.45)*9.,2.))*.09;
  vec2 stamp=vec2(local.x/(uBody.x*1.50)+.5,local.y/(uBody.y*1.27)+.52);
  if(local.z>uBody.z*.82 && stamp.x>.01 && stamp.x<.99 && stamp.y>.03 && stamp.y<.97) {
    float mask=smoothstep(.82,.96,local.z/uBody.z)*(1.-uMorph*.84);
    float letters=texture2D(uLabel,stamp).a;
    color=mix(color,vec3(.083,.184,.165),letters*.89*mask);
  }
  color+=spec*vec3(.42,.46,.36);
  return color;
}
void main() {
  vec2 uv=gl_FragCoord.xy/uResolution;
  vec2 film=(gl_FragCoord.xy*2.-uResolution)/uResolution.y;
  vec3 ro=vec3(0.,1.55,4.9);
  vec3 forward=normalize(vec3(0.,1.02,0.)-ro);
  vec3 right=vec3(1.,0.,0.);
  vec3 up=cross(right,forward);
  vec3 ray=normalize(forward*3.2+right*film.x+up*film.y);
  vec3 color=backdrop(uv,ray);
  vec3 center=vec3(0.,1.18,0.);
  vec3 offset=ro-center;
  float b=dot(offset,ray);
  float disc=b*b-dot(offset,offset)+3.03;
  if(disc>0.) {
    float root=sqrt(disc);
    float t=max(.1,-b-root);
    float stop=-b+root;
    if(ray.y<-.023) stop=min(stop,-ro.y/ray.y);
    for(int i=0;i<48;i++) {
      if(t>stop || (uLightMode>.5 && i>27)) break;
      vec3 point=ro+ray*t;
      vec2 entry=objectMap(point);
      if(entry.x<.0033) {
        color=paintBottle(point,normalAt(point),ray,entry.y,uv,color);
        break;
      }
      t+=max(entry.x*.82,.0030);
    }
  }
  float vignette=dot(uv-.5,uv-.5)*.11;
  color=sqrt(max(vec3(0.),color*(1.-vignette)));
  gl_FragColor=vec4(color,1.);
}
`;
