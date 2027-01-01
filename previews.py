"""Build page images for visible PDFs only. Never pass credentials to the renderer."""
import concurrent.futures
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import time
import zipfile
from urllib.parse import urlsplit
from urllib.request import build_opener, HTTPRedirectHandler

LIMIT = 760 * 1024**2
# Leave room below Pages' 1 GB limit for static files and packaging.
SITE_BUDGET = 880 * 1024**2
PREFIX = 'https://github.com/OVPxSLIxOJ/joke-library/releases/download/'
IMAGE = 'joke-pdf-render'
DOCKERFILE = b"""FROM ubuntu:24.04
RUN apt-get update && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends poppler-utils fonts-noto-cjk && rm -rf /var/lib/apt/lists/*
ENTRYPOINT ["pdftoppm", "-scale-to", "1550", "-jpeg", "-jpegopt", "quality=76", "-f", "1", "-l", "1201", "/input.pdf", "/out/page"]
"""


class CDN(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        parsed=urlsplit(newurl)
        if parsed.scheme!='https' or parsed.netloc not in ('release-assets.githubusercontent.com','objects.githubusercontent.com'):
            raise ValueError('Unexpected redirect')
        return super().redirect_request(req,fp,code,msg,headers,newurl)


def valid(d):
    return (re.fullmatch(r'github-\d+', d['id']) and isinstance(d['size'],int) and
            0 < d['size'] < 2**31 and re.fullmatch('sha256:[a-f0-9]{64}',d.get('digest') or ''))


def download(d, target):
    url=d['url']
    if not url.startswith(PREFIX) or not re.search(r'\.(pdf|docx?|pptx?)$',url,re.I) or any(c in url for c in '?#\\'):
        raise ValueError('Invalid URL')
    for attempt in range(3):
        try:
            h=hashlib.sha256()
            with build_opener(CDN).open(url,timeout=40) as r, target.open('wb') as out:
                while chunk:=r.read(1024**2):
                    if out.tell()+len(chunk)>d['size']:
                        raise ValueError('Unexpected size')
                    h.update(chunk)
                    out.write(chunk)
            if target.stat().st_size!=d['size'] or 'sha256:'+h.hexdigest()!=d['digest']:
                raise OSError('Digest mismatch')
            return
        except OSError:
            if attempt==2:
                raise
            time.sleep(2+attempt)


def jpeg(path):
    if path.is_symlink() or not path.is_file() or not 4<=path.stat().st_size<=3000000:
        return False
    with path.open('rb') as f:
        return f.read(3)==b'\xff\xd8\xff' and f.seek(-2,2)>0 and f.read()==b'\xff\xd9'


def render(d, dest):
    with tempfile.TemporaryDirectory() as tmp:
        src=Path(tmp)/'source.pdf'
        out=Path(tmp)/'pages'
        out.mkdir()
        download(d,src)
        cmd=['docker','run','--rm','--network=none','--read-only','--cap-drop=ALL',
             '--security-opt=no-new-privileges','--pids-limit=32','--memory=1g','--cpus=1',
             '--ulimit','fsize=3000000:3000000','--ulimit','cpu=160:165',
             '--user',f'{os.getuid()}:{os.getgid()}','-v',f'{src}:/input.pdf:ro',
             '-v',f'{out}:/out',IMAGE]
        subprocess.run(cmd,check=True,timeout=210,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        pages=sorted(out.glob('page-*.jpg'),key=lambda f:int(f.stem[5:]))
        if not 0<len(pages)<=1200:
            raise ValueError('Page limit')
        dest.mkdir()
        for n,f in enumerate(pages,1):
            if int(f.stem[5:])!=n or not jpeg(f):
                raise ValueError('Invalid page')
            shutil.copyfile(f,dest/f'{n}.jpg')
        (dest/'count').write_text(str(len(pages)))


def cached(dest):
    try:
        if dest.is_symlink() or (dest/'count').is_symlink():
            return 0
        n=int((dest/'count').read_text())
        if 0<n<=1200 and all(jpeg(dest/f'{i}.jpg') for i in range(1,n+1)):
            return n
    except (ValueError,OSError):
        pass
    return 0


def mobile(items,preview,cache,budget):
    wanted={d['preview']:d['pages'] for d in items if d.get('pages')}
    cache.mkdir(parents=True,exist_ok=True)
    for old in cache.iterdir():
        if old.name not in wanted and re.fullmatch('[0-9a-f]{64}',old.name):
            shutil.rmtree(old)
    def complete(key):
        return all(jpeg(cache/key/f'{n}.jpg') for n in range(1,wanted[key]+1))
    missing=[key for key in wanted if not complete(key)]
    if missing:
        # The decoder has no network and only sees JPEG input and the mobile cache.
        image='joke-mobile'
        subprocess.run(['docker','build','-q','-t',image,'-'],check=True,timeout=100,
                       input=b'FROM ubuntu:24.04\nRUN apt-get update && apt-get install -y --no-install-recommends python3-pil\n')
        code="""from pathlib import Path
from PIL import Image
import json,sys
for key in json.load(sys.stdin):
    dest=Path('/out')/key
    dest.mkdir(exist_ok=True)
    for src in (Path('/pages')/key).glob('*.jpg'):
        with Image.open(src,formats=['JPEG']) as im:
            if max(im.size)>1600: continue
            im.thumbnail((1050,1050))
            im.save(dest/src.name,'JPEG',quality=72,optimize=True)
"""
        subprocess.run(['docker','run','--rm','-i','--network=none','--read-only','--cap-drop=ALL',
                        '--security-opt=no-new-privileges','--pids-limit=16','--memory=512m','--cpus=1',
                        '--user',f'{os.getuid()}:{os.getgid()}','-v',f'{preview.resolve()}:/pages:ro',
                        '-v',f'{cache.resolve()}:/out',image,'python3','-I','-c',code],
                       input=json.dumps(missing).encode(),check=True,timeout=150)
    used=0
    ready=set()
    for key,count in wanted.items():
        if not complete(key):
            continue
        files=[cache/key/f'{n}.jpg' for n in range(1,count+1)]
        size=sum(f.stat().st_size for f in files)
        if used+size>budget:
            continue
        dest=preview/key/'small'
        dest.mkdir(parents=True,exist_ok=True)
        for f in files:
            shutil.copyfile(f,dest/f.name)
        used+=size
        ready.add(key)
    for d in items:
        if d.get('preview') in ready:
            d['mobile']=True
    print('Mobile:',len(ready),'MiB:',used//1024**2)
    return used


def alternates(items,manifest,site,cache,budget):
    # A fixed member name prevents path traversal and executable filenames.
    cache.mkdir(exist_ok=True,parents=True)
    dest=site/'downloads'
    dest.mkdir(exist_ok=True)
    visible={item['id']:item for item in items}
    keep=set()
    used=0
    deadline=time.monotonic()+120
    for d in sorted(manifest,key=lambda x:x.get('size') or 0):
        item=visible.get(d['id'])
        if not item or not valid(d) or d['size']>20*1024**2 or d['url']!=item['url']:
            continue
        ext=d['url'].rsplit('.',1)[-1].lower()
        if ext not in ('pdf','ppt','pptx','doc','docx'):
            continue
        key=d['digest'][7:]
        filename=key+'.zip'
        name='document.'+ext
        saved=cache/filename
        if filename not in keep:
            if used+d['size']+512>budget:
                continue
            try:
                if saved.is_symlink():
                    continue
                if not saved.exists():
                    if time.monotonic()>deadline:
                        continue
                    with tempfile.TemporaryDirectory() as tmp:
                        src=Path(tmp)/name
                        download(d,src)
                        with zipfile.ZipFile(saved,'x') as z:
                            z.write(src,name)
                with zipfile.ZipFile(saved) as z:
                    info=z.getinfo(name)
                    if (z.namelist()!=[name] or info.compress_type!=zipfile.ZIP_STORED
                            or info.file_size!=d['size'] or hashlib.sha256(z.read(name)).hexdigest()!=key):
                        raise ValueError('Invalid archive')
                used+=saved.stat().st_size
                shutil.copyfile(saved,dest/filename)
                keep.add(filename)
            except (OSError,ValueError,KeyError,zipfile.BadZipFile):
                saved.unlink(missing_ok=True)
                print('Alternate unavailable:',d['id'])
                continue
        item['alternate']=key
    for old in cache.glob('*.zip'):
        if old.name not in keep:
            old.unlink()
    print('Alternate downloads:',len(keep),'MiB:',used//1024**2)


def publish(items,manifest,site,cache):
    cache.mkdir(exist_ok=True)
    visible={item['id'] for item in items if item['format']=='PDF'}
    keys={d['id']:d['digest'][7:] for d in manifest if valid(d) and d['id'] in visible}
    jobs={keys[d['id']]:d for d in manifest if d['id'] in keys}
    for f in cache.iterdir():
        if re.fullmatch('[a-f0-9]{64}',f.name) and (f.name not in jobs or not cached(f)):
            shutil.rmtree(f)
    todo=[(key,d) for key,d in jobs.items() if not (cache/key).exists()]
    deadline=time.monotonic()+900
    if todo:
        print('Preparing previews:',len(todo),flush=True)
        subprocess.run(['docker','build','-q','-t',IMAGE,'-'],input=DOCKERFILE,check=True,timeout=240)
        def process(job):
            key,d=job
            if time.monotonic()>deadline:
                return
            try:
                render(d,cache/key)
            except Exception as exc:
                print('Preview unavailable:',d['id'],type(exc).__name__,flush=True)
                if (cache/key).is_dir():
                    shutil.rmtree(cache/key)
        with concurrent.futures.ThreadPoolExecutor(3) as pool:
            list(pool.map(process,todo))
    used=0
    ready={}
    for key in jobs:
        dest=cache/key
        count=cached(dest)
        if not count:
            continue
        images=[dest/f'{i}.jpg' for i in range(1,count+1)]
        size=sum(f.stat().st_size for f in images)
        if used+size>LIMIT:
            shutil.rmtree(dest)
            continue
        used+=size
        folder=site/'preview'/key
        folder.mkdir(parents=True,exist_ok=True)
        for f in images:
            shutil.copyfile(f,folder/f.name)
        ready[key]=count
    for item in items:
        key=keys.get(item['id'])
        if key in ready:
            item.update(preview=key,pages=ready[key])
    print('PDFs:',len(visible),'ready:',sum('pages' in d for d in items),'MiB:',used//1024**2)
    return used


if __name__=='__main__':
    site=Path('site')
    index=site/'library.js'
    source=index.read_text(encoding='utf8')
    prefix='const library = '
    docs,end=json.JSONDecoder().raw_decode(source,len(prefix))
    manifest=json.loads(Path('preview-input.json').read_bytes())
    cache=Path('pdf-cache')
    used=publish(docs,manifest,site,cache)
    try:
        used+=mobile(docs,site/'preview',cache/'small',min(260*1024**2,SITE_BUDGET-used))
    except Exception as exc:
        print('Mobile generation stopped:',type(exc).__name__)
    try:
        alternates(docs,manifest,site,cache/'zip',min(320*1024**2,SITE_BUDGET-used))
    except Exception as exc:
        print('Alternate generation stopped:',type(exc).__name__)
    tmp=Path('preview-index.tmp')
    tmp.write_text(prefix+json.dumps(docs,ensure_ascii=False,separators=(',',':'))+source[end:],encoding='utf8')
    tmp.replace(index)
