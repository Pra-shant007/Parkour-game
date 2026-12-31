export const bindings=[
 ['KeyW','KeyS','KeyA','KeyD','Space','ShiftLeft','KeyQ','KeyE','KeyF','KeyG','KeyH','KeyR','KeyT','KeyY','KeyZ','KeyX'],
 ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter','ShiftRight','Period','Slash','KeyJ','KeyK','KeyL','KeyU','KeyI','KeyO','KeyN','KeyM']
]
export function controls(index,keys,taps,a,b){
 const [forward,back,left,right,jump,sprint,dash,duck,light,heavy,guard,bolt,power,ult,fly,blink]=bindings[index]
 const face=Math.atan2(b.x-a.x,b.z-a.z),s=Math.sin(face),c=Math.cos(face)
 const f=Number(!!keys[forward])-Number(!!keys[back]),r=Number(!!keys[right])-Number(!!keys[left])
 return {face,x:s*f-c*r,z:c*f+s*r,sprint:keys[sprint],crouch:keys[duck],up:keys[jump],
  guard:keys[guard]||taps[guard],jump:taps[jump],dash:taps[dash],light:taps[light],heavy:taps[heavy],
  bolt:taps[bolt],power:taps[power],ult:taps[ult],fly:taps[fly],blink:taps[blink]}
}
