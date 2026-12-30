from pathlib import Path
import hashlib,shutil
root=Path(__file__).parent;built=root/'dist';out=root/'published'
files=[p for p in built.rglob('*') if p.is_file()];digest=hashlib.sha256()
for p in sorted(files):digest.update(str(p.relative_to(built)).encode());digest.update(p.read_bytes())
hashid=digest.hexdigest()[:14];assets=out/'assets'/hashid
if out.exists():shutil.rmtree(out)
assets.mkdir(parents=True)
for f in files:
    if f.name=='index.html':continue
    target=assets/f.relative_to(built);target.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(f,target)
html=(built/'index.html').read_text().replace('href="./style.css"',f'href="./assets/{hashid}/style.css"').replace('src="./viewer.mjs"',f'src="./assets/{hashid}/viewer.mjs"').replace('· Original-source build',f'· Original-source build {hashid[:8]}')
(out/'index.html').write_text(html);(out/'.nojekyll').touch();print('Published original-source demo version',hashid)
