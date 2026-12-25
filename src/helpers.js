import * as T from 'three'
export const {sin,cos,PI}=Math
export const tau=PI*2
export const mix=T.MathUtils.lerp
export const smooth=(value,lo,hi)=>T.MathUtils.smoothstep(value,lo,hi)
export const ease=(value,lo,hi)=>T.MathUtils.smootherstep(value,lo,hi)
export function generator(seed=71){
 return ()=>((seed=seed*16807%2147483647)/2147483647)
}
export function paint(width,height,draw){
 const canvas=document.createElement('canvas')
 canvas.width=width;canvas.height=height
 draw(canvas.getContext('2d'),width,height)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 return map
}
export function radial(stops){
 return paint(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  stops.forEach(([p,color])=>g.addColorStop(p,color))
  c.fillStyle=g;c.fillRect(0,0,128,128)
 })
}
export function decal(root,map,w,h,y,order=0){
 const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})
 const plane=new T.Mesh(new T.PlaneGeometry(w,h),mat)
 plane.rotation.x=-PI/2
 plane.position.y=y
 plane.renderOrder=order
 root.add(plane)
 return plane
}
export function starPath(c,x,y,size){
 c.beginPath()
 c.moveTo(x,y-size)
 for(let i=0;i<4;i++){
  const turn=i*PI/2
  c.quadraticCurveTo(x+.13*size*(cos(turn)+sin(turn)),y+.13*size*(sin(turn)-cos(turn)),x+size*cos(turn),y+size*sin(turn))
 }
 c.fill()
}
