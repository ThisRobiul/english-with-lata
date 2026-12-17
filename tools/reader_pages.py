"""Render approved local editions only. Never commit originals or page assets."""
from pathlib import Path
import argparse, io, os
def render(args):
 import fitz
 from PIL import Image
 name,path,out,total=args
 root=out/name
 root.mkdir(parents=True,exist_ok=True)
 with fitz.open(path) as doc:
  if len(doc)!=total:raise ValueError(name)
  for n,p in enumerate(doc,1):
   dest=root/f'{n}.webp'
   if dest.exists() and dest.stat().st_mtime>path.stat().st_mtime:continue
   scale=min(1400/p.rect.width,2100/p.rect.height)
   pix=p.get_pixmap(matrix=fitz.Matrix(scale,scale),alpha=False,colorspace=fitz.csRGB)
   im=Image.frombytes('RGB',(pix.width,pix.height),pix.samples)
   tmp=dest.with_suffix('.part')
   im.save(tmp,format='WEBP',quality=82,method=2)
   im.thumbnail((152,214))
   im.save(root/f'{n}-sm.webp',quality=68)
   os.replace(tmp,dest)
 print(name,total,flush=True)
if __name__=='__main__':
 from concurrent.futures import ProcessPoolExecutor
 from reader_map import editions
 cli=argparse.ArgumentParser()
 cli.add_argument('output',type=Path)
 cli.add_argument('files',nargs='+',help='BOOK_ID=/path/to/approved.pdf')
 args=cli.parse_args()
 pairs=dict(s.split('=',1) for s in args.files)
 with ProcessPoolExecutor(max_workers=2) as pool:
  list(pool.map(render,[(key,Path(path),args.output,editions[key][1]) for key,path in pairs.items()]))
