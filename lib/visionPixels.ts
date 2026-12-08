export type VisionMode="gray"|"sobel"|"threshold";
export function processPixels(input:Uint8ClampedArray,width:number,height:number,mode:VisionMode,threshold=128){
 const count=width*height,gray=new Float32Array(count),out=new Uint8ClampedArray(input.length);
 for(let i=0;i<count;i++)gray[i]=.299*input[i*4]+.587*input[i*4+1]+.114*input[i*4+2];
 let foreground=0;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=y*width+x;
  let v=gray[i];
  if(mode==="threshold")v=v>=threshold?255:0;
  if(mode==="sobel"){
   if(x===0||y===0||x===width-1||y===height-1)v=0;
   else{
    const a=gray[i-width-1],b=gray[i-width],c=gray[i-width+1],d=gray[i-1],f=gray[i+1],g=gray[i+width-1],h=gray[i+width],j=gray[i+width+1];
    v=Math.min(255,Math.hypot(-a+c-2*d+2*f-g+j,-a-2*b-c+g+2*h+j));
   }
  }
  if(v>=threshold)foreground++;
  out[i*4]=out[i*4+1]=out[i*4+2]=v;out[i*4+3]=input[i*4+3];
 }
 return {pixels:out,foregroundFraction:count?foreground/count:0};
}
