"""
Redact school/person names from EduMax media screenshots.
Run: python scripts/redact-media.py
"""
from PIL import Image, ImageDraw
import os

BASE = r"c:\laragon\edumaxsolutions\public\media"

def redact(filename, boxes):
    """
    boxes: list of (x1, y1, x2, y2, fill_colour_tuple)
    """
    path = os.path.join(BASE, filename)
    img = Image.open(path).convert("RGB")
    draw = ImageDraw.Draw(img)
    for x1, y1, x2, y2, colour in boxes:
        draw.rectangle([x1, y1, x2, y2], fill=colour)
    img.save(path)
    print(f"  Saved: {filename}  ({img.size})")


# ── Colour constants ──────────────────────────────────────────────────────────
DARK_PURPLE   = (41, 10, 42)        # Bravo Central nav bar background
PINK_CARD     = (250, 236, 250)     # Bravo Central workspace card background (lighter pink)
PINK_CARD_MID = (246, 228, 246)     # slightly darker band for the label row
WHITE         = (255, 255, 255)     # generic white


# ── bravo central.png  (1366 x 639) ─────────────────────────────────────────
# Remaining items after first pass:
#   1. Nav bar  — still need to cover "School office / Vester's School" cleanly
#   2. Nav bar right  — "Okolo" user name + avatar circle
#   3. Workspace card — "VESTER'S SCHOOL" label row (y~175-200)
#   4. Workspace card — "Welcome, Okolo." in body text (y~257-278)
print("Processing bravo central.png …")
redact("bravo central.png", [
    # Nav bar: wipe entire name block (School office + Vester's School sub-label)
    (243,  10, 435,  58, DARK_PURPLE),
    # Nav bar right: "Okolo" circle avatar + name
    (1218, 10, 1366, 58, DARK_PURPLE),
    # Workspace card: "VESTER'S SCHOOL" small-caps label
    (83,  172, 320, 202, PINK_CARD_MID),
    # Workspace card: full "Welcome, Okolo. Your school period..." line — full width
    (83,  250, 600, 285, PINK_CARD),
])


# ── bravo central login.png  (1366 x 639) ────────────────────────────────────
# Selector row was wiped but text "Vester's School" + "School staff workspace" remain.
# Cover the entire school selector pill row including the shield icon.
print("Processing bravo central login.png …")
redact("bravo central login.png", [
    # Full school-selector pill row (green-tinted background)
    (199, 262, 682, 326, (240, 248, 240)),
])


# ── Primeportal dashboard.png  (1366 x 639) ──────────────────────────────────
# Remaining: "Primary Section / Location: Lagos" icon + text in Schools in Branch card.
# Cover the full card row including the orange building icon.
print("Processing Primeportal dashboard.png …")
redact("Primeportal dashboard.png", [
    # Top bar: school name avatar + "Straitgate College" text block
    (722,  12, 882,  65, WHITE),
    # Top bar: "Uchenna / Super Admin" + U circle
    (1185, 12, 1366, 65, WHITE),
    # Schools in Branch card: full sub-school row (orange icon + name + location)
    (845, 435, 1345, 510, WHITE),
])


print("\nAll redactions complete.")
