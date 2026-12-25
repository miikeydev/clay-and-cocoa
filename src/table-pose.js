import {Vector3,Matrix4,Quaternion,MathUtils} from 'three'

// MindAR supplies a fresh card-to-camera matrix for each observation.
// The target's +Z axis is perpendicular to the printed card. For a card
// on a table, the phone's measured vertical resolves planar ambiguity.
export function makeTablePose(){
 const center=new Vector3(),ray=new Vector3(),normal=new Vector3(),other=new Vector3()
 const rotation=new Quaternion(),adjustment=new Matrix4()
 const x=new Vector3(),y=new Vector3(),z=new Vector3()
 return (matrix,up=null)=>{
  center.setFromMatrixPosition(matrix)
  normal.setFromMatrixColumn(matrix,2).normalize()
  if(center.z>=0)return
  ray.copy(center).normalize().negate()
  if(normal.dot(ray)<=0)return
  // The competing planar solution mirrors depth around the target's
  // viewing ray. Using the optical axis here would displace off-centre
  // features. Rotate the basis only, preserving translation and scale.
  other.copy(normal).reflect(ray).negate()
  if(up&&up.dot(ray)>.075){
   // Pick the branch closest to gravity before correcting residual tilt.
   // This preserves the observed card heading even when the camera rolls.
   const mirrored=other.dot(up)>normal.dot(up)
   const best=mirrored?other:normal
   if(best.dot(up)>.70){
    if(mirrored){
     rotation.setFromUnitVectors(normal,other)
     matrix.premultiply(adjustment.makeRotationFromQuaternion(rotation)).setPosition(center)
    }
    const scale=matrix.getMaxScaleOnAxis()
    rotation.setFromUnitVectors(best,up)
    x.setFromMatrixColumn(matrix,0).applyQuaternion(rotation)
    y.crossVectors(up,x).normalize()
    x.crossVectors(y,up).normalize()
    matrix.makeBasis(x.multiplyScalar(scale),y.multiplyScalar(scale),z.copy(up).multiplyScalar(scale))
    matrix.setPosition(center)
    return
   }
  }
  // Image-only fallback for browsers that don't expose orientation.
  if(normal.y>=0)return
  if(other.y<=0)return
  const weight=MathUtils.smoothstep(Math.min(-normal.y,other.y),0,.12)
  rotation.setFromUnitVectors(normal,other)
  if(weight<1)rotation.slerp(identity,1-weight)
  matrix.premultiply(adjustment.makeRotationFromQuaternion(rotation)).setPosition(center)
 }
}
const identity=new Quaternion()
