'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto'),cp=require('child_process'),os=require('os');
const root=path.resolve(__dirname,'../../../..'),pmc=path.join(root,'07_工程代码/services/pmc'),components=path.join(root,'07_工程代码/frontend/component-system'),demo=path.join(root,'06_原型与演示/独立服务原型');
const work=path.join(pmc,'.runtime/unified-component-build'),id=new Date().toISOString().replace(/[:.]/g,'-')+'-'+crypto.randomBytes(4).toString('hex'),runDir=path.join(work,'runs',id);
const candidate=path.join(runDir,'prototypes'),out=path.join(runDir,'pmc'),evidence=path.join(runDir,'evidence');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),read=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''));
const git=(...args)=>cp.execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
function writeJson(file,value){const temp=file+'.'+id+'.tmp';fs.writeFileSync(temp,JSON.stringify(value,null,2)+'\n');fs.renameSync(temp,file)}
let stage='初始化',ownsLock=false;
const state={runId:id,startedAt:new Date().toISOString(),result:'构建中',scope:'本地隔离候选；不代表已发布',candidate:path.relative(work,runDir)};
function publishState(){writeJson(path.join(runDir,'receipt.json'),state);const latest=path.join(work,'latest-attempt.json');if(!fs.existsSync(latest)||read(latest).runId===id){writeJson(latest,state);writeJson(path.join(work,'receipt.json'),state)}}
function run(label,cmd,args,cwd,env){stage=label;console.log('\n['+label+']');const r=cp.spawnSync(cmd,args,{cwd,env,stdio:'inherit',shell:process.platform==='win32'&&/\.cmd$/i.test(cmd)});if(r.error||r.status!==0)throw Error(label+' 失败：'+(r.error?.message||r.status));}
function versions(env,componentDir=components,pmcDir=pmc){stage='直接依赖版本校验';const r=cp.spawnSync('python',[path.join(pmc,'scripts/verify-build-versions.py'),'--component',componentDir,'--pmc',pmcDir],{cwd:pmc,env,encoding:'utf8'});if(r.error||r.status!==0)throw Error('直接依赖版本校验失败：'+(r.error?.message||r.stderr||r.stdout));return JSON.parse(r.stdout)}
function verifyLock(lock){
 if(read(path.join(components,'package.json')).version!==lock.version)throw Error('组件版本号与锁文件不一致');
 for(const [p,expected] of [[lock.componentPath,lock.componentTree],['07_工程代码/frontend/product-panel',lock.productTree],[lock.shellPath,lock.appShellBlob]]){
  if(git('rev-parse','HEAD:'+p)!==expected)throw Error('锁定对象不匹配：'+p);
  if(cp.spawnSync('git',['diff','--quiet','HEAD','--',p],{cwd:root}).status!==0||git('ls-files','--others','--exclude-standard','--',p))throw Error('锁定源码存在改动：'+p);
 }
}
function snapshot(){
 const dirs=['07_工程代码/services/pmc','06_原型与演示/独立服务原型','01_项目总控/执行计划/顶配版/业务架构与模块交付','07_工程代码/frontend/component-system','07_工程代码/frontend/product-panel'];
 const names=cp.execFileSync('git',['ls-files','-z','--cached','--others','--exclude-standard','--',...dirs],{cwd:root}).toString('utf8').split('\0').filter(Boolean).sort();
 return names.map(name=>{const f=path.join(root,name);if(!fs.existsSync(f))throw Error('构建源码缺失：'+name);return {path:name,sha256:sha(fs.readFileSync(f))}});
}
function verifyInputs(inputs,base){for(const entry of inputs){const file=path.resolve(base,entry.path);if(!fs.existsSync(file)||sha(fs.readFileSync(file))!==entry.sha256)throw Error('构建输入不一致：'+entry.path)}}
function verifyComponentCopy(copy){
 const files=cp.execFileSync('git',['ls-files','-z','--',lockPath()],{cwd:root}).toString('utf8').split('\0').filter(Boolean);
 for(const name of files){const relative=path.relative(components,path.join(root,name)),target=path.join(copy,relative);if(!fs.existsSync(target)||sha(fs.readFileSync(target))!==sha(fs.readFileSync(path.join(root,name))))throw Error('隔离组件源码与锁定源码不一致：'+name)}
}
function lockPath(){return '07_工程代码/frontend/component-system'}
function artifactFiles(dir,relative=''){return fs.readdirSync(path.join(dir,relative),{withFileTypes:true}).flatMap(e=>e.isDirectory()?artifactFiles(dir,path.join(relative,e.name)):[{path:path.join(relative,e.name).replace(/\\/g,'/'),sha256:sha(fs.readFileSync(path.join(dir,relative,e.name)))}]);}
function main(){
 fs.mkdirSync(runDir,{recursive:true});fs.mkdirSync(evidence,{recursive:true});
 writeJson(path.join(work,'latest-attempt.json'),state);publishState();
 try{
  stage='并发检查';fs.mkdirSync(path.join(work,'active.lock'));ownsLock=true;
  const lock=read(path.join(pmc,'component-lock.json'));stage='源码版本校验';verifyLock(lock);
  const env={...process.env};for(const x of ['HOREY_SOURCE_ROOT','HOREY_COMPONENT_ROOT','HOREY_COMPONENT_MODULES','HOREY_BUILD_MODULES','HOREY_NODE_MODULES','HOREY_PANEL_ROOT','HOREY_PROTOTYPE_ROOT','PMC_BUILD_OUT','PMC_BUILD_EVIDENCE'])delete env[x];
  stage='记录构建输入';const initial=snapshot();writeJson(path.join(evidence,'source-snapshot.json'),initial);
  const pnpm=process.platform==='win32'?'pnpm.cmd':'pnpm',npm=process.platform==='win32'?'npm.cmd':'npm';
  stage='定位组件依赖缓存';const storeResult=cp.spawnSync(pnpm,['store','path'],{cwd:components,env,encoding:'utf8',shell:process.platform==='win32'});if(storeResult.error||storeResult.status!==0)throw Error('无法定位 pnpm 缓存');const storeRoot=path.dirname(storeResult.stdout.trim());
  const isolatedRoot=fs.mkdtempSync(path.join(os.tmpdir(),'horey-build-'));
  const isolatedComponent=path.join(isolatedRoot,'component'),isolatedPmc=path.join(isolatedRoot,'pmc');
  writeJson(path.join(evidence,'dependency-workspace.json'),{root:isolatedRoot,component:isolatedComponent,pmc:isolatedPmc});
  fs.cpSync(components,isolatedComponent,{recursive:true,filter:src=>{const rel=path.relative(components,src).split(path.sep)[0];return !['node_modules','dist','test-results','.demo-runtime','tsconfig.tsbuildinfo'].includes(rel)}});
  verifyComponentCopy(isolatedComponent);
  fs.mkdirSync(isolatedPmc,{recursive:true});for(const f of ['package.json','package-lock.json'])fs.copyFileSync(path.join(pmc,f),path.join(isolatedPmc,f));
  run('从锁文件隔离安装组件依赖',pnpm,['install','--frozen-lockfile','--offline','--ignore-scripts','--package-import-method=copy','--verify-store-integrity','--store-dir='+storeRoot],isolatedComponent,env);
  run('从锁文件隔离安装 PMC 依赖',npm,['ci','--offline','--ignore-scripts','--no-audit','--no-fund'],isolatedPmc,env);
  const installed=versions(env,isolatedComponent,isolatedPmc);writeJson(path.join(evidence,'dependency-versions.json'),installed);
  for(const name of ['check:architecture','check:usage','test','check:menus'])run('组件 '+name,pnpm,[name],isolatedComponent,env);
  run('本地发布与回退测试','python',['-m','unittest','tests/test_local_release.py','-v'],isolatedComponent,env);
  run('原工程组件采用检查',pnpm,['check:adoption'],components,env);
  run('组件 TypeScript 检查',pnpm,['exec','tsc','-b'],isolatedComponent,env);
  run('组件隔离构建',pnpm,['exec','vite','build','--base=./','--outDir',path.join(runDir,'component')],isolatedComponent,{...env,VITE_COMPONENT_BUILD_ID:id});
  verifyLock(lock);
  run('三模块独立原型构建',process.execPath,['build-single.cjs',candidate],demo,{...env,HOREY_COMPONENT_ROOT:isolatedComponent,HOREY_COMPONENT_MODULES:path.join(isolatedComponent,'node_modules'),HOREY_BUILD_MODULES:path.join(isolatedPmc,'node_modules')});
  const manifest=read(path.join(candidate,'BUILD-MANIFEST.json'));verifyInputs(manifest.inputs,root);
  for(const item of manifest.outputs)if(sha(fs.readFileSync(path.join(candidate,item.file)))!==item.sha256)throw Error('原型产物不一致：'+item.file);
  // ESM ignores NODE_PATH; resolve bare imports from the verified isolated PMC install.
  const bootstrap=require('node:url').pathToFileURL(path.join(pmc,'scripts/isolated-pmc-bootstrap.mjs')).href;
  const testEnv={...env,NODE_OPTIONS:'--import='+bootstrap,HOREY_PMC_TEST_SOURCE:pmc,HOREY_PMC_TEST_ISOLATED:isolatedPmc};
  run('PMC 测试',npm,['test'],pmc,testEnv);
  const buildEnv={...env,HOREY_COMPONENT_ROOT:isolatedComponent,HOREY_NODE_MODULES:path.join(isolatedPmc,'node_modules'),HOREY_PROTOTYPE_ROOT:candidate,PMC_BUILD_OUT:out,PMC_BUILD_EVIDENCE:evidence,PMC_BUILD_ID:id};
  run('PMC 隔离构建',npm,['run','build'],pmc,buildEnv);
  run('PMC 静态校验','python',['verify_static.py'],pmc,buildEnv);
  run('PMC 附件校验','python',['verify_attachments.py'],pmc,buildEnv);
  stage='复核构建输入';verifyLock(lock);verifyInputs(manifest.inputs,root);verifyInputs(read(path.join(evidence,'build-inputs.json')).hashes,root);
  verifyComponentCopy(isolatedComponent);
  if(JSON.stringify(installed)!==JSON.stringify(versions(env,isolatedComponent,isolatedPmc)))throw Error('构建过程中直接依赖版本发生改变');
  if(JSON.stringify(initial)!==JSON.stringify(snapshot()))throw Error('构建过程中源码或资料发生改变');
  for(const item of manifest.outputs)if(sha(fs.readFileSync(path.join(out,'prototypes',item.module.toUpperCase()+'.html')))!==item.sha256)throw Error('PMC 内原型不一致：'+item.module);
  const center=path.join(runDir,'component');
  writeJson(path.join(center,'release-manifest.json'),{runId:id,builtAt:new Date().toISOString(),status:'本地构建候选',sourceCommit:git('rev-parse','HEAD'),componentTree:lock.componentTree});
  fs.cpSync(center,path.join(out,'component-center'),{recursive:true});
  const centerFiles=artifactFiles(center).sort((a,b)=>a.path.localeCompare(b.path));verifyInputs(centerFiles,path.join(out,'component-center'));
  const artifacts={};for(const file of ['index.html','app.js','app.css'])artifacts[file]=sha(fs.readFileSync(path.join(out,file)));
  Object.assign(state,{completedAt:new Date().toISOString(),result:'校验通过',sourceCommit:git('rev-parse','HEAD'),sourceWorktreeDirty:!!git('status','--porcelain'),sourceSnapshotSha256:sha(fs.readFileSync(path.join(evidence,'source-snapshot.json'))),lock,artifacts,componentCenter:centerFiles,prototypes:manifest.outputs.map(({module,file,sha256})=>({module,file,sha256})),dependencies:{componentLock:sha(fs.readFileSync(path.join(components,'pnpm-lock.yaml'))),pmcLock:sha(fs.readFileSync(path.join(pmc,'package-lock.json'))),validation:'锁文件驱动离线隔离安装并禁用生命周期脚本；pnpm 校验存储完整性，npm 校验缓存完整性；构建与组件测试使用隔离依赖'}});
  writeJson(path.join(out,'component-build.json'),state);writeJson(path.join(work,'last-success.json'),state);publishState();
  console.log('\n本地候选校验通过：'+runDir);
 }catch(e){Object.assign(state,{completedAt:new Date().toISOString(),result:'失败',stage,error:e.message});publishState();console.error('\n构建失败，回执：'+path.join(runDir,'receipt.json')+'；'+e.message);process.exitCode=1}
 finally{if(ownsLock)fs.rmdirSync(path.join(work,'active.lock'))}
}
module.exports={main};
if(require.main===module)main();
