"""Builds data/relief/ from NOAA's ETOPO1 heights (public domain).

python tools/build_relief.py strip1.nc strip2.nc ...   (netCDF from ERDDAP dataset etopo180, every 3rd arc-minute)

Each file is a grey PNG inside a script, so that it also loads from a double-clicked page.
Brightness is the square root of the height, sea is 0: metres = (v / 255) ** 2 * 8900.
world.js covers the Earth in 0.25 degree steps; X_Y.js are 30 degree squares in 0.05 degree steps,
X counted east from 180 W and Y south from 90 N.
"""
import base64, io, os, sys
import numpy as np
from PIL import Image
from scipy.io import netcdf_file

rows = {}
for f in sys.argv[1:]:
    with netcdf_file(f, mmap=False) as n:
        lat, lon, alt = (np.array(n.variables[k][:]) for k in ("latitude", "longitude", "altitude"))
    for a, r in zip(lat, alt):
        rows[round(float(a) / 0.05)] = r[:7200]
H = np.zeros((3601, 7200), np.float32)
for k, r in rows.items():
    H[1800 - k] = r
missing = [i for i in range(3601) if 1800 - i not in rows]
print("rows", len(rows), "missing", len(missing), "highest", H.max(), "at", np.unravel_index(H.argmax(), H.shape))
assert not missing
H = np.maximum(H, 0)
out = os.path.join(os.path.dirname(__file__), "..", "data", "relief")
os.makedirs(out, exist_ok=True)
total = 0

def save(name, h):
    global total
    b = io.BytesIO()
    v = np.minimum(255, np.rint(np.sqrt(h / 8900) * 255)).astype(np.uint8)
    Image.fromarray(v).save(b, "PNG", optimize=True)
    s = "(window.RELIEF||={})['%s']='%s';\n" % (name, base64.b64encode(b.getvalue()).decode())
    with open(os.path.join(out, name + ".js"), "w", newline="\n") as f:
        f.write(s)
    total += len(s)
    return len(s)

wide = H[:3600].reshape(720, 5, 1440, 5).mean((1, 3))          # cell centres
print("world", save("world", wide))
empty, big = [], 0
W = np.concatenate([H, H[:, :1]], 1)
for x in range(12):
    for y in range(6):
        h = W[y * 600:y * 600 + 601, x * 600:x * 600 + 601]    # edges shared with the neighbour
        if h.max() <= 0:
            empty.append("%d_%d" % (x, y))
            continue
        big = max(big, save("%d_%d" % (x, y), h))
print("largest", big, "all-sea squares", empty, "total MB", round(total / 1e6, 1))
