import sys
from PIL import Image
out, c, fs = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
ims = [Image.open(f) for f in fs]
w, h = ims[0].size; r = (len(ims) + c - 1) // c
W = Image.new('RGB', (w * c, h * r))
for i, im in enumerate(ims): W.paste(im, ((i % c) * w, (i // c) * h))
W.save(out)
