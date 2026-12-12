import {Matrix4,Quaternion,Vector3} from 'three';
// Optional render correction between baked samples once the tip is clear of the mouth.
// Call after mixer.update, and before skinning and trail sampling. Mixer rewrites the next pose.
export function bindReleasedSword(character) {
  const sword=character.getObjectByName('Sword'),socket=character.getObjectByName('DrawnSocket');
  const matrix=new Matrix4(),position=new Vector3(),rotation=new Quaternion(),scale=new Vector3();
  return function update(clip,tick){
    if(clip!=='Draw'&&clip!=='Sheathe')return;
    const forward=clip==='Draw'?tick:26-tick;
    const t=Math.min(1,Math.max(0,(forward-15)/1));if(!t)return;
    const blend=t*t*(3-2*t);
    socket.updateWorldMatrix(true,false);sword.parent.updateWorldMatrix(true,false);
    matrix.copy(sword.parent.matrixWorld).invert().multiply(socket.matrixWorld).decompose(position,rotation,scale);
    sword.position.lerp(position,blend);sword.quaternion.slerp(rotation,blend);sword.updateWorldMatrix(false,true);
  };
}
