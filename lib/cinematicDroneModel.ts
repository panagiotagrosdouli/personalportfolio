import * as THREE from "three";
import {createRotorMotorState} from "./dronePhysics";
import {createRobotMicrotexture} from "./robotMicrotexture";
import {batchRigidAndroidMeshes} from "./androidMeshBatch";

export type RotorPart={node:THREE.Object3D;axis:"y"|"z";direction:number;motor:ReturnType<typeof createRotorMotorState>;blur:THREE.Mesh; blades:THREE.Mesh[]; bladeMaterials:THREE.Material[]};

function addRotorBlur(pivot:THREE.Object3D,radius:number,axis:"y"|"z"){
  const sweep=new THREE.Mesh(
    new THREE.RingGeometry(Math.max(.001,radius*.58),Math.max(.002,radius*1.04),64),
    new THREE.MeshBasicMaterial({color:0x829c9e,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}),
  );
  sweep.name="rotor-sweep";
  if(axis==="y"){sweep.rotation.x=-Math.PI/2;sweep.position.y=.025;}
  else sweep.position.z=.025;
  pivot.add(sweep);
  return sweep;
}


/** Actual cinematic survey airframe, with independent rotor pivots. The
 * builder is shared by the live flight and static model studio. */
export function createCinematicDrone(){
      const rig = new THREE.Group();rig.name="Cinematic survey quadrotor";
      const rotorParts:RotorPart[]=[];
      const paintMaps=createRobotMicrotexture("paint"),carbonMaps=createRobotMicrotexture("carbon",103);
      const shell = new THREE.MeshPhysicalMaterial({color:0xe2e4df,metalness:.20,roughness:.44,clearcoat:.38,clearcoatRoughness:.27,...paintMaps,bumpScale:.0015});
      const carbon = new THREE.MeshPhysicalMaterial({color:0x293238,metalness:.24,roughness:.66,clearcoat:.18,clearcoatRoughness:.38,...carbonMaps,bumpScale:.0025});
      const metal = new THREE.MeshStandardMaterial({color:0x7d8a91,metalness:.72,roughness:.32});
      const teal = new THREE.MeshStandardMaterial({color:0x168f94,metalness:.42,roughness:.34});
      const led = new THREE.MeshStandardMaterial({color:0x31c8cf,emissive:0x149ca3,emissiveIntensity:.65,roughness:.4});
      const redNav=new THREE.MeshStandardMaterial({color:0xe45846,emissive:0xd3291b,emissiveIntensity:1.6,roughness:.4});
      const greenNav=new THREE.MeshStandardMaterial({color:0x55e9bd,emissive:0x20c999,emissiveIntensity:1.6,roughness:.4});
      const lens = new THREE.MeshPhysicalMaterial({color:0x173744,metalness:.45,roughness:.12,clearcoat:1,clearcoatRoughness:.06});
      const mesh = (g:THREE.BufferGeometry,m:THREE.Material,x:number,y:number,z:number,parent:THREE.Object3D=rig) => {
        const part=new THREE.Mesh(g,m);part.position.set(x,y,z);part.castShadow=true;part.receiveShadow=true;parent.add(part);return part;
      };
      // Chamfered fuselage, nose pointing along -Z.
      const shape=new THREE.Shape();
      shape.moveTo(-.15,-.35);shape.lineTo(.15,-.35);shape.lineTo(.24,-.22);shape.lineTo(.23,.22);
      shape.lineTo(.14,.31);shape.lineTo(-.14,.31);shape.lineTo(-.23,.22);shape.lineTo(-.24,-.22);shape.closePath();
      const hull=new THREE.ExtrudeGeometry(shape,{depth:.12,bevelEnabled:true,bevelThickness:.035,bevelSize:.025,bevelSegments:2,steps:1});
      hull.rotateX(-Math.PI/2);
      mesh(hull,shell,0,.12,0);
      mesh(new THREE.BoxGeometry(.37,.105,.48),carbon,0,.09,0);
      // Illustrative mechanical paneling stays inside the established airframe envelope.
      for(const side of [-1,1]){
        mesh(new THREE.BoxGeometry(.018,.035,.28),metal,side*.174,.10,.01);
        for(let i=0;i<5;i++)mesh(new THREE.BoxGeometry(.018,.025,.013),carbon,side*.186,.10,-.09+i*.045);
        mesh(new THREE.BoxGeometry(.065,.012,.22),carbon,side*.09,.263,.015);
      }
      mesh(new THREE.BoxGeometry(.18,.018,.13),metal,0,.027,.12);
      // Compact survey payload housing, optical head and landing runners.
      // Visual housing is illustrative; the simulated ray pattern remains authoritative.
      mesh(new THREE.BoxGeometry(.21,.035,.24),carbon,0,.29,.02);
      const surveyHead=mesh(new THREE.CylinderGeometry(.062,.066,.034,24),metal,0,.324,.02);surveyHead.name="survey-sensor-housing";
      mesh(new THREE.CylinderGeometry(.065,.065,.016,24),lens,0,.338,.02);
      mesh(new THREE.BoxGeometry(.18,.012,.02),led,0,.19,-.36);
      mesh(new THREE.BoxGeometry(.18,.13,.14),carbon,0,.105,-.34);
      for(const x of [-.145,.145])mesh(new THREE.BoxGeometry(.045,.022,.49),carbon,x,.012,0);
      for(const x of [-.12,.12])mesh(new THREE.BoxGeometry(.022,.025,.18),metal,x,.245,.01);
      const cameraLens=mesh(new THREE.CylinderGeometry(.052,.065,.045,20),lens,0,.105,-.43);
      cameraLens.rotation.x=Math.PI/2;
      mesh(new THREE.TorusGeometry(.053,.006,8,24),metal,0,.105,-.451);
      for(const x of [-.145,.145])for(const z of [-.19,.19]){
        mesh(new THREE.CylinderGeometry(.012,.012,.008,8),metal,x,.279,z);
        mesh(new THREE.BoxGeometry(.045,.07,.07),carbon,x,.035,z);
      }
      const bladeShape=new THREE.Shape();
      bladeShape.moveTo(.018,-.015);bladeShape.quadraticCurveTo(.12,-.052,.26,-.033);
      bladeShape.quadraticCurveTo(.32,-.02,.315,.012);bladeShape.quadraticCurveTo(.21,.052,.09,.026);
      bladeShape.lineTo(.018,.012);bladeShape.closePath();
      const bladeGeometry=new THREE.ExtrudeGeometry(bladeShape,{depth:.008,bevelEnabled:false});
      for(const x of [-.51,.51])for(const z of [-.46,.46]){
        const arm=mesh(new THREE.BoxGeometry(Math.hypot(x,z)*.82,.065,.105),carbon,x*.57,.12,z*.57);
        arm.rotation.y=-Math.atan2(z,x);
        mesh(new THREE.CylinderGeometry(.076,.085,.12,16),carbon,x,.16,z);
        mesh(new THREE.CylinderGeometry(.073,.073,.035,16),metal,x,.23,z);
        mesh(new THREE.CylinderGeometry(.078,.078,.012,16),teal,x,.19,z);
        for(let j=0;j<4;j++){const a=j*Math.PI/2;mesh(new THREE.CylinderGeometry(.006,.006,.008,8),metal,x+.055*Math.cos(a),.252,z+.055*Math.sin(a));}
        // Position lamps are illustrative airframe details, not regulatory certification.
        mesh(new THREE.BoxGeometry(.09,.035,.065),x<0?redNav:greenNav,x,.13,z+Math.sign(z)*.075);
        const mount=new THREE.Group();mount.position.set(x,.26,z);mount.rotation.x=-Math.PI/2;rig.add(mount);
        const rotor=new THREE.Group();mount.add(rotor);
        mesh(new THREE.CylinderGeometry(.035,.035,.02,12).rotateX(Math.PI/2),metal,0,0,0,rotor);
        const bladeMaterial=carbon.clone(),tipMaterial=teal.clone();
        for(const m of [bladeMaterial,tipMaterial]){m.transparent=true;m.depthWrite=false;}
        const blades:THREE.Mesh[]=[];
        for(const angle of [0,Math.PI]){
          const blade=mesh(bladeGeometry,bladeMaterial,0,0,0,rotor);blade.rotation.z=angle;blade.name="rotor-blade";
          const tip=mesh(new THREE.BoxGeometry(.035,.035,.009),tipMaterial,Math.cos(angle)*.29,Math.sin(angle)*.29,.004,rotor);tip.castShadow=false;
          blades.push(blade,tip);
        }
        const blur=addRotorBlur(rotor,.32,"z");
        rotorParts.push({node:rotor,axis:"z",direction:Math.sign(x*z),motor:createRotorMotorState(),blur,blades,bladeMaterials:[bladeMaterial,tipMaterial]});
      }
      // Only fixed airframe children share a draw call. Rotor subtrees and
      // the named survey housing retain their separate transforms/identity.
      const airframeCounts=batchRigidAndroidMeshes(rig,{rootOnly:true,preserveNamed:true,batchName:"Rigid quadrotor material batch"});

 return {rig,rotorParts,airframeCounts};
}
