import * as T from 'three'
export async function makeStory(root){
 const cube=new T.Mesh(new T.BoxGeometry(.22,.22,.22),new T.MeshNormalMaterial())
 cube.position.y=.16
 root.add(cube)
 return time=>{cube.rotation.y=time;cube.rotation.z=.25}
}
