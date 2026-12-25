// Real seconds and wheel choreography. Stretch the actual gestures and
// leave a little time to look at the result of each one.
const beats=[
 [0,0],[1.0,.38],[2.65,1.56],[5.3,3.55],[7.25,4.52],
 [9.3,5.68],[11.3,6.68],[13.2,7.8],[16.4,9.55],
 [18.8,11],[21.5,12.95],[23,14]
]
export const duration=21.5
// Match the speed on either side of each cue so the turn of the pot,
// handles and rising liquid don't change speed abruptly at a beat.
const slopes=beats.map(([s,t],i)=>{
 if(i===beats.length-1)return 1
 const [nextS,nextT]=beats[i+1]
 const next=(nextT-t)/(nextS-s)
 if(!i)return next
 const [lastS,lastT]=beats[i-1]
 const previous=(t-lastT)/(s-lastS)
 return 2*previous*next/(previous+next)
})
export function storyTime(seconds){
 for(let k=1;k<beats.length;k++){
  const [end,b]=beats[k]
  if(seconds>end)continue
  const [start,a]=beats[k-1]
  const span=end-start,u=Math.max(0,(seconds-start)/span)
  return a+(b-a)*u*u*(3-2*u)+span*u*(1-u)*((1-u)*slopes[k-1]-u*slopes[k])
 }
 return 14+seconds-23
}
