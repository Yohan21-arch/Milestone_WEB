// Call once per cloned creature. The encounter owns detection and disengagement.
export function bindEyes(root) {
 const eye={value:0}
 let engaged=false,dead=false
 let material
 root.traverse(o=>{
  if(!o.isSkinnedMesh)return
  if(!material){
   material=o.material.clone()
   material.onBeforeCompile=shader=>{
    shader.uniforms.alertEye=eye
    shader.fragmentShader='uniform float alertEye;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      float iris=texture2D(emissiveMap,vEmissiveMapUv).r;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.71,.001,.012),iris*alertEye);
      totalEmissiveRadiance*=iris;
    `)
   }
   material.customProgramCacheKey=()=> 'pack-boar-eyes-2'
  }
  o.material=material
 })
 return {
  material,
  detect(){if(!dead)engaged=true},
  disengage(){engaged=false},
  defeat(){dead=true;engaged=false;material.emissiveIntensity=0},
  reset(){engaged=false;dead=false;eye.value=0;material.emissiveIntensity=1},
  get level(){return eye.value},
  update(dt){
   const step=Math.min(1,dt/.19)
   eye.value=engaged?Math.min(1,eye.value+step):Math.max(0,eye.value-step)
   material.emissiveIntensity=dead?0:1
   material.emissive.setRGB(.024+.31*eye.value,.024*(1-eye.value),.024*(1-eye.value)+.007*eye.value)
  },
  dispose(){material.dispose()}
 }
}
