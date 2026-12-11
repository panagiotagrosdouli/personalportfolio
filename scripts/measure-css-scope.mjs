import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {gzipSync,brotliCompressSync} from "node:zlib";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";

// The comparison uses the same authored CSS, Tailwind compiler and optimization
// settings. Only candidate discovery changes. Neither output is used to
// manipulate Lighthouse; the regular Next build consumes the tracked CSS.
const source=await readFile("app/globals.css","utf8");
const scoped="@import \"tailwindcss\" source(none);\n/* Compile utility candidates from runtime UI sources, not tests or research artifacts. */\n@source \"./\";\n@source \"../components\";\n@source \"../data\";\n@source \"../lib\";";
if(!source.startsWith(scoped))throw Error("Unexpected scoped stylesheet prefix");
const original=source.replace(scoped,'@import "tailwindcss";');
async function compile(css,name){
 const result=await postcss([tailwind({base:process.cwd(),optimize:true})]).process(css,{from:resolve("app",name+".css")});
 let rules=0;result.root.walkRules(()=>{rules++;});
 const bytes=Buffer.from(result.css);
 return {css:result.css,rawBytes:bytes.length,gzipBytes:gzipSync(bytes).length,brotliBytes:brotliCompressSync(bytes).length,rules};
}
const before=await compile(original,"__scope_auto_comparison");
const after=await compile(source,"__scope_explicit_comparison");
// Critical layout/accessibility utilities are representative smoke checks.
// All production UI source directories remain registered; browser audit
// still checks all routes, modes, themes and screen sizes.
for(const token of [".flex",".grid",".min-w-0",".sr-only",".rounded-lg"]){
 if(before.css.includes(token)&&!after.css.includes(token))throw Error("Missing expected generated utility: "+token);
}
const metrics=({rawBytes,gzipBytes,brotliBytes,rules})=>({rawBytes,gzipBytes,brotliBytes,rules});
console.log("CSS_SOURCE_SCOPE_COMPARISON "+JSON.stringify({before:metrics(before),after:metrics(after),rawBytesSaved:before.rawBytes-after.rawBytes,gzipBytesSaved:before.gzipBytes-after.gzipBytes,brotliBytesSaved:before.brotliBytes-after.brotliBytes}));
if(after.rawBytes>before.rawBytes)throw Error("Explicit source scope increased generated CSS size");
