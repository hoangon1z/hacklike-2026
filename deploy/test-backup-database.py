"""Exercise backup failure/retention without Docker, Drive or production files."""
import hashlib
import json
import os
from pathlib import Path
import shlex
import subprocess
import tempfile
import unittest

SCRIPT = Path(__file__).with_name('backup-database-to-drive.sh')
FAKE = '''#!/usr/bin/env python3
import hashlib,json,os,sys
from pathlib import Path
args=sys.argv[1:]; state=Path(os.environ['TEST_STATE'])
if Path(sys.argv[0]).name=='docker':
 if 'pg_restore' in args:
  sys.stdin.buffer.read();sys.exit(int(os.environ.get('RESTORE_FAIL','0')))
 sys.stdout.buffer.write(b'PGDMP-test-snapshot');sys.exit(0)
command=args[0]
if command=='copyto':
 if os.environ.get('UPLOAD_FAIL'):sys.exit(1)
 state.joinpath('md5').write_text(hashlib.md5(Path(args[1]).read_bytes()).hexdigest());sys.exit(0)
if command=='md5sum':
 print(('incorrect' if os.environ.get('CHECKSUM_FAIL') else state.joinpath('md5').read_text())+'  backup.dump');sys.exit(0)
if command=='lsjson':
 names=['postgres-20200101T00000'+str(i)+'Z.sql.gz' for i in range(8)]+['unrelated.txt','postgres-do-not-delete.dump']
 print(json.dumps([{'Name':n,'IsDir':False} for n in names]));sys.exit(0)
if command=='delete':
 names=Path(args[args.index('--files-from')+1]).read_text()
 state.joinpath('deleted').write_text(names)
 sys.exit(0)
sys.exit(1)
'''

class BackupTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.bin = self.root/'bin'; self.bin.mkdir()
        self.stage = self.root/'stage'; self.stage.mkdir()
        for command in ['docker','rclone']:
            p=self.bin/command;p.write_text(FAKE);p.chmod(0o700)
        text=SCRIPT.read_text()
        text=text.replace('if [[ -f /etc/hacklike-backup.conf ]]; then source /etc/hacklike-backup.conf; fi','')
        text=text.replace('APP_DIR="${APP_DIR:-',f'export PATH={shlex.quote(str(self.bin))}:"$PATH"\nAPP_DIR="${{APP_DIR:-',1)
        self.script=self.root/'backup.sh';self.script.write_text(text)
        self.env={**os.environ,'APP_DIR':str(self.root),'STAGING_DIR':str(self.stage),'LOCK_FILE':str(self.root/'lock'),'TEST_STATE':str(self.root),'REMOTE':'test:backups','KEEP':'5'}
        for i in range(8):(self.stage/f'postgres-20200101T00000{i}Z.dump').write_bytes(b'old')
    def tearDown(self):self.temp.cleanup()
    def run_backup(self,**flags):
        return subprocess.run(['bash',str(self.script)],env={**self.env,**flags},capture_output=True,text=True)
    def test_success_verifies_and_prunes_only_own_files(self):
        result=self.run_backup();self.assertEqual(result.returncode,0,result.stderr)
        self.assertIn('OK uploaded and verified',result.stdout)
        self.assertEqual(len(list(self.stage.glob('*.dump'))),5)
        deleted=(self.root/'deleted').read_text().splitlines()
        self.assertEqual(len(deleted),3)
        self.assertTrue(all('postgres-20200101T00000' in n for n in deleted))
    def test_upload_failure_preserves_local_and_does_not_prune_drive(self):
        result=self.run_backup(UPLOAD_FAIL='1');self.assertNotEqual(result.returncode,0)
        self.assertEqual(len(list(self.stage.glob('*.dump'))),5)
        self.assertFalse((self.root/'deleted').exists())
        self.assertIn('FAILED backup',result.stdout)
    def test_checksum_failure_never_prunes_drive(self):
        result=self.run_backup(CHECKSUM_FAIL='1');self.assertNotEqual(result.returncode,0)
        self.assertFalse((self.root/'deleted').exists())
    def test_invalid_dump_never_uploads_or_prunes(self):
        result=self.run_backup(RESTORE_FAIL='1');self.assertNotEqual(result.returncode,0)
        self.assertFalse((self.root/'md5').exists())
        self.assertEqual(len(list(self.stage.glob('*.dump'))),8)
        self.assertEqual(list(self.stage.glob('*.tmp')),[])
    def test_lock_prevents_overlapping_backups(self):
        import fcntl
        with (self.root/'lock').open('w') as lock:
            fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
            result=self.run_backup()
        self.assertEqual(result.returncode,0);self.assertIn('SKIP',result.stdout)
        self.assertFalse((self.root/'md5').exists())

if __name__=='__main__':unittest.main()
