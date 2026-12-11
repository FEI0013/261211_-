import fs from 'node:fs';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
for (const [name,version] of [['font-awesome','4.7.0'],['bootstrap','3.4.1']]) {
  const metaResponse = await fetch('https://registry.npmjs.org/'+name+'/'+version); if (!metaResponse.ok) throw new Error('Registry metadata '+metaResponse.status); const meta = await metaResponse.json();
  const expected = name==='font-awesome'?'sha512-U6kGnykA/6bFmg1M/oT9EkFeIYv7JlX3bozwQJWiiLz6L0w3F5vBVPxHlwyX/vtNq1ckcpRKOB9f2Qal/VtFpg==':'sha512-yN5oZVmRCwe5aKwzRj6736nSmKDX7pLYwsXiCj/EYmo16hODaBiT4En5btW/jhBF/seV+XMx3aYwukYC3A49DA==';
  if(meta.dist.integrity!==expected||meta.dist.tarball!=='https://registry.npmjs.org/'+name+'/-/'+name+'-'+version+'.tgz')throw new Error('Unexpected pinned package source');
  const response = await fetch(meta.dist.tarball); if (!response.ok) throw new Error('Package '+response.status); const bytes = Buffer.from(await response.arrayBuffer());
  if (meta.dist.integrity) { const [algorithm,digest] = meta.dist.integrity.split('-'); if (crypto.createHash(algorithm).update(bytes).digest('base64') !== digest) throw new Error('Integrity mismatch'); }
  else if (crypto.createHash('sha1').update(bytes).digest('hex') !== meta.dist.shasum) throw new Error('Integrity mismatch');
  const tar = zlib.gunzipSync(bytes), root = '.demo-runtime/icon-sources/'+name+'-'+version; fs.mkdirSync(root,{recursive:true}); const names = [];
  for (let offset=0;offset+512<=tar.length;) {
    const file = tar.subarray(offset,offset+100).toString().replace(/\0.*$/s,''), size = parseInt(tar.subarray(offset+124,offset+136).toString().replace(/\0.*$/s,'').trim()||'0',8);
    if (!file) break;
    const wanted = name==='font-awesome'?['package/css/font-awesome.css','package/fonts/fontawesome-webfont.woff2','package/HELP-US-OUT.txt']:['package/dist/css/bootstrap.css','package/dist/fonts/glyphicons-halflings-regular.woff2','package/LICENSE'];
    if (wanted.includes(file)) {
      names.push(file); const short = file.replace(/^package\//,'');
      if (short.split('/').includes('..')) throw new Error('Unsafe package path');
      const output = root+'/'+short; fs.mkdirSync(output.slice(0,output.lastIndexOf('/')),{recursive:true}); fs.writeFileSync(output,tar.subarray(offset+512,offset+512+size));
    }
    offset += 512+Math.ceil(size/512)*512;
  }
  fs.writeFileSync(root+'/package-source.json',JSON.stringify({name,version,tarball:meta.dist.tarball,integrity:meta.dist.integrity??null,shasum:meta.dist.shasum,license:meta.license},null,2)+'\n');
  console.log({name,version,files:names});
}
