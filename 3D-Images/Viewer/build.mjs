// Optional offline viewer rebuild. Run from the project root after installing esbuild.
import { build } from "esbuild";
import { readFileSync as read, readdirSync, writeFileSync as write, copyFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve, dirname } from "node:path";
const out = dirname(fileURLToPath(import.meta.url)), root = resolve(out, "../..");
const scenes = resolve(root, "scripts/models"), models = resolve(root,"public/models");
const glb = {};
for (const name of readdirSync(models).filter(n => n.endsWith(".glb"))) {
  glb[name.slice(0,-4)] = "data:model/gltf-binary;base64," + read(resolve(models,name)).toString("base64");
}
// file:// browsers block fetch of neighbouring GLBs. Embed exactly those bytes in the offline bundle.
const orig = read(resolve(scenes,"dental-scene.js"),"utf8");
const code = orig.replace('"/models/" + name + ".glb"',"embeddedGLB[name]");
if (code === orig) throw Error("Check the asset URL in dental-scene.js");
await build({
  stdin: { contents: 'const embeddedGLB=' + JSON.stringify(glb) + ';\n' + code,
           loader:'js',resolveDir:scenes,sourcefile:"offline.js" },
  outfile:resolve(out,"offline.js"), platform:'browser', bundle:true, minify:true, format:"iife"
});
copyFileSync(resolve(root,"node_modules/three/LICENSE"),resolve(out,"three-license.txt"));
