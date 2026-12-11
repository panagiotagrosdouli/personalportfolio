import type {Scene} from "three";
/** A sensor submission batch has one capture-time world pose. Avoid repeated
 * scene-wide world-matrix traversals for RGB, depth and forward passes.
 * Call only after all scene transforms for the batch have been assigned.
 * Cameras remain independently updated by the renderer. Restore before
 * yielding to async readback callbacks or rendering another scene pose. */
export function freezeSensorSceneMatrices(scene:Scene){
 const previous=scene.matrixWorldAutoUpdate;
 if(previous)scene.updateMatrixWorld();
 scene.matrixWorldAutoUpdate=false;
 return ()=>{scene.matrixWorldAutoUpdate=previous;};
}
