import * as T from 'three'
// Presentation only. Apply over the live mixer sample before IK and transition fades.
export function readiness(model){
 const bone=n=>model.getObjectByName(n)
 const fitted=!!bone('Chest')
 const hips=bone('Hips'),spine=bone('Spine'),head=bone('Head'),right=bone('RightArm'),fore=bone('RightForearm'),hand=bone('RightHand'),socket=bone('DrawnSocket')
 const left=bone('LeftArm'),elbow=bone('LeftForearm'),hem=bone('Hem'),mantle=bone('Mantle')
 const angles=new T.Euler(),q=new T.Quaternion(),parent=new T.Quaternion(),goal=new T.Vector3(),aim=new T.Vector3()
 const {smoothstep,damp}=T.MathUtils
 function blend(b,x,y,z,k){b.quaternion.slerp(q.setFromEuler(angles.set(x,y,z)),k)}
 let intent=0,linger=0
 function activity(c,dt){
  if(c.attack||c.guard||c.hurt||c.broken)linger=2.25
  else linger=Math.max(0,linger-dt)
  if(!c.armed)linger=0
  const t=c.armed?Math.max(smoothstep(linger,0,.76),1-smoothstep(c.threatDistance??100,4.5,8)):0
  intent=damp(intent,t,t>intent?10:5,dt)
  return intent
 }
 function apply(seconds,phase,armed,gait){
  const {Idle,Walk,Run,Sprint}=gait.weights
  const a=intent,k=armed*(Idle+Walk*.83+Run*.14+Sprint*.08)
  const breath=Math.sin(seconds*2.07),step=Math.sin(phase*2*Math.PI)*Walk,settle=Math.sin(seconds*1.17)
  const shift=.013*settle+.012*step
  if(armed>.001){
   // Keep the Mixamo run swing. Reduce the frozen twist and lower the free elbow at low speed.
   blend(hips,-.04-.07*a,-.18-.23*a+.058*step,.016*settle,k)
   blend(spine,-.062-.073*a+.012*breath,.092+.063*a-.10*step,-.025-.025*a,k)
   blend(head,.096+.10*a-.012*breath,.088+.159*a+.037*step,.017,k)
   blend(right,.12+.38*a+.085*step,.32+.20*a,.32+.12*a,k)
   blend(fore,.68+.62*a+.027*breath,-.13+.12*a,.12+.21*a,k)
   blend(left,-.05+.14*a-.31*step,-.08,-.26-.26*a,k)
   blend(elbow,.43+.72*a+.11*step,.02,-.10-.20*a,k)
   hips.position.y+=armed*Idle*(.873-.063*a+.005*breath-hips.position.y)
   hips.position.x+=armed*Idle*(shift-.02*a)
   // Align the grip by rotating the wrist, never by moving the prop off the socket.
   socket.updateWorldMatrix(true,false)
   aim.set(0,-1,0).applyQuaternion(socket.getWorldQuaternion(q))
   goal.set(.46-.57*a+.04*step,-.48+.89*a+.035*breath,-.96).normalize().applyQuaternion(model.quaternion)
   hand.parent.getWorldQuaternion(parent)
   q.setFromUnitVectors(aim,goal).multiply(parent).multiply(hand.quaternion).premultiply(parent.invert())
   hand.quaternion.slerp(q,k)
  }
  // Keep a little space behind the belt. The authored Mantle and Hem remain the only cloth joints.
  mantle.rotateX(-.035-.035*armed)
  hem.rotateX(-.065-.06*armed-(fitted?.014:.075)*Sprint-(fitted?.01:.035)*Run)
  hem.rotateZ(.033*armed+.022*Math.sin(phase*2*Math.PI)*(1-Idle))
 }
 return {activity,apply,reset(){intent=linger=0}}
}
