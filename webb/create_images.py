import base64
import os

# Change to assets directory
os.chdir(r'c:\Users\USER\Desktop\webb\pos-app\assets')

# Minimal 1x1 PNG
png_data = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==')

files = [
    'icon-192.png', 'icon-512.png', 
    'icon-maskable-192.png', 'icon-maskable-512.png',
    'screenshot-540x720.png', 'screenshot-1280x720.png'
]

for f in files:
    with open(f, 'wb') as file:
        file.write(png_data)
    print(f'✓ Created {f}')

print('All placeholder PNG files created successfully!')
