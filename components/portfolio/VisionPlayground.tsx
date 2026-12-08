"use client";
import {useRef,useState,useEffect} from "react";
import {processPixels,type VisionMode} from "@/lib/visionPixels";

export function VisionPlayground(){
 const original=useRef<HTMLCanvasElement>(null),result=useRef<HTMLCanvasElement>(null);
 const [source,setSource]=useState<ImageData|null>(null);
 const [mode,setMode]=useState<VisionMode>("sobel");
 const [threshold,setThreshold]=useState(128);
 const [error,setError]=useState("");
 const [metrics,setMetrics]=useState<{ms:number;fraction:number}|null>(null);
 const request=useRef(0);
 useEffect(()=>{
  if(!source||!original.current||!result.current)return;
  const a=original.current,b=result.current;
  a.width=b.width=source.width;a.height=b.height=source.height;
  a.getContext("2d")?.putImageData(source,0,0);
  const started=performance.now();
  const output=processPixels(source.data,source.width,source.height,mode,threshold);
  const ms=performance.now()-started;
  const ctx=b.getContext("2d");if(!ctx)return;
  const image=ctx.createImageData(source.width,source.height);image.data.set(output.pixels);ctx.putImageData(image,0,0);
  // Report measured processing time, not an estimated model-inference latency.
  const frame=requestAnimationFrame(()=>setMetrics({ms,fraction:output.foregroundFraction}));
  return ()=>cancelAnimationFrame(frame);
 },[source,mode,threshold]);
 async function load(file:File|undefined){
  if(!file)return;
  const id=++request.current;setError("");
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>12*1024*1024){setError("Choose a JPEG, PNG or WebP image up to 12 MB.");return;}
  try{
   const bitmap=await createImageBitmap(file);
   try{
    if(id!==request.current)return;
    const scale=Math.min(1,768/Math.max(bitmap.width,bitmap.height));
    const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    const ctx=canvas.getContext("2d");if(!ctx)throw Error("Canvas unavailable");
    ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);setSource(ctx.getImageData(0,0,canvas.width,canvas.height));
   }finally{bitmap.close();}
  }catch{if(id===request.current)setError("Image could not be decoded in this browser.");}
 }
 function sample(){
  ++request.current;setError("");
  const canvas=document.createElement("canvas");canvas.width=640;canvas.height=360;const c=canvas.getContext("2d");if(!c)return;
  c.fillStyle="#a5c4d2";c.fillRect(0,0,640,360);c.fillStyle="#49535a";c.fillRect(0,180,640,180);
  c.fillStyle="#f1eee0";for(let i=0;i<8;i++)c.fillRect(30+i*75,235,38,12);
  c.fillStyle="#c97543";c.fillRect(65,195,170,75);c.fillStyle="#26343d";c.fillRect(100,205,100,24);
  c.beginPath();c.arc(380,155,15,0,Math.PI*2);c.fill();c.fillRect(367,173,26,65);
  c.strokeStyle="#26343d";c.lineWidth=8;c.beginPath();c.moveTo(374,230);c.lineTo(360,270);c.moveTo(386,230);c.lineTo(400,270);c.stroke();
  setSource(c.getImageData(0,0,640,360));
 }
 return <section className="clean-section" aria-labelledby="vision-title">
 <p className="clean-label">Interactive engineering · Classical computer vision</p><h2 id="vision-title" className="mt-3 font-serif text-3xl font-semibold">Computer Vision Playground</h2>
 <p className="mt-3 max-w-3xl text-sm leading-7 text-[var(--clean-muted)]">Run grayscale conversion, Sobel gradient magnitude and intensity-threshold segmentation on your own image. Processing stays in your browser. This is classical image processing, not a trained object detector.</p>
 <div className="mt-5 flex flex-wrap items-end gap-4"><label className="text-sm font-semibold">Choose an image<input className="mt-2 block max-w-full" type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>void load(e.target.files?.[0])}/></label><button className="clean-primary" type="button" onClick={sample}>Try synthetic sample</button>
 <label className="text-sm font-semibold">Operation<select className="mt-2 block rounded border border-[var(--line)] bg-[var(--background)] p-2" value={mode} onChange={e=>setMode(e.target.value as VisionMode)}><option value="sobel">Sobel edges</option><option value="threshold">Intensity segmentation</option><option value="gray">Grayscale</option></select></label>
 <label className="text-sm font-semibold">Intensity threshold: {threshold}<input className="mt-2 block" type="range" min="0" max="255" value={threshold} onChange={e=>setThreshold(Number(e.target.value))}/></label></div>
 {error&&<p role="alert" className="mt-3 text-sm">{error}</p>}
 {!source&&<p className="mt-6 text-sm text-[var(--clean-muted)]">Choose an image or load the synthetic example to begin.</p>}
 <div className={source?"mt-6 grid gap-4 md:grid-cols-2":"hidden"}><figure><figcaption className="clean-label mb-2">Input</figcaption><canvas ref={original} className="w-full rounded-lg border border-[var(--line)]" aria-label="Original image"/></figure><figure><figcaption className="clean-label mb-2">Processed output</figcaption><canvas ref={result} className="w-full rounded-lg border border-[var(--line)]" aria-label="Processed image"/></figure></div>
 {source&&metrics&&<p className="mt-4 text-sm" role="status">{source.width} × {source.height} pixels · {metrics.ms.toFixed(1)} ms processing · {(metrics.fraction*100).toFixed(1)}% pixels at or above threshold</p>}
 </section>
}
