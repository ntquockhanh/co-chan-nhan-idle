import { MeshoptSimplifier as S } from "../../node_modules/meshoptimizer/meshopt_simplifier.js"; import fs from "fs";
await S.ready; const f=n=>{const b=fs.readFileSync(n);return b.buffer.slice(b.byteOffset,b.byteOffset+b.length)}; const p=new Float32Array(f("p.bin")),n=new Float32Array(f("n.bin")),t=new Uint32Array(f("t.bin"));
const [o,e]=S.simplifyWithAttributes(t,p,3,n,3,[0.35,0.35,0.35],null,+process.argv[2]*3,0.05,[]); fs.writeFileSync("s.bin",Buffer.from(o.buffer,o.byteOffset,o.byteLength)); console.log(o.length/3,e);
