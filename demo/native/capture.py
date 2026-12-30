"""Generate compatibility images using the actual native desktop executable."""
from pathlib import Path
from PIL import Image
import subprocess,sys,tempfile,os
exe=Path(sys.argv[1]).resolve();out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
with tempfile.TemporaryDirectory() as tmp:
    for weather in range(1,7):
        for slot,hour in enumerate([7.92,12,22]):
            frame=Path(tmp)/'scene.ppm'
            subprocess.run([str(exe),'--time',str(hour),'--weather',str(weather),'--snapshot',str(frame)],check=True,env={**os.environ,'LIBGL_ALWAYS_SOFTWARE':'1'},stdout=subprocess.DEVNULL)
            img=Image.open(frame).convert('RGB'); assert img.size==(1280,720)
            img.save(out/f'w{weather}-t{slot}.webp','WEBP',quality=90,method=4)
print('Generated 18 genuine native executable captures')
