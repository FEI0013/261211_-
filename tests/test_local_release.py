import functools, hashlib, http.server, importlib.util, json, pathlib, tempfile, threading, unittest
from unittest.mock import patch
HERE=pathlib.Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('local_release',HERE/'scripts/local_release.py')
release=importlib.util.module_from_spec(spec);spec.loader.exec_module(release)
class LocalReleaseTest(unittest.TestCase):
    def setUp(self):
        self.root=pathlib.Path(tempfile.mkdtemp(prefix='component-release-test-')).resolve()
        self.target=self.root/'live';self.candidate=self.root/'candidate';self.ledger=self.root/'ledger'
        for root in (self.target,self.candidate):
            (root/'component-center').mkdir(parents=True);(root/'prototypes').mkdir()
        for f in release.FILES:
            (self.target/f).write_text('old '+f,encoding='utf8')
            (self.candidate/f).write_text('new '+f,encoding='utf8')
        (self.target/'component-center/index.html').write_text('old center',encoding='utf8')
        (self.candidate/'component-center/index.html').write_text('new center',encoding='utf8')
        sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
        self.receipt={'runId':'test-123','result':'校验通过','sourceWorktreeDirty':False,'lock':{'version':'1.2.3','componentTree':'first-tree'},'artifacts':{f:sha(self.candidate/f) for f in ('index.html','app.js','app.css')},'componentCenter':[{'path':'index.html','sha256':sha(self.candidate/'component-center/index.html')}],'prototypes':[{'module':x.lower(),'sha256':sha(self.candidate/('prototypes/'+x+'.html'))} for x in ('PIM','PLM','HCM')]}
        (self.candidate/'component-build.json').write_text(json.dumps(self.receipt),encoding='utf8')
        class Quiet(http.server.SimpleHTTPRequestHandler):
            def log_message(self,*args):pass
        self.server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(self.target)))
        self.worker=threading.Thread(target=self.server.serve_forever,daemon=True);self.worker.start()
        self.url='http://127.0.0.1:'+str(self.server.server_port)
    def tearDown(self):
        self.server.shutdown();self.server.server_close();self.worker.join()
    def test_publish_and_rollback_restore_exact_previous_bytes(self):
        before=release.inspect(self.target)
        release.publish(self.candidate,self.target,self.ledger,self.url)
        self.assertEqual((self.target/'app.js').read_text(),'new app.js')
        release.rollback(self.ledger/'test-123',self.target,self.url)
        restored=release.inspect(self.target)
        restored['center'].pop('release-history.json')
        self.assertEqual(restored,before)
        self.assertEqual(json.loads((self.ledger/'test-123/receipt.json').read_text(encoding='utf8'))['state'],'已回退')
    def test_concurrent_change_blocks_rollback(self):
        release.publish(self.candidate,self.target,self.ledger,self.url)
        (self.target/'app.js').write_text('external change')
        with self.assertRaisesRegex(ValueError,'禁止覆盖'):release.rollback(self.ledger/'test-123',self.target,self.url)
        self.assertEqual((self.target/'app.js').read_text(),'external change')
    def test_failure_restores_previous_files(self):
        before=release.inspect(self.target);original=release.copy_atomic;calls=[0]
        def fail_once(src,dst,token):
            calls[0]+=1
            if calls[0]==2:raise OSError('模拟中断')
            return original(src,dst,token)
        with patch.object(release,'copy_atomic',fail_once):
            with self.assertRaisesRegex(OSError,'模拟中断'):release.publish(self.candidate,self.target,self.ledger,self.url)
        self.assertEqual(release.inspect(self.target),before)
        self.assertEqual(json.loads((self.ledger/'test-123/receipt.json').read_text(encoding='utf8'))['state'],'发布失败，已恢复')
    def test_concurrent_publish_is_rejected(self):
        before=release.inspect(self.target)
        with release.target_lock(self.target):
            with self.assertRaises(FileExistsError):release.publish(self.candidate,self.target,self.ledger,self.url)
        self.assertEqual(release.inspect(self.target),before)
    def test_dirty_source_is_not_published(self):
        self.receipt['sourceWorktreeDirty']=True
        (self.candidate/'component-build.json').write_text(json.dumps(self.receipt),encoding='utf8')
        before=release.inspect(self.target)
        with self.assertRaisesRegex(ValueError,'未提交'):release.publish(self.candidate,self.target,self.ledger,self.url)
        self.assertEqual(release.inspect(self.target),before)
    def test_interrupted_rollback_restores_published_version(self):
        release.publish(self.candidate,self.target,self.ledger,self.url)
        published=release.inspect(self.target);original=release.copy_atomic;calls=[0]
        def fail_once(src,dst,token):
            calls[0]+=1
            if calls[0]==2:raise OSError('模拟回退中断')
            return original(src,dst,token)
        with patch.object(release,'copy_atomic',fail_once):
            with self.assertRaisesRegex(OSError,'模拟回退中断'):release.rollback(self.ledger/'test-123',self.target,self.url)
        self.assertEqual(release.inspect(self.target),published)
        self.assertEqual(json.loads((self.ledger/'test-123/receipt.json').read_text(encoding='utf8'))['state'],'已发布')
    def test_same_version_with_different_tree_is_rejected(self):
        release.publish(self.candidate,self.target,self.ledger,self.url)
        self.receipt['runId']='test-456';self.receipt['lock']['componentTree']='different-tree'
        (self.candidate/'component-build.json').write_text(json.dumps(self.receipt),encoding='utf8')
        before=release.inspect(self.target)
        with self.assertRaisesRegex(ValueError,'相同版本号'):release.publish(self.candidate,self.target,self.ledger,self.url)
        self.assertEqual(release.inspect(self.target),before)
if __name__=='__main__':unittest.main()
