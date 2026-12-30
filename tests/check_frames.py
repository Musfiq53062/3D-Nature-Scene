import sys
from collections import Counter
from pathlib import Path
def frame(path):
    with Path(path).open('rb') as f:
        assert f.readline().strip()==b'P6'
        w,h=map(int,f.readline().split())
        assert f.readline().strip()==b'255'
        image=f.read()
    assert (w,h)==(1280,720),(w,h)
    assert len(image)==w*h*3
    # Sample pixels spread over the entire frame, rejecting blank or solid-color frames.
    colors=Counter(image[i:i+3] for i in range(0,len(image),3*97))
    assert len(colors)>100, (path,len(colors))
    return image, len(colors)
frames=[frame(p) for p in sys.argv[1:]]
assert len(frames)==3
assert len({x[0] for x in frames})==3,"weather/time screenshots must differ"
print("Actual OpenGL day/night/snow frame checks passed:",[x[1] for x in frames],"unique sampled colors")
