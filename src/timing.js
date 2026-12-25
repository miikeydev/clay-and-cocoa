// Real seconds and wheel choreography. Stretch the actual gestures and
// leave a little time to look at the result of each one.
const beats=[
 [0,0],[1.0,.38],[2.65,1.56],[5.3,3.55],[7.25,4.52],
 [9.3,5.68],[11.3,6.68],[13.2,7.8],[16.4,9.55],
 [18.8,11],[21.5,12.95],[23,14]
]
export const duration=21.5
export function storyTime(seconds){
 for(let k=1;k<beats.length;k++){
  const [end,b]=beats[k]
  if(seconds>end)continue
  const [start,a]=beats[k-1]
  return a+(b-a)*Math.max(0,(seconds-start)/(end-start))
 }
 return 14+seconds-23
}
