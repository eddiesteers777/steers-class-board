"""Packs glass.py's pictures into art/glass."""
import os
from PIL import Image
SRC, OUT = os.environ.get("RAID_OUT", "/tmp/raidart"), os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../art/glass"); os.makedirs(OUT, exist_ok=True)
Image.open(SRC + "/glass_ring.png").resize((900, 900), Image.LANCZOS).save(OUT + "/ring.webp", quality=88, method=6, alpha_quality=92)
Image.open(SRC + "/glass_wall.png").convert("RGB").resize((1600, 998), Image.LANCZOS).save(OUT + "/wall.webp", quality=80, method=6)
print({f: os.path.getsize(OUT + "/" + f) // 1024 for f in os.listdir(OUT)})
