import * as T from 'three'
import brushUrl from './strokes.png'
const brush=new T.TextureLoader().load(brushUrl)
brush.wrapS=brush.wrapT=T.RepeatWrapping

// Two stable brush scales break up the normal before banding the light.
// Coordinates are attached to the pot, never the phone's image.
export function finish(map=null){
 const fired={value:0}
 const material=new T.ShaderMaterial({
  uniforms:{fired,brush:{value:brush},glaze:{value:map||brush}},
  side:T.DoubleSide,
  vertexShader:`
    #include <common>
    #include <morphtarget_pars_vertex>
    varying vec3 localPos, eyeDir, normalEye;
    varying vec2 wrap;
    void main(){
      #include <beginnormal_vertex>
      #include <morphnormal_vertex>
      #include <begin_vertex>
      #include <morphtarget_vertex>
      #include <project_vertex>
      wrap=uv;
      normalEye=normalMatrix*objectNormal;
      eyeDir=-mvPosition.xyz;
      localPos=transformed;
    }
  `,
  fragmentShader:`
   uniform sampler2D brush,glaze;
   uniform float fired;
   varying vec3 localPos, eyeDir, normalEye;
   varying vec2 wrap;
   float stepPaint(float a,float x){
    float w=clamp(fwidth(x)*.68,.012,.06);
    return smoothstep(a-w,a+w,x);
   }
   void main(){
    vec2 uv=vec2(localPos.x-localPos.z*.62,localPos.y+localPos.z*.33);
    uv.y+=uv.x*.18;
    vec3 wide=texture2D(brush,uv*vec2(3.3,2.1)).rgb-.5;
    vec3 small=texture2D(brush,uv*vec2(12.,7.)+.22*uv.yx).rgb-.5;
    vec3 paint=wide*.82+small*.18;
    vec3 n=normalize(normalEye)*(gl_FrontFacing?1.:-1.);
    vec3 normalPaint=normalize(n+paint*.34);
    vec3 view=normalize(eyeDir);
    float light=dot(normalPaint,vec3(-.72,.52,.45));
    float edge=dot(normalPaint,view);
    float bump=paint.r*.016+small.b*.006;
    float gap=fired*.36-.072-localPos.y+bump+.008*sin(41.*localPos.x+27.*localPos.z);
    float firedMask=smoothstep(-.008,.008,gap);
    vec3 base=texture2D(glaze,wrap+vec2(.002,.003)*paint.rg).rgb;
    vec3 body=mix(vec3(.69,.175,.1),base,firedMask);
    // Violet reflected light, rose midtones and an amber backlight.
    vec3 shadow=body*vec3(.29,.18,.40)+vec3(.041,.014,.080);
    vec3 halfTone=body*vec3(.68,.46,.67)+vec3(.043,.013,.043);
    vec3 color=mix(shadow,halfTone,stepPaint(-.08,light));
    color=mix(color,body*vec3(1.,.92,.98),stepPaint(.35,light));
    color=mix(color,body*vec3(1.19,1.08,1.12)+vec3(.029,.013,.017),stepPaint(.72,light));
    color*=1.+.32*paint.g+.08*small.b;
    color+=paint.r*vec3(.044,.018,-.028);
    float gold=stepPaint(.785,dot(normalPaint,vec3(.95,.25,-.14)));
    color=mix(color,vec3(1.,.55,.18),gold*.61);
    float bounce=(1.-stepPaint(.27,edge))*stepPaint(-.59,normalPaint.y);
    color=mix(color,vec3(.48,.53,1.),bounce*(1.-gold)*.47);
    vec3 halfDir=normalize(view+vec3(-.92,.24,-.22));
    float shine=dot(normalPaint,halfDir);
    color+=vec3(.96,.75,.43)*stepPaint(.986,shine)*(.19+.62*firedMask);
    color+=vec3(.07,.04,.11)*(1.-stepPaint(-.57,normalPaint.y));
    color*=.64+.36*smoothstep(.002,.033,localPos.y);
    color+=vec3(.96,.49,.11)*exp(-abs(gap)*180.);
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
   }
  `
 })
 material.userData.fired=fired
 return material
}
