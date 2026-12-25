import {Vector3,Matrix4,Quaternion,MathUtils} from 'three'

// MindAR supplies a fresh card-to-camera matrix for each observation.
// For a flat card and a phone held upright the table normal (+Z on the
// target) should point towards the top of the display or the viewer.
export function makeTablePose(){
 const center=new Vector3(),ray=new Vector3(),normal=new Vector3(),other=new Vector3()
 const rotation=new Quaternion(),adjustment=new Matrix4()
 return matrix=>{
  center.setFromMatrixPosition(matrix)
  normal.setFromMatrixColumn(matrix,2).normalize()
  if(center.z>=0||normal.y>=0)return
  ray.copy(center).normalize().negate()
  if(normal.dot(ray)<=0)return
  // The competing planar solution mirrors depth around the target's
  // viewing ray. Using the optical axis here would displace off-centre
  // features. Rotate the basis only, preserving translation and scale.
  other.copy(normal).reflect(ray).negate()
  if(other.y<=0)return
  const weight=MathUtils.smoothstep(Math.min(-normal.y,other.y),0,.12)
  rotation.setFromUnitVectors(normal,other)
  if(weight<1)rotation.slerp(identity,1-weight)
  matrix.premultiply(adjustment.makeRotationFromQuaternion(rotation)).setPosition(center)
 }
}
const identity=new Quaternion()
