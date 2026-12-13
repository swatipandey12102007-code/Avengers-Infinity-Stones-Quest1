import os
from PIL import Image, ImageOps, ImageFilter

os.makedirs('assets/images/characters', exist_ok=True)

# 1. Iron Man
im = Image.open('assets/images/ironman.png').convert('RGBA')
# Crop upper body for prominent portrait (top 60%)
bbox = im.getbbox()
if bbox:
    cropped_im = im.crop((bbox[0], bbox[1], bbox[2], int(bbox[1] + (bbox[3]-bbox[1])*0.6)))
else:
    cropped_im = im
cropped_im.thumbnail((512, 512), Image.Resampling.LANCZOS)
cropped_im.save('assets/images/characters/ironman.png', 'PNG')
print("Processed Iron Man:", cropped_im.size)

# 2. Doctor Strange
ds = Image.open('assets/images/strange_rededge.png').convert('RGBA')
ds.thumbnail((512, 512), Image.Resampling.LANCZOS)
ds.save('assets/images/characters/doctor_strange.png', 'PNG')
print("Processed Doctor Strange:", ds.size)

# 3. Scarlet Witch
sw = Image.open('assets/images/wanda_lavanya.jpg').convert('RGBA')
# Center crop square or portrait for Wanda
w, h = sw.size
min_dim = min(w, h)
left = (w - min_dim) // 2
top = (h - min_dim) // 4
sw_cropped = sw.crop((left, top, left + min_dim, top + min_dim))
sw_cropped.thumbnail((512, 512), Image.Resampling.LANCZOS)
sw_cropped.save('assets/images/characters/scarlet_witch.png', 'PNG')
print("Processed Scarlet Witch:", sw_cropped.size)

# 4. Thor
th = Image.open('assets/images/thor_kakahuates.png').convert('RGBA')
th.thumbnail((512, 512), Image.Resampling.LANCZOS)
th.save('assets/images/characters/thor.png', 'PNG')
print("Processed Thor:", th.size)

# 5. Captain America
cap = Image.open('assets/images/captain_america.png').convert('RGBA')
cap_bbox = cap.getbbox()
if cap_bbox:
    cap_cropped = cap.crop((cap_bbox[0], cap_bbox[1], cap_bbox[2], int(cap_bbox[1] + (cap_bbox[3]-cap_bbox[1])*0.65)))
else:
    cap_cropped = cap
cap_cropped.thumbnail((512, 512), Image.Resampling.LANCZOS)
cap_cropped.save('assets/images/characters/captain_america.png', 'PNG')
print("Processed Captain America:", cap_cropped.size)

# 6. Thanos
thn = Image.open('assets/images/thanos_snap.png').convert('RGBA')
thn.thumbnail((512, 512), Image.Resampling.LANCZOS)
thn.save('assets/images/characters/thanos.png', 'PNG')
print("Processed Thanos:", thn.size)
