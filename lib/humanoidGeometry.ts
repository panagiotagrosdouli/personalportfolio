/** Authored illustrative android geometry, metres, not vendor dimensions.
 * Share the link and sole dimensions between the visual rig and reference IK. */
export const ANDROID_HIP_OFFSET=.105;
export const ANDROID_THIGH=.40,ANDROID_SHIN=.39,ANDROID_ANKLE_HEIGHT=.12;
export const ANDROID_SOLE_WIDTH=.142,ANDROID_SOLE_LENGTH=.26,ANDROID_SOLE_THICKNESS=.038,ANDROID_SOLE_Z=.055;
export const ANDROID_HIP_ROOT_HEIGHT=ANDROID_THIGH+ANDROID_SHIN+ANDROID_ANKLE_HEIGHT;
export const ANDROID_SOLE_Y=-ANDROID_ANKLE_HEIGHT+ANDROID_SOLE_THICKNESS/2;
// Interior points of the flat underside, inside the rounded-corner bevel.
export const ANDROID_SOLE_POINTS=[[-.045,-ANDROID_ANKLE_HEIGHT,ANDROID_SOLE_Z-.09],[.045,-ANDROID_ANKLE_HEIGHT,ANDROID_SOLE_Z-.09],[-.045,-ANDROID_ANKLE_HEIGHT,ANDROID_SOLE_Z+.09],[.045,-ANDROID_ANKLE_HEIGHT,ANDROID_SOLE_Z+.09]] as const;
