from PIL import Image, ImageDraw

# Create a sleek, high-tech Iron Man / Stark Quinjet starship sprite (128x128)
img = Image.new('RGBA', (128, 128), (0, 0, 0, 0))
draw = ImageDraw.Draw(img)

# Main fuselage (Stark Red #b91c1c and Gold #f59e0b)
# Wings
draw.polygon([(64, 12), (18, 90), (28, 98), (48, 85), (64, 108), (80, 85), (100, 98), (110, 90)], fill='#991b1b', outline='#f59e0b', width=2)
# Wing armor plates
draw.polygon([(64, 25), (32, 85), (46, 82), (64, 60)], fill='#b91c1c')
draw.polygon([(64, 25), (96, 85), (82, 82), (64, 60)], fill='#b91c1c')
# Wing gold accents
draw.line([(32, 85), (48, 85)], fill='#fbbf24', width=3)
draw.line([(96, 85), (80, 85)], fill='#fbbf24', width=3)
# Central cockpit hull
draw.polygon([(64, 15), (52, 65), (56, 96), (72, 96), (76, 65)], fill='#7f1d1d', outline='#f59e0b', width=2)
# Canopy / Cockpit glass (Cyan Arc Reactor glow #00d4ff)
draw.polygon([(64, 30), (58, 60), (64, 72), (70, 60)], fill='#00d4ff', outline='#e0f2fe', width=2)
# Arc reactor core
draw.ellipse([(60, 78), (68, 86)], fill='#38bdf8', outline='#ffffff', width=2)
# Twin plasma thrusters at back
draw.rectangle([(50, 96), (56, 104)], fill='#0369a1', outline='#38bdf8')
draw.rectangle([(72, 96), (78, 104)], fill='#0369a1', outline='#38bdf8')
# Plasma flame plume
draw.polygon([(51, 104), (55, 104), (53, 118)], fill='#38bdf8')
draw.polygon([(73, 104), (77, 104), (75, 118)], fill='#38bdf8')

img.save('assets/images/starship.png', 'PNG')
print("Starship sprite created successfully!")
