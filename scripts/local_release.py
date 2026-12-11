"""Publish or roll back a verified local PMC/component candidate; no database or network writes."""
import argparse, datetime, hashlib, json, os, pathlib, re, shutil, urllib.request
from contextlib import contextmanager

FILES=('app.js','app.css','component-build.json','prototypes/PIM.html','prototypes/PLM.html','prototypes/HCM.html','index.html')
def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()
def safe(root, name):
    p=(root/name).resolve()
    if not p.is_relative_to(root) or p==root: raise ValueError('路径越界: '+str(name))
    return p
def tree(root):
    result={}
    for p in sorted(root.rglob('*')):
        if p.is_symlink(): raise ValueError('禁止符号链接: '+str(p))
        if p.is_file(): result[p.relative_to(root).as_posix()]=digest(p)
    return result
def save(p, data):
    tmp=p.with_name(p.name+'.tmp');tmp.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf8');os.replace(tmp,p)
def inspect(target):
    return {'files':{f:digest(safe(target,f)) if safe(target,f).is_file() else None for f in FILES},
            'center':tree(target/'component-center') if (target/'component-center').is_dir() else None}
def verify_candidate(root, receipt):
    for f,v in receipt['artifacts'].items():
        if digest(safe(root,f))!=v:raise ValueError('候选文件摘要不符: '+f)
    if json.loads((root/'component-build.json').read_text(encoding='utf8'))['runId']!=receipt['runId']:raise ValueError('候选回执编号不符')
    for item in receipt['prototypes']:
        if digest(safe(root,'prototypes/'+item['module'].upper()+'.html'))!=item['sha256']:raise ValueError('原型摘要不符: '+item['module'])
    actual=tree(root/'component-center')
    expected={x['path']:x['sha256'] for x in receipt['componentCenter']}
    if actual!=expected:raise ValueError('组件中心清单不符')
def check_http(url,target):
    with urllib.request.urlopen(url.rstrip('/')+'/index.html',timeout=10) as r: remote=r.read()
    if hashlib.sha256(remote).hexdigest()!=digest(target/'index.html'):raise ValueError('HTTP 入口与目标目录不一致')
def copy_atomic(src,dst,token):
    dst.parent.mkdir(parents=True,exist_ok=True)
    temp=dst.with_name(dst.name+'.candidate-'+token)
    if temp.exists():raise ValueError('临时文件已存在: '+str(temp))
    shutil.copyfile(src,temp);os.replace(temp,dst)
@contextmanager
def target_lock(target):
    lock=target/'.component-release.lock'
    lock.mkdir()
    try:yield
    finally:lock.rmdir()
def publish(candidate, target, ledger, url):
    with target_lock(target):return _publish(candidate,target,ledger,url)
def _publish(candidate, target, ledger, url):
    receipt=json.loads((candidate/'component-build.json').read_text(encoding='utf8'))
    rid=receipt.get('runId','')
    if receipt.get('result')!='校验通过' or not re.fullmatch(r'[A-Za-z0-9-]+',rid):raise ValueError('候选未通过或运行编号无效')
    if receipt.get('sourceWorktreeDirty') is not False:raise ValueError('候选源码存在未提交改动或无法确认，禁止发布')
    verify_candidate(candidate,receipt)
    check_http(url,target)
    old_history=target/'component-center/release-history.json'
    history=json.loads(old_history.read_text(encoding='utf8')) if old_history.is_file() else []
    if not isinstance(history,list):raise ValueError('历史记录格式无效')
    version=receipt.get('lock',{}).get('version')
    source_tree=receipt.get('lock',{}).get('componentTree')
    if not version or not source_tree:raise ValueError('候选缺少组件版本或源码树')
    if any(x.get('action')=='本地发布' and x.get('version')==version and x.get('componentTree') not in (None,source_tree) for x in history):raise ValueError('相同版本号已绑定不同组件源码，禁止发布')
    event=ledger/rid
    if event.exists():raise ValueError('发布编号已存在: '+rid)
    event.mkdir(parents=True);before=inspect(target)
    backup=event/'before';backup.mkdir()
    for f in FILES:
        if before['files'][f] is None:raise ValueError('目标缺少既有文件: '+f)
        dest=backup/f;dest.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(safe(target,f),dest)
    if before['center'] is None:raise ValueError('缺少当前组件中心，需先手动确认初次部署')
    shutil.copytree(target/'component-center',backup/'component-center')
    if inspect(backup)!=before:raise ValueError('备份校验失败')
    published=event/'published';published.mkdir()
    for f in FILES:
        dest=published/f;dest.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(safe(candidate,f),dest)
        if digest(dest)!=digest(safe(candidate,f)):raise ValueError('发布文件保全失败: '+f)
    retained=target/('component-center-previous-'+rid); staged=target/('component-center-staged-'+rid)
    if retained.exists() or staged.exists():raise ValueError('候选或备份目录已存在')
    shutil.copytree(candidate/'component-center',staged)
    if tree(staged)!={x['path']:x['sha256'] for x in receipt['componentCenter']}:raise ValueError('候选复制不一致')
    published_at=datetime.datetime.now(datetime.timezone.utc).isoformat()
    history.append({'runId':rid,'action':'本地发布','at':published_at,'version':receipt.get('lock',{}).get('version','未记录'),'sourceCommit':receipt.get('sourceCommit','未记录'),'componentTree':receipt.get('lock',{}).get('componentTree','未记录')})
    save(staged/'release-history.json',history)
    expected_center={x['path']:x['sha256'] for x in receipt['componentCenter']}
    expected_center['release-history.json']=digest(staged/'release-history.json')
    pending={'id':rid,'state':'准备中','target':str(target),'url':url,'before':before,'retained':str(retained),'createdAt':datetime.datetime.now(datetime.timezone.utc).isoformat()}
    save(event/'receipt.json',pending)
    if inspect(target)!=before:raise ValueError('发布前目标发生变化，已停止')
    try:
        os.replace(target/'component-center',retained);os.replace(staged,target/'component-center')
        for f in FILES:copy_atomic(safe(candidate,f),safe(target,f),rid)
        after=inspect(target)
        for f in FILES:
            if after['files'][f]!=digest(safe(candidate,f)):raise ValueError('发布后文件不一致: '+f)
        if after['center']!=expected_center:raise ValueError('发布后组件中心不一致')
        check_http(url,target)
        pending.update(state='已发布',after=after,publishedAt=datetime.datetime.now(datetime.timezone.utc).isoformat());save(event/'receipt.json',pending)
    except Exception:
        try:
            now=inspect(target)
            for f in FILES:
                if now['files'][f] not in (before['files'][f],digest(safe(candidate,f))):raise ValueError('目标文件被其他操作更改: '+f)
            if now['center'] not in (before['center'],expected_center,None):raise ValueError('组件中心被其他操作更改')
            if retained.exists():
                if tree(retained)!=before['center']:raise ValueError('原组件中心备份被更改')
                if (target/'component-center').exists():os.replace(target/'component-center',target/('component-center-failed-'+rid))
                os.replace(retained,target/'component-center')
            for f in FILES:copy_atomic(safe(backup,f),safe(target,f),'restore-'+rid)
            if inspect(target)!=before:raise ValueError('恢复后校验失败')
            pending['state']='发布失败，已恢复'
        except Exception as restore_error:
            pending.update(state='发布中断，需人工核验',restoreError=str(restore_error))
        save(event/'receipt.json',pending);raise
    print('本地发布完成；回执:',event/'receipt.json')
def rollback(event, target, url):
    with target_lock(target):return _rollback(event,target,url)
def _rollback(event, target, url):
    rec=json.loads((event/'receipt.json').read_text(encoding='utf8'));rid=rec['id']
    if rec['state']!='已发布' or rec['target']!=str(target):raise ValueError('回执状态或目标不符')
    check_http(url,target)
    if inspect(target)!=rec['after']:raise ValueError('当前文件与发布回执不一致，禁止覆盖')
    backup=event/'before'
    if inspect(backup)!=rec['before']:raise ValueError('回退备份不完整')
    retained=pathlib.Path(rec['retained']).resolve()
    if retained.parent!=target or not retained.is_dir() or tree(retained)!=rec['before']['center']:raise ValueError('组件中心回退目录不符')
    displaced=target/('component-center-rollback-preserved-'+rid)
    if displaced.exists():raise ValueError('回退保留目录已存在')
    try:
        os.replace(target/'component-center',displaced);os.replace(retained,target/'component-center')
        for f in FILES:copy_atomic(safe(backup,f),safe(target,f),'rollback-'+rid)
        if inspect(target)!=rec['before']:raise ValueError('回退后文件不一致')
        check_http(url,target)
        rolled_back=datetime.datetime.now(datetime.timezone.utc).isoformat()
        history_file=target/'component-center/release-history.json'
        history=json.loads(history_file.read_text(encoding='utf8')) if history_file.is_file() else []
        history.append({'runId':rid,'action':'本地回退','at':rolled_back})
        save(history_file,history)
        rec.update(state='已回退',rolledBackAt=rolled_back,rollbackSnapshot=inspect(target));save(event/'receipt.json',rec)
    except Exception as error:
        try:
            now=inspect(target);published=event/'published'
            for f in FILES:
                if now['files'][f] not in (rec['before']['files'][f],rec['after']['files'][f]):raise ValueError('目标文件被其他操作更改: '+f)
                if digest(safe(published,f))!=rec['after']['files'][f]:raise ValueError('已发布文件保全不完整: '+f)
            if now['center'] not in (rec['before']['center'],rec['after']['center'],None):raise ValueError('组件中心被其他操作更改')
            if displaced.exists():
                if tree(displaced)!=rec['after']['center']:raise ValueError('已发布组件中心保全不完整')
                if (target/'component-center').exists():
                    if retained.exists():raise ValueError('原回退目录已存在')
                    os.replace(target/'component-center',retained)
                os.replace(displaced,target/'component-center')
            for f in FILES:copy_atomic(safe(published,f),safe(target,f),'undo-rollback-'+rid)
            if inspect(target)!=rec['after']:raise ValueError('恢复发布版本后校验失败')
            rec.update(state='已发布',lastRollbackFailure=str(error))
        except Exception as restore_error:
            rec.update(state='回退中断，需人工核验',restoreError=str(restore_error))
        save(event/'receipt.json',rec);raise
    print('本地回退完成；回执:',event/'receipt.json')
def main():
    ap=argparse.ArgumentParser();sub=ap.add_subparsers(dest='action',required=True)
    for action in ('publish','rollback'):
        sp=sub.add_parser(action);sp.add_argument('--target',required=True,type=pathlib.Path);sp.add_argument('--url',required=True)
        if action=='publish':sp.add_argument('--candidate',required=True,type=pathlib.Path);sp.add_argument('--ledger',required=True,type=pathlib.Path)
        else:sp.add_argument('--event',required=True,type=pathlib.Path)
    a=ap.parse_args();target=a.target.resolve(strict=True)
    if not a.url.startswith('http://127.0.0.1:'):raise ValueError('只允许本机 127.0.0.1 HTTP 目标')
    if a.action=='publish':publish(a.candidate.resolve(strict=True),target,a.ledger.resolve(),a.url)
    else:rollback(a.event.resolve(strict=True),target,a.url)
if __name__=='__main__':main()
