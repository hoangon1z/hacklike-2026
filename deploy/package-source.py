#!/usr/bin/env python3
"""Package the current checkout, including uncommitted source, without runtime secrets."""
import argparse
import os
from pathlib import Path
import tarfile

parser=argparse.ArgumentParser()
parser.add_argument('destination',type=Path)
args=parser.parse_args()
root=Path(__file__).resolve().parent.parent
excluded_dirs={'.git','node_modules','output','dist','__pycache__','.venv','.cache','.codex','.idea','.vscode','coverage','uploads'}
excluded_suffixes={'.pem','.key','.p12','.pfx','.crt','.cer','.dump','.log','.tsbuildinfo'}
def allowed(p):
    name=p.name
    return not ((name.startswith('.env') and not name.endswith('.example')) or name=='export_user.csv' or p.suffix in excluded_suffixes or name.endswith(('.tar.gz','.sql.gz')))
args.destination.parent.mkdir(parents=True,exist_ok=True)
os.umask(0o077)
count=0
with tarfile.open(args.destination,'w:gz') as archive:
    for folder,dirs,files in os.walk(root):
        dirs[:]=sorted(d for d in dirs if d not in excluded_dirs)
        for name in sorted(files):
            p=Path(folder)/name
            if not allowed(p) or p.is_symlink():continue
            archive.add(p,arcname=str(Path('hacklike')/p.relative_to(root)),recursive=False)
            count+=1
args.destination.chmod(0o600)
print(f'Packaged {count} source files: {args.destination}')
