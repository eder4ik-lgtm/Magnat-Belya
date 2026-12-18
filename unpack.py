from pathlib import Path
from zipfile import ZipFile
from hashlib import sha256
from shutil import copyfileobj
import sys
root=Path(__file__).resolve().parent
def unpack(all_files=False):
    for archive in sorted((root/'resources').glob('*.zip')):
        if not all_files and not archive.name.startswith('linen-'):continue
        stamp=root/'.installed'/archive.name
        signature=sha256(archive.read_bytes()).hexdigest()
        with ZipFile(archive) as z:
            if stamp.exists() and stamp.read_text()==signature and all((root/f.filename).is_file() for f in z.infolist()):continue
            for item in z.infolist():
                path=(root/item.filename).resolve()
                if not any(path.is_relative_to(root/p) for p in ['site/linen','maps','screens']) or path.suffix not in ['.webp','.png']:
                    raise ValueError(item.filename)
                path.parent.mkdir(parents=True,exist_ok=True)
                with z.open(item) as src,path.with_suffix('.tmp').open('wb') as dest:copyfileobj(src,dest)
                path.with_suffix('.tmp').replace(path)
        stamp.parent.mkdir(exist_ok=True)
        stamp.write_text(signature)
if __name__=='__main__':unpack(True)
