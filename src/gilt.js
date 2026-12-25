import * as T from 'three'
import {paint,starPath,tau,smooth} from './helpers.js'

// Coordinates match the 63 x 88 mm Paris print. The dark QR itself is outside
// the gilt mask. The lights are drawn on the target plane, in card space.
function gold(){
 const map=paint(1260,1760,c=>{
  c.scale(2,2)
  c.fillStyle='#000'; c.fillRect(0,0,630,880)
  const stars=[[40,42,12],[589,42,12],[40,836,12],[589,836,12],
   [330,87,16],[544,134,17],[280,185,10],[74,270,9],[412,540,15]]
  for(let pass=0;pass<2;pass++){
   c.fillStyle=c.strokeStyle=pass?'#ff0000':'#006000'
   c.shadowColor=pass?'#d00000':'#008000'
   c.shadowBlur=pass?3:23
   c.lineWidth=pass?2.45:5
   c.beginPath();c.roundRect(14.5,14.5,600,851,23);c.stroke()
   c.fill(new Path2D('M159 75 C109 80 82 115 95 158 C110 195 157 208 197 183 C168 193 141 179 126 154 C109 124 126 89 159 75Z'))
   for(const [x,y,s] of stars)starPath(c,x,y,s)
   for(const [x,y] of [[221,60],[355,76],[517,81],[570,73],[308,231],[224,184],[176,279],[134,46],[253,256],[159,271]]){
    c.beginPath();c.arc(x,y,1.9,0,tau);c.fill()
   }
   c.lineWidth=pass?1.9:4
   c.stroke(new Path2D('M408 320H458 M420 287H446 M295 557H523 M297 564L295 777 M521 566V778 M271 510L413 439L554 510'))
   c.shadowBlur=0
  }
  c.fillStyle='#0000ff'
  for(const [x,y,w,h] of [[44,452,34,32],[186,410,8,13],[301,389,7,13],[497,391,7,12],[564,435,25,20]]){
   c.fillRect(x,y,w,h)
  }
 })
 map.colorSpace=T.NoColorSpace
 return map
}
export function makeGilt(root){
 const view=new T.Vector3(),direction=new T.Vector3()
 const uniforms={mask:{value:gold()},sweep:{value:0},clockTime:{value:0},flash:{value:0}}
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms,
  vertexShader:`
    varying vec2 coord;
    void main(){
     coord=vec2(uv.x,1.-uv.y);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader:`
   varying vec2 coord;
   uniform sampler2D mask;
   uniform float sweep,clockTime,flash;
   void main(){
    vec3 detail=texture2D(mask,vec2(coord.x,1.-coord.y)).rgb;
    float axis=coord.x+.52*coord.y;
    float dist=abs(axis-sweep);
    float band=1.-smoothstep(.0,.16,dist);
    float core=1.-smoothstep(.0,.053,dist);
    float glint=band*.51+core*.49;
    vec2 p=coord*vec2(1.,1.397);
    float d=distance(p,vec2(.654,.857));
    float warm=flash*exp(-d*d*40.)*.62;
    float gleam=detail.r*(glint+.06)+detail.g*band;
    float lit=detail.b*(.32+.25*sin(2.*clockTime+coord.x*31.));
    float bright=min(.98,gleam+lit+warm);
    vec3 tint=mix(vec3(1.,.51,.13),vec3(1.,.97,.78),core*detail.r);
    gl_FragColor=vec4(tint,bright);
    #include <colorspace_fragment>
   }`
 })
 const film=new T.Mesh(new T.PlaneGeometry(1,88/63),mat)
 film.rotation.x=-Math.PI/2
 film.position.y=.0003
 film.renderOrder=-5
 root.add(film)
 let filtered
 return (time,camera)=>{
  camera.getWorldPosition(view)
  root.worldToLocal(view)
  direction.copy(view).normalize()
  const parallax=.67+direction.x*1.52+(direction.y-.74)*.72
  filtered=filtered===undefined?parallax:T.MathUtils.lerp(filtered,parallax,.14)
  uniforms.sweep.value=time<2.6?1.7-1.95*smooth(time,0,2.6):filtered+.54*Math.sin(time*1.28)
  uniforms.clockTime.value=time
  uniforms.flash.value=smooth(time,0,.32)*(1-smooth(time,.32,.94))
 }
}
