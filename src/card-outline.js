import {Matrix4,Vector3} from 'three'
import signature from './card-signature.json' with {type:'json'}

const aspect=88/63
const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)

// Keep the extreme pixels of each scanline, then simplify their convex
// hull to four corners. This also tolerates rounded, laminated corners.
function corners(points){
 const hull=[]
 function add(point,start){
  while(hull.length>start+1&&cross(hull.at(-2),hull.at(-1),point)<=0)hull.pop()
  hull.push(point)
 }
 for(const point of points)add(point,0)
 const boundary=hull.length-1
 for(let i=points.length-2;i>=0;i--)add(points[i],boundary)
 hull.pop()
 while(hull.length>4){
  const n=hull.length
  let least=Infinity,at=0
  for(let i=0;i<n;i++){
   const area=cross(hull[(i+n-1)%n],hull[i],hull[(i+1)%n])
   if(area<least){least=area;at=i}
  }
  hull.splice(at,1)
 }
 return hull
}

function correlation(a,b){
 let x=0,y=0,xx=0,yy=0,xy=0
 const n=a.length
 for(let i=0;i<n;i++){
  x+=a[i];y+=b[i];xx+=a[i]*a[i];yy+=b[i]*b[i];xy+=a[i]*b[i]
 }
 return (n*xy-x*y)/Math.sqrt(Math.max(1,(n*xx-x*x)*(n*yy-y*y)))
}

export function makeOutlineDetector(w,h){
 const {cols,rows,light,warm}=signature
 const levels=new Uint8Array(w*h),used=new Uint8Array(w*h),queue=new Int32Array(w*h)
 const left=new Int32Array(h),right=new Int32Array(h)
 const luma=new Float32Array(rows*cols),color=new Float32Array(rows*cols)
 function score(data,[a,b,c,d],perspective){
  const sx=a.x-b.x+c.x-d.x,sy=a.y-b.y+c.y-d.y
  const det=cross(c,b,d)
  const g=perspective*(sx*(d.y-c.y)-sy*(d.x-c.x))/det
  const f=perspective*(sy*(b.x-c.x)-sx*(b.y-c.y))/det
  let k=0
  // Sample the whole illustration, not individual finder patterns.
  for(let j=0;j<rows;j++){
   for(let i=0;i<cols;i++){
    let l=0,r=0
    for(let sub=0;sub<4;sub++){
     const v=(j+(sub<2?.32:.68))/rows,u=(i+(sub%2?.32:.68))/cols
     const v1=v*(1+f)/(1+v*f),u1=u*(1+g)/(1+u*g)
     const x=(a.x+(b.x-a.x)*u1)*(1-v1)+(d.x+(c.x-d.x)*u1)*v1
     const y=(a.y+(b.y-a.y)*u1)*(1-v1)+(d.y+(c.y-d.y)*u1)*v1
     const p=Math.round(y)*w+Math.round(x)
     l+=levels[p];r+=data[p*4]-data[p*4+2]
    }
    luma[k]=l;color[k]=r;k++
   }
  }
  const brightness=correlation(luma,light),palette=correlation(color,warm)
  return Math.min(brightness+.22,palette+.17,.52*brightness+.48*palette)
 }
 return data=>{
  for(let i=0,j=0;i<levels.length;i++,j+=4)levels[i]=(data[j]+2*data[j+1]+data[j+2])>>2
  let best=null
  for(const threshold of [146,98]){
   for(let j=0;j<levels.length;j++)used[j]=levels[j]>=threshold?1:0
   for(let j=0;j<w;j++)used[j]=used[levels.length-1-j]=1
   for(let j=0;j<h;j++)used[j*w]=used[j*w+w-1]=1
   for(let seed=w+1;seed<levels.length-w;seed++){
    if(used[seed])continue
    let count=1,x0=w,x1=0,y0=Math.floor(seed/w),y1=y0
    queue[0]=seed;used[seed]=1
    for(let i=0;i<count;i++){
     const j=queue[i],x=j%w,y=Math.floor(j/w)
     if(x<x0)x0=x
     if(x>x1)x1=x
     if(y>y1)y1=y
     for(let q=0;q<4;q++){
      const p=j+(q===0?1:q===1?-1:q===2?w:-w)
      if(!used[p]){used[p]=1;queue[count++]=p}
     }
    }
    if(count<230||count>w*h*.45||x0<2||y0<2||x1>=w-2||y1>=h-2||
       x1-x0<14||y1-y0<12||count<.23*(x1-x0)*(y1-y0))continue
    left.fill(w,y0,y1+1);right.fill(0,y0,y1+1)
    for(let i=0;i<count;i++){
     const x=queue[i]%w,y=Math.floor(queue[i]/w)
     if(x<left[y])left[y]=x
     if(x>right[y])right[y]=x
    }
    const points=[]
    for(let y=y0;y<=y1;y++){
     points.push({x:left[y],y})
     if(right[y]>left[y])points.push({x:right[y],y})
    }
    const quad=corners(points)
    if(quad.length!==4)continue
    const [a,b,c,d]=quad
    const area=(cross(a,b,c)+cross(a,c,d))/2
    if(area<300||count<area*.43||Math.min(dist(a,b),dist(b,c),dist(c,d),dist(d,a))<10)continue
    for(let i=0;i<4;i++){
     const confidence=Math.max(score(data,quad,0),score(data,quad,.78))
     if(!best||confidence>best.confidence)best={quad:quad.slice(),confidence}
     quad.push(quad.shift())
    }
   }
   if(best?.confidence>.66)break
  }
  return best
 }
}

// Lift the two observed print axes onto the plane perpendicular to gravity.
// Opposite edges are averaged so one compressed edge cannot set the scale.
export function outlinePose(quad,w,h,projection,up,unit){
 const m=projection.elements
 const [a,b,c,d]=quad.map(p=>new Vector3((2*(p.x+.5)/w-1)/m[0],(1-2*(p.y+.5)/h)/m[5],-1))
 const center=a.clone().add(b).add(c).add(d).multiplyScalar(.25)
 const ray=center.clone().normalize()
 const u=b.clone().sub(a).add(c).sub(d).multiplyScalar(.5)
 const v=a.clone().sub(d).add(b).sub(c).multiplyScalar(.5/aspect)
 u.addScaledVector(ray,-ray.dot(u));v.addScaledVector(ray,-ray.dot(v))
 const xx=u.lengthSq(),yy=v.lengthSq(),xy=u.dot(v)
 const span=Math.sqrt(.5*(xx+yy+Math.hypot(xx-yy,2*xy)))
 if(!(span>.009&&span<.85))return null
 const normal=new Vector3().crossVectors(u,v)
 const ratio=normal.length()/(span*span)
 if(ratio<.12)return null
  if(!up){
  // Without a tilt sensor, recover foreshortening from the known aspect.
  const dx=Math.sqrt(Math.max(0,span*span-xx)),dy=Math.sqrt(Math.max(0,span*span-yy))
  const du=dx,dv=xy>0?-dy:dy
  const alternative=u.clone().addScaledVector(ray,du).cross(v.clone().addScaledVector(ray,dv)).normalize()
  normal.copy(alternative)
  const mirror=alternative.clone().reflect(ray).negate()
  if(mirror.y>normal.y)normal.copy(mirror)
 }else normal.copy(up)
 const dot=ray.dot(normal)
 if(dot>-.08||Math.abs(ratio+dot)>.35)return null
 const x=u.clone().addScaledVector(ray,-u.dot(normal)/dot)
 const y=v.clone().addScaledVector(ray,-v.dot(normal)/dot)
 if(Math.abs(x.length()-y.length())>.6*span)return null
 x.add(y.clone().cross(normal)).normalize()
 y.crossVectors(normal,x).normalize()
 const depth=1/span
 // Midpoints of opposite sides sit farther from the centre on the near
 // edge. Undo the first perspective term before placing the two feet.
 center.multiplyScalar(depth).addScaledVector(u,-.25*x.z).addScaledVector(v,-.25*aspect*aspect*y.z)
 return new Matrix4().makeBasis(x,y,normal).scale(new Vector3(unit,unit,unit))
  .setPosition(center.multiplyScalar(unit))
}
