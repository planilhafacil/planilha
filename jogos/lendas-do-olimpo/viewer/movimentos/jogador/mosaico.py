import sys
from PIL import Image, ImageDraw
pasta, saida, cols = sys.argv[1], sys.argv[2], int(sys.argv[3])
nomes = sys.argv[4:]
ims = [Image.open(f'{pasta}/{n}.png').convert('RGB') for n in nomes]
w, h = ims[0].size; s = 0.5
tw, th = int(w * s), int(h * s)
rows = (len(ims) + cols - 1) // cols
out = Image.new('RGB', (tw * cols, th * rows), 'black')
d = ImageDraw.Draw(out)
for i, (n, im) in enumerate(zip(nomes, ims)):
    x, y = (i % cols) * tw, (i // cols) * th
    out.paste(im.resize((tw, th)), (x, y)); d.text((x + 4, y + th - 14), n, fill='yellow')
out.save(saida)
