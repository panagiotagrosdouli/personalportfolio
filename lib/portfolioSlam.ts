// Educational 2-D lidar SLAM: noisy odometry, scan-to-map matching and log-odds occupancy mapping.
export type Pose={x:number;y:number;a:number};
export type Segment=readonly [number,number,number,number];
export type Beam={a:number;r:number;hit:boolean};
export const W=900,H=500,CELL=10,NX=90,NY=50,RANGE=230;
// Photo-inspired courtyard: north facade, east walkway edge, and a tapered lawn island.
// The outer boundary is a simulated safety perimeter, not a surveyed campus boundary.
export const lawn: readonly (readonly [number,number])[] = [[350,145],[690,145],[620,330],[250,330]];
export const walls:Segment[]=[[40,40,860,40],[860,40,860,460],[860,460,40,460],[40,460,40,40],...lawn.map(([x,y],k):Segment=>[x,y,...lawn[(k+1)%lawn.length]])];

const cross=(ax:number,ay:number,bx:number,by:number)=>ax*by-ay*bx;
export function ray(p:Pose,a:number):Beam{const dx=Math.cos(p.a+a),dy=Math.sin(p.a+a);let r=RANGE;for(const [x,y,X,Y] of walls){const sx=X-x,sy=Y-y,d=cross(dx,dy,sx,sy);if(Math.abs(d)<1e-8)continue;const t=cross(x-p.x,y-p.y,sx,sy)/d,u=cross(x-p.x,y-p.y,dx,dy)/d;if(t>=0&&u>=0&&u<=1&&t<r)r=t;}return {a,r,hit:r<RANGE};}
export function scan(p:Pose){return Array.from({length:90},(_,i)=>ray(p,i*Math.PI*2/90));}
export function index(x:number,y:number){const i=Math.floor(x/CELL),j=Math.floor(y/CELL);return i>=0&&i<NX&&j>=0&&j<NY?j*NX+i:-1;}
export function integrate(map:Float32Array,p:Pose,beams:Beam[]){for(const b of beams){const dx=Math.cos(p.a+b.a),dy=Math.sin(p.a+b.a);let prev=-1;for(let r=0;r<b.r-8;r+=5){const k=index(p.x+r*dx,p.y+r*dy);if(k>=0&&k!==prev){map[k]=Math.max(-4,map[k]-.35);prev=k;}}if(b.hit){const k=index(p.x+b.r*dx,p.y+b.r*dy);if(k>=0)map[k]=Math.min(4,map[k]+.85);}}}
export function match(map:Float32Array,odom:Pose,beams:Beam[]):Pose{let best=odom,bestScore=-Infinity;for(const da of [-.08,-.04,0,.04,.08])for(const dx of [-12,-6,0,6,12])for(const dy of [-12,-6,0,6,12]){const p={x:odom.x+dx,y:odom.y+dy,a:odom.a+da};let s=-.025*(dx*dx+dy*dy)-15*da*da;for(let i=0;i<beams.length;i+=3){const b=beams[i];if(!b.hit)continue;const x=p.x+b.r*Math.cos(p.a+b.a),y=p.y+b.r*Math.sin(p.a+b.a);let v=0;for(const [ox,oy] of [[0,0],[CELL,0],[-CELL,0],[0,CELL],[0,-CELL]]){const k=index(x+ox,y+oy);if(k>=0)v=Math.max(v,map[k]*((ox||oy)?0.65:1));}s+=v;}if(s>bestScore){bestScore=s;best=p;}}return best;}
export function canMove(p:Pose){return walls.every(([x,y,X,Y])=>{const dx=X-x,dy=Y-y,t=Math.max(0,Math.min(1,((p.x-x)*dx+(p.y-y)*dy)/(dx*dx+dy*dy)));return Math.hypot(p.x-x-t*dx,p.y-y-t*dy)>19;});}
export const route=[{x:100,y:380},{x:155,y:220},{x:210,y:95},{x:450,y:95},{x:760,y:95},{x:790,y:260},{x:760,y:400},{x:450,y:400},{x:100,y:380}];

// Synthetic camera: project a textured planar scene into a forward pinhole view.
// Pixel-domain Sobel gradient magnitude; independent of the occupancy estimator.
export function cameraFrame(p:Pose,width=160,height=80){
  const rgb=new Uint8ClampedArray(width*height*4), gray=new Float32Array(width*height);
  for(let x=0;x<width;x++){
    const angle=Math.atan((2*x/width-1)*Math.tan(Math.PI/4)), b=ray(p,angle);
    const depth=b.r*Math.cos(angle), half=Math.min(height*2,2200/Math.max(8,depth));
    const hx=p.x+b.r*Math.cos(p.a+angle),hy=p.y+b.r*Math.sin(p.a+angle);
    for(let y=0;y<height;y++){
      const wall=b.hit&&Math.abs(y-height/2)<half;
      const stripe=(Math.floor(hx/18)+Math.floor(hy/18)+Math.floor((y-height/2)/10))%2===0;
      const value=wall?Math.max(35,180-depth*.42)+(stripe?20:0):y<height/2?19:35+Math.floor(y/8)*3;
      const k=y*width+x;gray[k]=value;rgb[k*4]=value*.65;rgb[k*4+1]=value*.95;rgb[k*4+2]=value;rgb[k*4+3]=255;
    }
  }
  const edges=new Uint8ClampedArray(width*height*4);let features=0;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const k=y*width+x;let m=0;
    if(x>0&&x<width-1&&y>0&&y<height-1){const gx=-gray[k-width-1]+gray[k-width+1]-2*gray[k-1]+2*gray[k+1]-gray[k+width-1]+gray[k+width+1];const gy=-gray[k-width-1]-2*gray[k-width]-gray[k-width+1]+gray[k+width-1]+2*gray[k+width]+gray[k+width+1];m=Math.min(255,Math.hypot(gx,gy));}
    if(m>100)features++;edges[k*4]=m*.35;edges[k*4+1]=m;edges[k*4+2]=m;edges[k*4+3]=255;
  }
  return {rgb,edges,features,width,height};
}

// Exact constant-twist integration in simulator units (not calibrated hardware).
export function advancePose(p: Pose, distance: number, turn: number): Pose {
  const half = turn / 2;
  const scale = Math.abs(half) < 1e-8 ? 1 : Math.sin(half) / half;
  return {x:p.x + distance * scale * Math.cos(p.a + half), y:p.y + distance * scale * Math.sin(p.a + half), a:p.a + turn};
}
export function wheelTravel(distance: number, turn: number, radius: number, separation: number) {
  return {left:(distance + separation * turn / 2) / radius, right:(distance - separation * turn / 2) / radius};
}
// Seeded Gaussian range noise, independent of the estimator. No-return beams stay no-return.
export function noisyScan(p: Pose, random: () => number, sigma = 1.2): Beam[] {
  return scan(p).map(b => {
    if (!b.hit) return b;
    const z = Math.sqrt(-2 * Math.log(Math.max(1e-12, random()))) * Math.cos(2 * Math.PI * random());
    const r = Math.max(0, Math.min(RANGE, b.r + sigma * z));
    return {...b, r, hit:r < RANGE};
  });
}

// Shared planar coordinate frame for the sensor world and the 3D laboratory.
export const SCENE_SCALE = 0.012;
export function mapToScene(x:number,y:number) {
  return {x:(x-W/2)*SCENE_SCALE,z:(y-H/2)*SCENE_SCALE};
}

// Local collision prediction using measured ranges and a circular footprint.
// Distances use simulator units; braking envelope includes sensor latency.
export function safeVelocity(beams: Beam[], requested: number, braking = 440, latency = 0.125, radius = 19) {
  if (requested === 0) return 0;
  let clearance = RANGE;
  const direction = requested > 0 ? 1 : -1;
  for (const b of beams) {
    if (!b.hit) continue;
    const longitudinal = direction * b.r * Math.cos(b.a);
    const lateral = Math.abs(b.r * Math.sin(b.a));
    if (longitudinal > 0 && lateral < radius + 5) {
      clearance = Math.min(clearance, longitudinal - Math.sqrt((radius+5)**2-lateral**2));
    }
  }
  const available = Math.max(0,clearance-5);
  const limit = Math.max(0,Math.sqrt((braking*latency)**2+2*braking*available)-braking*latency);
  const magnitude = Math.min(Math.abs(requested),limit);
  return magnitude === 0 ? 0 : direction*magnitude;
}
export function occupancyProbability(logOdds:number) { return 1/(1+Math.exp(-logOdds)); }
export function angleResidual(a:number,b:number) { return Math.atan2(Math.sin(a-b),Math.cos(a-b)); }
