"""
Redact school/person names from EduMax media screenshots,
then save under web-safe filenames.
Run: python scripts/redact-media.py
"""
from PIL import Image, ImageDraw
import os
import shutil

BASE = r"c:\laragon\edumaxsolutions\public\media"

def redact_and_save(src_name, dst_name, boxes):
    src = os.path.join(BASE, src_name)
    dst = os.path.join(BASE, dst_name)
    img = Image.open(src).convert("RGB")
    draw = ImageDraw.Draw(img)
    for x1, y1, x2, y2, colour in boxes:
        draw.rectangle([x1, y1, x2, y2], fill=colour)
    img.save(dst)
    print(f"  {src_name} -> {dst_name}  {img.size}")

# ── Exact background colours sampled previously ──────────────────────────────
DARK_PURPLE  = (41, 10, 42)       # Bravo Central nav bar
PINK_CARD    = (255, 239, 246)    # Bravo Central workspace card bg (sampled)
WHITE        = (255, 255, 255)

# ── bravo central.png ────────────────────────────────────────────────────────
print("bravo central.png ->  bravo-central.png")
redact_and_save("bravo central.png", "bravo-central.png", [
    (243,  10, 435,  58, DARK_PURPLE),   # nav: "School office / Vester's School"
    (1218, 10, 1366, 58, DARK_PURPLE),   # nav: "Okolo" avatar
    (46,  170, 450, 208, PINK_CARD),     # card: "VESTER'S SCHOOL" label
    (83,  250, 600, 285, PINK_CARD),     # card: "Welcome, Okolo…" line
])

# ── bravo central login.png ──────────────────────────────────────────────────
print("bravo central login.png ->  bravo-central-login.png")
redact_and_save("bravo central login.png", "bravo-central-login.png", [
    (199, 262, 682, 326, (240, 248, 240)),  # school selector pill
])

# ── Primeportal dashboard.png ────────────────────────────────────────────────
print("Primeportal dashboard.png ->  primeportal-dashboard.png")
redact_and_save("Primeportal dashboard.png", "primeportal-dashboard.png", [
    (722,  12, 882,  65, WHITE),   # "Straitgate College" + avatar
    (1185, 12, 1366, 65, WHITE),   # "Uchenna / Super Admin"
    (845, 435, 1345, 510, WHITE),  # "Primary Section / Location: Lagos"
])

# ── primeportal login.png ────────────────────────────────────────────────────
# No redactions needed — just safe-rename
print("primeportal login.png ->  primeportal-login.png")
src = os.path.join(BASE, "primeportal login.png")
dst = os.path.join(BASE, "primeportal-login.png")
shutil.copy2(src, dst)
print(f"  copied")

print("\nAll done.")
