"""Builds the data of the eigenfaces page (outreach/eigenfaces/data/) from the photos of
Labeled Faces in the Wild (LFW), and the page's card picture (outreach/eigenfaces/thumb.png).

What it does
  1. Downloads LFW (the "funneled" version: 13233 photos of 5749 people, 250 x 250 pixels),
     the LFW attribute values of Kumar et al. (2009), and MediaPipe's face landmarker model.
  2. Finds the two eyes in every photo with the face landmarker. The centre of an eye is the
     midpoint of its two corners: landmarks 33 and 133 for the eye on the left of the picture,
     362 and 263 for the one on the right. The page does exactly the same in the browser, with
     the same model (js/align.js).
  3. Cuts every face out: a similarity transform (shift, turn, scale) puts the two eye centres
     on fixed spots of a small grayscale picture (TEMPLATE), and each pixel of the picture is
     the average of a grid of bilinear samples of the photo (see align()).
  4. Evens out brightness and contrast inside a face-shaped ellipse (ELLIPSE) and makes
     everything outside it the same flat gray: the background says nothing about the person.
  5. Sets aside bad photos: no face found, sunglasses, head tilted or turned too much, and faces
     that the eigenfaces explain badly (hands or microphones in front, failed alignment).
  6. Principal component analysis (eigenvectors of the covariance of the faces): the mean face
     and the first K eigenfaces; every photo becomes K numbers, its coordinates.
  7. Looks every name up on Wikipedia, and builds the rest of the page's data:
     the look-alike graph, the "guess who" photos, named directions, a few real faces, ...
  8. Writes data/faces.json and data/faces.bin and thumb.png, and prints the measurements the
     choices rest on (how well each way of comparing faces recognises people).
The slow steps (downloads, eyes, Wikipedia) keep their results in the work folder, so running
the script a second time only redoes the arithmetic (about two minutes).

How to run (Python 3.12; network needed the first time; about 25 minutes then, most of it
waiting for Wikipedia, which lets an anonymous script ask about 10 times a minute):
    python3 -m venv ~/.cache/eigenfaces-build/venv
    ~/.cache/eigenfaces-build/venv/bin/pip install mediapipe==1.3.0 numpy pillow
    ~/.cache/eigenfaces-build/venv/bin/python outreach/eigenfaces/tools/make_face_data.py
Options:
    --work DIR   downloads and caches (default ~/.cache/eigenfaces-build); delete it afterwards
    --out DIR    where faces.json and faces.bin go (default: ../data, next to this folder)
    --thumb PNG  where the card picture goes (default: ../thumb.png)
    --drop-pictures  only take the pictures of NOT_THE_PERSON out of an existing OUT/faces.json

The data files (js/faces.js reads them; its top comment describes the same format)
  faces.json, the header, a JSON object:
    format          1
    width, height   size of a face picture in pixels (64 x 80); pixels go row by row, top first
    count           K, the number of eigenfaces
    template        {left: [x, y], right: [x, y]}: where the two eye centres go, in pixels of
                    the face picture (pixel (i, j) covers x from i to i + 1, y from j to j + 1)
    gray            [r, g, b]: the weights that turn a colour (0..255 each) into brightness:
                    (r·R + g·G + b·B) / 255
    ellipse         {cx, cy, rx, ry}: pixel (i, j) is inside the face-shaped ellipse when
                    ((i + 0.5 - cx) / rx)² + ((j + 0.5 - cy) / ry)² <= 1
    level, contrast the normalization of a face picture b (brightness 0..1): inside the ellipse
                    b becomes level + contrast · (b - m) / s, with m and s the mean and standard
                    deviation (over the pixels inside the ellipse; population formula); outside,
                    it becomes level. A picture with s = 0 becomes level everywhere.
    metric          {name, description}: the distance between two sets of coordinates p and q
                    is 1 - cos(angle between p·metricScale and q·metricScale), products taken
                    coordinate by coordinate (metricScale is an array, below)
    people          [[name, wiki, images, usable], ...], one per LFW person, in LFW order:
                    name    readable ("George W Bush")
                    wiki    English Wikipedia page title (underscores), "" when there is none:
                            no page, a disambiguation page, no lead picture, a redirect to
                            someone or something else, not a person alive in 2000 or later,
                            or a lead picture that does not show the person
                    images  how many photos the person's coordinates average
                    usable  1, or 0 when none of the person's photos passed the quality checks
                            (then the coordinates average all the photos that could be cut out)
    neighbourCount  how many neighbours each person has in the look-alike graph (10)
    mystery         [{person}, ...]: the "guess who" photos (person = index in people); each
                    photo is left out of the person's average AND of the PCA
    directions      ["smile", "glasses", "beard", "mouthOpen"]: names of the rows of the
                    directions array
    pixelPairs      {count, near: {a, b, correlation}, far: {a, b, correlation}}: a and b are
                    [x, y] pixels of the face picture; correlation is Pearson's r over the
                    count faces
    samples         [{person}, ...]: who the real face pictures of the samples array are
    about           aggregate numbers about the data; about.sources says where each comes from
    arrays          {name: {offset, type, shape}}: where each array lies in faces.bin
  faces.bin, the arrays, little-endian, each starting at a multiple of 4 bytes:
    mean            float32 [width·height]   the mean face (normalized brightness)
    eigenfaces      int8 [K, width·height]   eigenface k is eigenfaces[k] · eigenfaceScale[k]
    eigenfaceScale  float32 [K]              (unit length up to the rounding to int8)
    spread          float32 [K]              standard deviation of each coordinate over the
                                             usable people
    coords          int8 [people, K]         coordinates of person p: coords[p] · coordScale,
    coordScale      float32 [K]              the average over the person's usable photos
    metricScale     float32 [K]              see metric
    neighbours      uint16 [people, 10]      the 10 nearest usable people of each usable
                                             person, nearest first; 65535 for unusable people
    mystery         float32 [mysteries, K]   coordinates of each "guess who" photo
    directions      float32 [directions, K]  a step along each named direction, in coordinates
    pixelPairs      uint8 [2, count, 2]      brightness · 255 (picture before normalization) of
                                             pixels a and b ([pair][face][a or b]), pair 0 is
                                             near, 1 is far
    samples         uint8 [samples, width·height]  real face pictures (before normalization),
                                             brightness · 255
"""
import argparse
import difflib
import json
import math
import os
import re
import sys
import tarfile
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from multiprocessing import Pool

import numpy as np
from PIL import Image

# ---------- choices (the measurements behind them are printed when the script runs) ----------

WIDTH, HEIGHT = 64, 80                    # a face picture: forehead to chin, a little margin
TEMPLATE = {"left": (20.0, 28.0), "right": (44.0, 28.0)}   # eye centres, 24 pixels apart
GRAY = (0.299, 0.587, 0.114)              # brightness from R, G, B (ITU-R BT.601 weights)


def make_ellipse():
    """The face-shaped ellipse, from the eye template: a face is about 2.2 eye distances wide
    (cheekbone to cheekbone) and reaches from about 0.9 eye distances above the eyes (the
    forehead) to about 1.9 below (the chin)."""
    (lx, ly), (rx, _) = TEMPLATE["left"], TEMPLATE["right"]
    gap = rx - lx
    return {"cx": (lx + rx) / 2, "cy": ly + 0.48 * gap, "rx": 1.1 * gap, "ry": 1.4 * gap}


ELLIPSE = make_ellipse()
K = 200                                   # eigenfaces kept
NEIGHBOURS = 10                           # neighbours of each person in the look-alike graph

# quality checks (see find_bad_photos)
MAX_TILT_DEGREES = 20         # angle of the line between the eyes
MAX_TURN = 0.35               # sideways offset of the nose tip from the eyes' midpoint,
                              # in eye distances
EYE_DISTANCE_RANGE = (25, 65)  # in pixels of the 250 x 250 LFW photo
MAX_SUNGLASSES = 0.0          # the "Sunglasses" attribute value (a classifier's score)
WORST_FIT_SHARE = 0.02        # share of photos, the ones the eigenfaces explain worst, set aside

# the "guess who" people and the real faces shown when zooming into pixels: people with many
# photos whom the general public knows
MYSTERY_PEOPLE = [
    "George_W_Bush", "Arnold_Schwarzenegger", "Serena_Williams", "Tom_Hanks", "Jennifer_Lopez",
    "Colin_Powell", "Tony_Blair", "Nicole_Kidman", "Vladimir_Putin", "Bill_Clinton",
    "Angelina_Jolie", "David_Beckham",
]
SAMPLE_PEOPLE = [
    "Jennifer_Aniston", "Halle_Berry", "Michael_Schumacher", "Tiger_Woods", "Hugo_Chavez",
    "Fidel_Castro", "Julianne_Moore", "Bill_Gates", "Venus_Williams", "Pierce_Brosnan",
    "Meryl_Streep", "Kofi_Annan", "Jose_Maria_Aznar", "Queen_Elizabeth_II", "Michael_Jackson",
    "Jackie_Chan",
]

# two pairs of pixels of the face picture: neighbours on the left cheek, and a forehead pixel
# with a pixel of the top left corner (background or hair)
NEAR_PAIR = ((18, 46), (19, 46))
FAR_PAIR = ((32, 14), (2, 2))
PAIR_FACES = 2000

# ---------- sources ----------

LFW_URL = "https://ndownloader.figshare.com/files/5976015"     # lfw-funneled.tgz
ATTRIBUTES_URL = (
    "https://www.cs.columbia.edu/CAVE/databases/pubfig/download/lfw_attributes.txt")
MODEL_URL = ("https://storage.googleapis.com/mediapipe-models/face_landmarker/"
             "face_landmarker/float16/1/face_landmarker.task")
ACTION_URL = "https://en.wikipedia.org/w/api.php"
USER_AGENT = "eigenfaces-data-build/1.0"
SECONDS_BETWEEN_REQUESTS = 6.5   # Wikimedia allows about 10 a minute to anonymous scripts

LEFT_EYE_CORNERS = (33, 133)     # face landmarker landmarks of the eye on the picture's left
RIGHT_EYE_CORNERS = (362, 263)
NOSE_TIP = 1


# ---------- downloads ----------

def download(url, path):
    """Downloads url to path, unless path is already there."""
    if os.path.exists(path):
        return
    os.makedirs(os.path.dirname(path), exist_ok=True)
    print("downloading", url, flush=True)
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=120) as response:
        with open(path + ".part", "wb") as file:
            while True:
                chunk = response.read(1 << 20)
                if not chunk:
                    break
                file.write(chunk)
    os.replace(path + ".part", path)


def prepare_inputs(work):
    """Downloads what the build needs; returns the folder of the LFW photos."""
    archive = os.path.join(work, "download", "lfw-funneled.tgz")
    download(LFW_URL, archive)
    download(ATTRIBUTES_URL, os.path.join(work, "download", "lfw_attributes.txt"))
    download(MODEL_URL, os.path.join(work, "download", "face_landmarker.task"))
    root = os.path.join(work, "lfw", "lfw_funneled")
    if not os.path.isdir(root):
        print("unpacking", archive, flush=True)
        with tarfile.open(archive) as tar:
            tar.extractall(os.path.join(work, "lfw"), filter="data")
    return root


def list_photos(root):
    """The LFW people (folder names, sorted) and photos (paths relative to root, sorted by
    person and number), and the person of each photo (index into the people)."""
    people = sorted(name for name in os.listdir(root) if os.path.isdir(os.path.join(root, name)))
    paths, owner = [], []
    for index, name in enumerate(people):
        for file in sorted(os.listdir(os.path.join(root, name))):
            if file.endswith(".jpg"):
                paths.append(name + "/" + file)
                owner.append(index)
    return people, paths, np.array(owner)


# ---------- the eyes ----------

_landmarker = None


def _start_landmarker(model_path):
    """Makes this process's face landmarker (each worker of the pool has its own)."""
    global _landmarker
    from mediapipe.tasks import python as mp_python
    from mediapipe.tasks.python import vision
    _landmarker = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(
        base_options=mp_python.BaseOptions(model_asset_path=model_path),
        running_mode=vision.RunningMode.IMAGE, num_faces=4))


def _landmarks_of(path):
    """Eye centres and nose tip of the face nearest the middle of the photo (LFW centres the
    person it names), in pixels, as [left x, left y, right x, right y, nose x, nose y] (NaN when
    there is no face), and how many faces the landmarker saw."""
    import mediapipe as mp
    rgb = np.ascontiguousarray(np.asarray(Image.open(path).convert("RGB")))
    height, width = rgb.shape[:2]
    found = _landmarker.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb))
    best, best_distance = None, math.inf
    for face in found.face_landmarks:
        points = np.array([[mark.x * width, mark.y * height] for mark in face])
        distance = np.hypot(*(points.mean(axis=0) - [width / 2, height / 2]))
        if distance < best_distance:
            best, best_distance = points, distance
    if best is None:
        return np.full(6, np.nan), 0
    left = best[list(LEFT_EYE_CORNERS)].mean(axis=0)
    right = best[list(RIGHT_EYE_CORNERS)].mean(axis=0)
    return np.concatenate([left, right, best[NOSE_TIP]]), len(found.face_landmarks)


def find_eyes(work, root, paths):
    """Eyes and nose tip of every photo (see _landmarks_of), cached in the work folder."""
    cache = os.path.join(work, "eyes.npz")
    if os.path.exists(cache):
        saved = np.load(cache)
        if list(saved["paths"]) == paths:
            return saved["points"], saved["faces"]
    print("finding the eyes in", len(paths), "photos", flush=True)
    model = os.path.join(work, "download", "face_landmarker.task")
    # each worker holds its own landmarker (under 200 MB each, measured)
    with Pool(min(8, os.cpu_count()), initializer=_start_landmarker, initargs=(model,)) as pool:
        answers = pool.map(_landmarks_of, [os.path.join(root, path) for path in paths],
                           chunksize=32)
    points = np.array([answer[0] for answer in answers])
    faces = np.array([answer[1] for answer in answers])
    np.savez(cache, paths=np.array(paths), points=points, faces=faces)
    return points, faces


# ---------- cutting the face out ----------

def brightness(path):
    """The photo as brightness 0..1 (float64, height x width), from its sRGB colours."""
    rgb = np.asarray(Image.open(path).convert("RGB"), dtype=np.float64)
    return (GRAY[0] * rgb[..., 0] + GRAY[1] * rgb[..., 1] + GRAY[2] * rgb[..., 2]) / 255


def align(photo, left, right, width=WIDTH, height=HEIGHT):
    """The face picture (float32, width·height, row by row) cut out of photo (brightness,
    height x width) by the similarity transform that sends the template eyes to the photo's
    eyes left and right (pixels, [x, y]; pixel (i, j) of an image covers x from i to i + 1).

    The template scales with the picture: its eyes sit at the same fractions of width and
    height. Each picture pixel averages n x n points spread evenly over it, n being the
    transform's scale rounded up (so that every photo pixel under it counts); each point is a
    bilinear sample of the photo, the photo's edge pixels repeated beyond its border.
    js/align.js does exactly this."""
    home_left_x = TEMPLATE["left"][0] * width / WIDTH
    home_left_y = TEMPLATE["left"][1] * height / HEIGHT
    home_right_x = TEMPLATE["right"][0] * width / WIDTH
    home_right_y = TEMPLATE["right"][1] * height / HEIGHT
    # the transform as a complex number: photo point = left + zoom · (picture point - home left)
    zoom = (complex(right[0] - left[0], right[1] - left[1])
            / complex(home_right_x - home_left_x, home_right_y - home_left_y))
    n = max(1, math.ceil(abs(zoom)))
    offsets = (np.arange(n) + 0.5) / n
    u = (np.arange(width)[:, None] + offsets[None, :]).ravel() - home_left_x
    v = (np.arange(height)[:, None] + offsets[None, :]).ravel() - home_left_y
    du, dv = np.meshgrid(u, v)
    x = left[0] + zoom.real * du - zoom.imag * dv - 0.5
    y = left[1] + zoom.imag * du + zoom.real * dv - 0.5
    rows, cols = photo.shape
    x0, y0 = np.floor(x), np.floor(y)
    tx, ty = x - x0, y - y0
    xa = np.clip(x0, 0, cols - 1).astype(int)
    xb = np.clip(x0 + 1, 0, cols - 1).astype(int)
    ya = np.clip(y0, 0, rows - 1).astype(int)
    yb = np.clip(y0 + 1, 0, rows - 1).astype(int)
    samples = ((photo[ya, xa] * (1 - tx) + photo[ya, xb] * tx) * (1 - ty)
               + (photo[yb, xa] * (1 - tx) + photo[yb, xb] * tx) * ty)
    return samples.reshape(height, n, width, n).mean(axis=(1, 3)).astype(np.float32).ravel()


def align_all(root, paths, points):
    """Face pictures of all photos (float32, photos x width·height; zeros where no eyes)."""
    pictures = np.zeros((len(paths), WIDTH * HEIGHT), dtype=np.float32)
    for index, path in enumerate(paths):
        if not np.isnan(points[index, 0]):
            photo = brightness(os.path.join(root, path))
            pictures[index] = align(photo, points[index, 0:2], points[index, 2:4])
    return pictures


def ellipse_mask():
    """Which pixels of the face picture lie inside the face-shaped ellipse (bool, row by row)."""
    x, y = np.meshgrid(np.arange(WIDTH) + 0.5, np.arange(HEIGHT) + 0.5)
    inside = (((x - ELLIPSE["cx"]) / ELLIPSE["rx"]) ** 2
              + ((y - ELLIPSE["cy"]) / ELLIPSE["ry"]) ** 2 <= 1)
    return inside.ravel()


def normalize(pictures, mask, level, contrast):
    """Brightness and contrast evened out inside the ellipse, flat level outside (see the
    top of this file). pictures: float32, photos x width·height."""
    inside = pictures[:, mask].astype(np.float64)
    mean = inside.mean(axis=1, keepdims=True)
    deviation = inside.std(axis=1, keepdims=True)
    flat = deviation[:, 0] == 0
    deviation[flat] = 1
    result = np.full(pictures.shape, level, dtype=np.float32)
    result[:, mask] = level + contrast * (inside - mean) / deviation
    result[flat] = level
    return result


# ---------- principal components ----------

def principal_components(faces, count):
    """Mean face, the first count eigenfaces (rows, unit length) and all the variances along
    them, of faces (float32, photos x pixels). Each eigenface's sign is chosen so that its
    largest pixel (in size) is positive."""
    mean = faces.mean(axis=0, dtype=np.float64).astype(np.float32)
    centred = faces - mean
    covariance = (centred.T @ centred).astype(np.float64) / (len(faces) - 1)
    del centred
    variances, vectors = np.linalg.eigh(covariance)
    order = np.argsort(variances)[::-1]
    variances = np.clip(variances[order], 0, None)
    eigenfaces = vectors[:, order[:count]].T.astype(np.float32)
    largest = np.argmax(np.abs(eigenfaces), axis=1)
    eigenfaces *= np.sign(eigenfaces[np.arange(count), largest])[:, None]
    return mean, eigenfaces, variances


def residual_lengths(faces, mean, eigenfaces):
    """Length of what the eigenfaces cannot explain of each face."""
    centred = faces - mean
    rebuilt = (centred @ eigenfaces.T) @ eigenfaces
    return np.linalg.norm(centred - rebuilt, axis=1)


# ---------- attributes (Kumar et al. 2009) ----------

def read_attributes(path, paths):
    """The LFW attribute values of every photo, as ({attribute name: column}, values), values
    being float photos x attributes, NaN for the photos the file does not cover."""
    with open(path) as file:
        lines = [line.rstrip("\n").split("\t") for line in file]
    names = lines[1][3:]           # the second line: "#", "person", "imagenum", attributes...
    row_of = {path: row for row, path in enumerate(paths)}
    values = np.full((len(paths), len(names)), np.nan)
    for fields in lines[2:]:
        folder = fields[0].replace(" ", "_")
        key = "%s/%s_%04d.jpg" % (folder, folder, int(fields[1]))
        if key in row_of:
            values[row_of[key]] = [float(value) for value in fields[2:]]
    return {name: column for column, name in enumerate(names)}, values


# ---------- the network: Wikipedia ----------

_last_request = 0.0


def fetch_json(url, extra_headers=None):
    """GET url and parse it as JSON, politely: never faster than SECONDS_BETWEEN_REQUESTS, and
    with a few retries, longer each time, on the errors that mean "try again later"."""
    global _last_request
    headers = {"User-Agent": USER_AGENT}
    headers.update(extra_headers or {})
    request = urllib.request.Request(url, headers=headers)
    for attempt in range(6):
        wait = SECONDS_BETWEEN_REQUESTS - (time.monotonic() - _last_request)
        if wait > 0:
            time.sleep(wait)
        _last_request = time.monotonic()
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                return json.load(response)
        except urllib.error.HTTPError as error:
            if error.code not in (429, 500, 502, 503, 504):
                raise
            retry_after = error.headers.get("Retry-After", "")
            pause = int(retry_after) if retry_after.isdigit() else 5 * 2 ** attempt
            print("  HTTP", error.code, "- waiting", pause, "s", flush=True)
        except (urllib.error.URLError, TimeoutError, ConnectionError) as error:
            pause = 5 * 2 ** attempt
            print("  network error", error, "- waiting", pause, "s", flush=True)
        time.sleep(pause)
    raise RuntimeError("no answer from " + url)


MISSING = {"type": "missing", "title": "", "item": "", "thumbnail": False}


def pages_of(titles):
    """What Wikipedia says about up to 50 page titles at once, as {title: answer}, where an
    answer is {type, title, item, thumbnail}: type is "standard", "disambiguation" or "missing";
    title is the page's own title after redirects, with underscores (the form the REST API
    takes); item is its Wikidata item; thumbnail says whether the page has a free lead picture
    (the one the REST summary shows as its thumbnail)."""
    params = {
        "action": "query", "format": "json", "formatversion": "2", "redirects": "1",
        "prop": "pageprops|pageimages", "ppprop": "disambiguation|wikibase_item",
        "piprop": "name", "pilimit": "50", "titles": "|".join(titles),
    }
    found, renamed = {}, {}
    while True:
        query = fetch_json(ACTION_URL + "?" + urllib.parse.urlencode(params))
        body = query.get("query", {})
        for step in body.get("normalized", []) + body.get("redirects", []):
            renamed[step["from"]] = step["to"]
        for page in body.get("pages", []):
            info = found.setdefault(page["title"], dict(MISSING))
            if page.get("missing") or page.get("invalid"):
                continue
            props = page.get("pageprops", {})
            if info["type"] == "missing" or "disambiguation" in props:
                info["type"] = "disambiguation" if "disambiguation" in props else "standard"
            info["title"] = page["title"].replace(" ", "_")
            info["item"] = props.get("wikibase_item", info["item"])
            info["thumbnail"] = info["thumbnail"] or "pageimage" in page
        if "continue" not in query:
            break
        params.update(query["continue"])
    answers = {}
    for title in titles:
        final, hops = title, 0
        while final in renamed and hops < 5:
            final, hops = renamed[final], hops + 1
        answers[title] = found.get(final, dict(MISSING))
    return answers


def with_initial_dots(name):
    """LFW writes middle initials without a dot ("George W Bush"); Wikipedia mostly with one."""
    return re.sub(r"\b([A-Z])\b(?!\.)", r"\1.", name)


def save_json(data, path):
    with open(path + ".part", "w") as file:
        json.dump(data, file)
    os.replace(path + ".part", path)


def look_up_wikipedia(names, cache_path):
    """The Wikipedia page of every LFW name (folder name, e.g. "George_W_Bush"), cached in
    cache_path so that a second run asks nothing. A name that has no page is tried once more
    with dots after its initials. Titles go 50 to a request: Wikipedia allows a client that
    gives no contact address about 10 requests a minute."""
    cache = {}
    if os.path.exists(cache_path):
        with open(cache_path) as file:
            cache = json.load(file)
    todo = [name for name in names if name not in cache]
    print("Wikipedia:", len(todo), "of", len(names), "names to look up", flush=True)
    for start in range(0, len(todo), 50):
        batch = todo[start:start + 50]
        answers = pages_of([name.replace("_", " ") for name in batch])
        for name in batch:
            cache[name] = answers[name.replace("_", " ")]
        save_json(cache, cache_path)
        print("  ", start + len(batch), "looked up", flush=True)
    retry = [name for name in names if cache[name]["type"] == "missing"
             and cache[name].get("dotted") is None
             and with_initial_dots(name.replace("_", " ")) != name.replace("_", " ")]
    print("Wikipedia:", len(retry), "names to try again with dots", flush=True)
    for start in range(0, len(retry), 50):
        batch = retry[start:start + 50]
        answers = pages_of([with_initial_dots(name.replace("_", " ")) for name in batch])
        for name in batch:
            answer = answers[with_initial_dots(name.replace("_", " "))]
            answer["dotted"] = True
            cache[name] = answer
        save_json(cache, cache_path)
    return cache


def life_categories():
    """The Wikipedia categories that mark the page of a person alive in 2000 or later: living
    people, and the deaths of each year from 2000 on."""
    this_year = time.gmtime().tm_year
    return ["Category:Living people"] + [
        "Category:%d deaths" % year for year in range(2000, this_year + 1)]


def look_up_lives(titles, cache_path):
    """For each Wikipedia title, whether its page is about a person alive in 2000 or later
    (it is in one of life_categories()), as {title: bool}; cached in cache_path."""
    cache = {}
    if os.path.exists(cache_path):
        with open(cache_path) as file:
            cache = json.load(file)
    todo = sorted(set(title for title in titles if title and title not in cache))
    print("Wikipedia:", len(todo), "pages to check for a person's life", flush=True)
    for start in range(0, len(todo), 50):
        batch = todo[start:start + 50]
        params = {
            "action": "query", "format": "json", "formatversion": "2",
            "prop": "categories", "cllimit": "max", "clcategories": "|".join(life_categories()),
            "titles": "|".join(title.replace("_", " ") for title in batch),
        }
        alive = set()
        while True:
            query = fetch_json(ACTION_URL + "?" + urllib.parse.urlencode(params))
            for page in query.get("query", {}).get("pages", []):
                if page.get("categories"):
                    alive.add(page["title"].replace(" ", "_"))
            if "continue" not in query:
                break
            params.update(query["continue"])
        for title in batch:
            cache[title] = title in alive
        save_json(cache, cache_path)
    return cache


# Wikipedia pages whose lead picture does not show the person: a newspaper, a signature, a trophy
# case, a coat of arms, a logo, a group in which the person cannot be told apart. The page shows
# the picture next to the person's name, so these people get no picture. Found by eye on
# 2026-12-06 among the lead pictures in which MediaPipe's face landmarker finds no face.
NOT_THE_PERSON = {"Naji_Sabri", "Curtis_Strange", "Dan_Guerrero", "Eli_Rosenbaum", "Bob_Nardelli",
                  "Darvis_Patton", "Gerald_Barbarito", "Hal_Sutton", "Hubert_Green",
                  "Jennifer_&_Kevin_McCoy", "John_Gruden", "Joseph_Anthony_Galante",
                  "Justin_Leonard", "Ken_Macha", "Luo_Linquan", "Martin_Bandier",
                  "Marty_Mornhinweg", "Norodom_Chakrapong", "Randy_Ferbey", "Richard_Lennon",
                  "Thomas_Vose_Daily", "Todd_MacCulloch", "Yori_Boy_Campas"}

# words that come before or after a name without being part of it
TITLES_OF_RANK = {"king", "queen", "prince", "princess", "sheikh", "sultan", "begum", "pope",
                  "emperor", "empress", "sir", "dame", "lady"}
NAME_SUFFIXES = {"jr", "sr", "ii", "iii", "iv"}
NICKNAMES = {"bill": "william", "bob": "robert", "bobby": "robert", "ted": "edward",
             "chuck": "charles", "dick": "richard", "jim": "james", "jimmy": "james",
             "larry": "lawrence", "tom": "thomas", "tommy": "thomas", "peggy": "margaret"}
LETTERS_WITHOUT_ACCENT = str.maketrans({"đ": "dj", "Đ": "Dj", "ł": "l", "Ł": "L", "ø": "o",
                                        "Ø": "O", "ı": "i", "ß": "ss", "æ": "ae", "Æ": "Ae"})


def name_words(text):
    """The words of a name or page title, lowercase, without accents, apostrophes, words of
    rank or anything in brackets; initials written apart ("A. J.") joined ("aj")."""
    text = re.sub(r"\(.*?\)", " ", text.replace("_", " ").replace("'", ""))
    text = unicodedata.normalize("NFKD", text.translate(LETTERS_WITHOUT_ACCENT))
    text = text.encode("ascii", "ignore").decode().lower()
    words = []
    for word in re.split(r"[^a-z0-9]+", text):
        if not word or word in TITLES_OF_RANK:
            continue
        if len(word) == 1 and words and words[-1].isalpha() and len(words[-1]) == 1:
            words[-1] += word
        else:
            words.append(word)
    return words


def alike(word, other):
    """Two spellings of the same word (Schroeder, Schröder; Aliev, Aliyev)."""
    return word == other or difflib.SequenceMatcher(None, word, other).ratio() >= 0.75


def same_person(name, title):
    """Whether a page title names the person an LFW name names. Redirects send some LFW names
    to someone else's page (a relative, an event): accept the title when all its words are in
    the name (Nicanor Duarte Frutos: Nicanor Duarte), when it is the name written together, or
    when the surnames match and so do the first names, by their first two letters or as a
    nickname (Rudolph Giuliani: Rudy Giuliani; Edward Kennedy: Ted Kennedy)."""
    words, page = name_words(name), name_words(title)
    if not words or not page:
        return False
    if all(any(alike(word, other) for other in words) for word in page):
        return True
    if "".join(words) == "".join(page):
        return True
    core = [word for word in words if word not in NAME_SUFFIXES] or words
    first, surname = core[0], core[-1]
    if not any(alike(surname, word) for word in page):
        return False
    return any(first[:2] == word[:2] or NICKNAMES.get(first) == word
               or NICKNAMES.get(word) == first for word in page)


def wiki_titles(names, work):
    """The Wikipedia title of every LFW name, "" when it has none worth showing: no page, a
    disambiguation page, no lead picture, a page that is about someone or something else
    (see same_person), not the page of a person alive in 2000 or later (the LFW photos are
    from news of the early 2000s: a namesake who died earlier is someone else; one born later
    is not caught, but there are few), or a lead picture that does not show the person
    (NOT_THE_PERSON)."""
    pages = look_up_wikipedia(names, os.path.join(work, "wikipedia.json"))
    candidates = [page["title"] for page in pages.values()
                  if page["type"] == "standard" and page["thumbnail"]]
    alive = look_up_lives(candidates, os.path.join(work, "lives.json"))
    titles = []
    for name in names:
        page = pages[name]
        good = (page["type"] == "standard" and page["thumbnail"] and alive.get(page["title"])
                and same_person(name, page["title"]) and page["title"] not in NOT_THE_PERSON)
        titles.append(page["title"] if good else "")
    return titles


def drop_pictures_not_of_the_person(out):
    """In an existing OUT/faces.json, the title of every person in NOT_THE_PERSON becomes "",
    and about.peopleWithWiki is counted again; nothing else changes, faces.bin included. For
    data built before a page was added to NOT_THE_PERSON."""
    path = os.path.join(out, "faces.json")
    with open(path, encoding="utf-8") as file:
        header = json.load(file)
    people = header["people"]
    for person in people:
        if person[1] in NOT_THE_PERSON:
            print("  no picture for", person[0])
            person[1] = ""
    header["about"]["peopleWithWiki"] = sum(1 for person in people if person[1] and person[3])
    with open(path + ".part", "w", encoding="utf-8") as file:
        json.dump(header, file, separators=(",", ":"), ensure_ascii=False)
    os.replace(path + ".part", path)


# ---------- comparing faces ----------

def unit_rows(vectors):
    length = np.linalg.norm(vectors, axis=1, keepdims=True)
    return vectors / np.where(length > 0, length, 1)


def squared_distances(queries, gallery):
    return ((queries ** 2).sum(1)[:, None] - 2 * queries @ gallery.T
            + (gallery ** 2).sum(1)[None, :])


def identification(coords, owner, people_count, weights, skip, cosine):
    """How often a photo's nearest person is the right one, for every photo of a person with at
    least 2 photos, the photo being left out of its own person's average. Coordinates are
    multiplied by weights, the first skip are dropped, and with cosine every vector is made unit
    length (squared Euclidean distance between unit vectors = 2 - 2 cos).
    Returns top 1, top 10, the same top 1 averaged person by person, and, for the photos of
    people with a single photo, the share whose nearest other person has 10 photos or more."""
    def shaped(vectors):
        vectors = vectors[:, skip:] * weights[skip:]
        return unit_rows(vectors) if cosine else vectors
    counts = np.bincount(owner, minlength=people_count)
    sums = np.zeros((people_count, coords.shape[1]))
    np.add.at(sums, owner, coords)
    averages = (sums / np.maximum(counts, 1)[:, None]).astype(np.float32)
    queries = np.where(counts[owner] >= 2)[0]
    own = owner[queries]
    n = counts[own][:, None].astype(np.float32)
    left_out = (n * averages[own] - coords[queries]) / (n - 1)
    gallery = shaped(averages)
    asked = shaped(coords[queries])
    distances = squared_distances(asked, gallery)
    distances[:, counts == 0] = np.inf
    distances[np.arange(len(queries)), own] = ((asked - shaped(left_out)) ** 2).sum(1)
    rank = (distances < distances[np.arange(len(queries)), own][:, None]).sum(1)
    del distances
    per_person = np.bincount(own, weights=rank == 0, minlength=people_count)
    many = counts >= 2
    singles = np.where(counts[owner] == 1)[0]
    distances = squared_distances(shaped(coords[singles]), gallery)
    distances[:, counts == 0] = np.inf
    distances[np.arange(len(singles)), owner[singles]] = np.inf
    winners = distances.argmin(1)
    return ((rank == 0).mean(), (rank < 10).mean(), (per_person[many] / counts[many]).mean(),
            (counts[winners] >= 10).mean(), len(queries))


def nearest_people(vectors, usable, count):
    """For each row of vectors (unit length), the count nearest usable rows by cosine,
    nearest first, never itself."""
    similarity = vectors @ vectors.T
    similarity[:, ~usable] = -np.inf
    np.fill_diagonal(similarity, -np.inf)
    best = np.argpartition(-similarity, count, axis=1)[:, :count]
    order = np.argsort(-np.take_along_axis(similarity, best, axis=1), axis=1)
    return np.take_along_axis(best, order, axis=1)


def graph_summary(neighbours, usable, rng):
    """How connected the look-alike graph is (links taken both ways, as chain() in faces.js
    takes them): from 50 random usable people, how many people each reaches (at most, of all
    the starts: fewest and most), and the average and largest number of steps to them."""
    links = [set() for _ in range(len(neighbours))]
    for person in np.where(usable)[0]:
        for other in neighbours[person]:
            links[int(person)].add(int(other))
            links[int(other)].add(int(person))

    def steps_from(start):
        steps = {start: 0}
        frontier = [start]
        while frontier:
            following = []
            for person in frontier:
                for other in links[person]:
                    if other not in steps:
                        steps[other] = steps[person] + 1
                        following.append(other)
            frontier = following
        return steps

    reached, lengths = [], []
    for start in rng.choice(np.where(usable)[0], 50, replace=False):
        steps = steps_from(int(start))
        reached.append(len(steps))
        lengths.extend(steps.values())
    return min(reached), max(reached), float(np.mean(lengths)), max(lengths)


# ---------- the parts of the data ----------

def find_bad_photos(points, attributes, columns):
    """Photos to set aside before any PCA, as {reason: bool array}: no face found, sunglasses,
    eyes implausibly close or far, head tilted or turned too much."""
    left, right, nose = points[:, 0:2], points[:, 2:4], points[:, 4:6]
    across = right - left
    gap = np.hypot(across[:, 0], across[:, 1])
    tilt = np.degrees(np.arctan2(across[:, 1], across[:, 0]))
    middle = (left + right) / 2
    turn = ((nose - middle) * across).sum(1) / np.where(gap > 0, gap, 1) ** 2
    sunglasses = attributes[:, columns["Sunglasses"]] > MAX_SUNGLASSES
    missing = np.isnan(points[:, 0])
    with np.errstate(invalid="ignore"):
        return {
            "no face found": missing,
            "sunglasses": sunglasses & ~missing,
            "eye distance": ~missing & ((gap < EYE_DISTANCE_RANGE[0])
                                        | (gap > EYE_DISTANCE_RANGE[1])),
            "head tilted": ~missing & (np.abs(tilt) > MAX_TILT_DEGREES),
            "head turned": ~missing & (np.abs(turn) > MAX_TURN),
        }


def choose_photo(candidates, coords, average, scale):
    """Of the candidate photos, the one most like the average (cosine of scaled coordinates)."""
    vectors = unit_rows(coords[candidates] * scale)
    target = average * scale
    return candidates[np.argmax(vectors @ (target / np.linalg.norm(target)))]


def make_directions(coords, attributes, columns, usable):
    """A step along smiling, glasses, beard and open mouth, in coordinates: the average
    coordinates of the photos with the attribute minus those of the photos clearly without it.
    Thresholds on the attribute values (classifier scores, 0 = undecided) keep only clear cases.
    To keep sex out of the directions, the difference is taken among the photos labelled male
    and among those labelled female separately, and the two are averaged; the beard direction
    is taken among men only."""
    def value(name):
        return attributes[:, columns[name]]
    with np.errstate(invalid="ignore"):
        male = value("Male") > 0
        female = value("Male") < 0
        groups = {
            "smile": (value("Smiling") > 1, value("Smiling") < -1),
            "glasses": (value("Eyeglasses") > 1,
                        (value("Eyeglasses") < -1) & (value("No Eyewear") > 1)),
            "beard": ((value("No Beard") < -0.5) | (value("Mustache") > 0.5)
                      | (value("Goatee") > 0.5),
                      (value("No Beard") > 1) & (value("Mustache") < -1)),
            "mouthOpen": (value("Mouth Wide Open") > 0, value("Mouth Closed") > 1),
        }
    names, vectors, sizes = [], [], {}
    for name, (with_it, without_it) in groups.items():
        sexes = [male] if name == "beard" else [male, female]
        steps = []
        sizes[name] = [0, 0]
        for sex in sexes:
            yes = usable & sex & with_it
            no = usable & sex & without_it
            if yes.sum() < 20 or no.sum() < 20:
                continue          # too few photos for an average worth the name
            steps.append(coords[yes].mean(axis=0) - coords[no].mean(axis=0))
            sizes[name][0] += int(yes.sum())
            sizes[name][1] += int(no.sum())
        names.append(name)
        vectors.append(np.mean(steps, axis=0))
    return names, np.array(vectors, dtype=np.float32), sizes


def pixel_pairs(pictures, usable, rng):
    """Brightness of the near pair and of the far pair of pixels in PAIR_FACES random usable
    face pictures (before normalization), and the correlation of each pair."""
    chosen = rng.choice(np.where(usable)[0], PAIR_FACES, replace=False)
    values, correlations = [], []
    for (ax, ay), (bx, by) in (NEAR_PAIR, FAR_PAIR):
        a = pictures[chosen, ay * WIDTH + ax]
        b = pictures[chosen, by * WIDTH + bx]
        values.append(np.stack([a, b], axis=1))
        correlations.append(float(np.corrcoef(a, b)[0, 1]))
    values = np.clip(np.round(np.array(values) * 255), 0, 255).astype(np.uint8)
    return values, correlations


def quantize_rows(matrix):
    """int8 copy of each row with its own scale: row ≈ int8 row · scale."""
    scale = np.abs(matrix).max(axis=1) / 127
    scale[scale == 0] = 1
    return np.round(matrix / scale[:, None]).astype(np.int8), scale.astype(np.float32)


def quantize_columns(matrix):
    """int8 copy of each column with its own scale: column ≈ int8 column · scale."""
    values, scale = quantize_rows(matrix.T)
    return np.ascontiguousarray(values.T), scale


# ---------- writing ----------

def write_data(out, header, arrays):
    """faces.json (header plus the layout of the arrays) and faces.bin (the arrays)."""
    os.makedirs(out, exist_ok=True)
    layout, offset = {}, 0
    with open(os.path.join(out, "faces.bin"), "wb") as file:
        for name, array in arrays.items():
            array = np.ascontiguousarray(array)
            assert array.dtype.byteorder in ("<", "=", "|")
            layout[name] = {"offset": offset, "type": str(array.dtype), "shape": array.shape}
            data = array.tobytes()
            file.write(data)
            offset += len(data)
            padding = -offset % 4
            file.write(b"\0" * padding)
            offset += padding
    header = dict(header, arrays=layout)
    with open(os.path.join(out, "faces.json"), "w") as file:
        json.dump(header, file, separators=(",", ":"), ensure_ascii=False)


def write_thumb(path, mean, eigenfaces, mask):
    """The card picture of the page: the mean face and the first six eigenfaces in a row, on
    the navy of the site, in the cream of its ink, same size and grid as fourier/thumb.png."""
    width, height, tile_w, tile_h, gap = 1188, 318, 112, 140, 28
    navy, cream, line = np.array([0, 33, 71]), np.array([244, 239, 230]), np.array([13, 44, 79])
    canvas = np.empty((height, width, 3)) + navy
    for x in range(18, width, 72):
        canvas[:, x] = line
    for y in range(55 - 72, height, 72):
        canvas[y] = line
    # the mean face is pale (all its faces' features blur together): stretched to full range
    low, high = mean[mask].min(), mean[mask].max()
    pictures = [np.clip((mean - low) / (high - low), 0, 1)]
    for face in eigenfaces[:6]:
        pictures.append(0.5 + 0.5 * face / np.abs(face).max())
    left = (width - len(pictures) * tile_w - (len(pictures) - 1) * gap) // 2
    top = (height - tile_h) // 2
    inside = Image.fromarray((mask.reshape(HEIGHT, WIDTH) * 255).astype(np.uint8))
    inside = np.asarray(inside.resize((tile_w, tile_h), Image.BICUBIC)) / 255
    for index, picture in enumerate(pictures):
        values = Image.fromarray((picture.reshape(HEIGHT, WIDTH) * 255).astype(np.uint8))
        values = np.asarray(values.resize((tile_w, tile_h), Image.BICUBIC)) / 255
        colour = navy + values[..., None] * (cream - navy)
        x = left + index * (tile_w + gap)
        alpha = inside[..., None]
        area = canvas[top:top + tile_h, x:x + tile_w]
        canvas[top:top + tile_h, x:x + tile_w] = alpha * colour + (1 - alpha) * area
    Image.fromarray(np.round(canvas).astype(np.uint8)).save(path, optimize=True)


# ---------- the whole build ----------

def main():
    here = os.path.dirname(os.path.abspath(__file__))
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--work", default=os.path.expanduser("~/.cache/eigenfaces-build"))
    parser.add_argument("--out", default=os.path.join(here, "..", "data"))
    parser.add_argument("--thumb", default=os.path.join(here, "..", "thumb.png"))
    parser.add_argument("--stop-after", choices=["wikipedia"], default=None)
    parser.add_argument("--drop-pictures", action="store_true")
    args = parser.parse_args()
    if args.drop_pictures:
        drop_pictures_not_of_the_person(args.out)
        return
    rng = np.random.default_rng(2002)
    started = time.time()

    root = prepare_inputs(args.work)
    names, paths, owner = list_photos(root)
    print(len(paths), "photos of", len(names), "people", flush=True)
    titles = wiki_titles(names, args.work)
    if args.stop_after == "wikipedia":
        return
    points, _ = find_eyes(args.work, root, paths)
    columns, attributes = read_attributes(
        os.path.join(args.work, "download", "lfw_attributes.txt"), paths)

    # cut out and normalize every face
    pictures = align_all(root, paths, points)
    mask = ellipse_mask()
    bad = find_bad_photos(points, attributes, columns)
    good = ~np.any(list(bad.values()), axis=0)
    inside = pictures[good][:, mask]
    level = round(float(inside.mean()), 3)
    contrast = round(float(inside.std(axis=1).mean()), 3)
    del inside
    faces = normalize(pictures, mask, level, contrast)
    print("cut out", (~bad["no face found"]).sum(), "faces; normalization level %.3f contrast"
          " %.3f; inside the ellipse: %d pixels" % (level, contrast, mask.sum()), flush=True)

    # first PCA: which faces the eigenfaces explain worst (occlusions, failed alignments)
    mean, eigenfaces, _ = principal_components(faces[good], K)
    fit = np.full(len(paths), np.inf)
    fit[good] = residual_lengths(faces[good], mean, eigenfaces)
    worst = np.quantile(fit[good], 1 - WORST_FIT_SHARE)
    bad["badly explained"] = good & (fit > worst)
    usable_photo = good & ~bad["badly explained"]
    for reason, which in bad.items():
        print("  set aside, %-16s %5d photos" % (reason, which.sum()))
    print("  usable photos", usable_photo.sum(), flush=True)

    # "guess who": the photo of each mystery person most like the rest of that person's photos
    coords_first = (faces - mean) @ eigenfaces.T
    first_spread = coords_first[usable_photo].std(axis=0)
    mystery_photos = []
    for name in MYSTERY_PEOPLE:
        person = names.index(name)
        candidates = np.where(usable_photo & (owner == person))[0]
        average = coords_first[candidates].mean(axis=0)
        mystery_photos.append(choose_photo(candidates, coords_first, average, 1 / first_spread))
    in_pca = usable_photo.copy()
    in_pca[mystery_photos] = False
    del coords_first

    # the PCA of the page
    mean, eigenfaces, variances = principal_components(faces[in_pca], K)
    coords = ((faces - mean) @ eigenfaces.T).astype(np.float32)
    print("PCA of %d photos; the first %d eigenfaces explain %.1f%% of the variance"
          % (in_pca.sum(), K, 100 * variances[:K].sum() / variances.sum()), flush=True)

    # people: the average of their photos (usable ones; all cut-out ones when none is usable)
    people_count = len(names)
    usable_person = np.bincount(owner[in_pca], minlength=people_count) > 0
    averaged = in_pca | (~usable_person[owner] & ~bad["no face found"])
    images = np.bincount(owner[averaged], minlength=people_count)
    sums = np.zeros((people_count, K))
    np.add.at(sums, owner[averaged], coords[averaged])
    person_coords = (sums / np.maximum(images, 1)[:, None]).astype(np.float32)
    spread = person_coords[usable_person].std(axis=0).astype(np.float32)

    # how well each way of comparing recognises people (photos inside the PCA, usable people)
    counts = np.bincount(owner[in_pca], minlength=people_count)
    within = coords[in_pca] - person_coords[owner[in_pca]]
    multi = counts[owner[in_pca]] >= 2
    within_spread = np.sqrt((within[multi] ** 2).sum(0)
                            / (multi.sum() - (counts >= 2).sum())).astype(np.float32)
    ones = np.ones(K, dtype=np.float32)
    ways = {
        "Euclidean": (ones, 0, False),
        "Euclidean, first dropped": (ones, 1, False),
        "Euclidean, first 2 dropped": (ones, 2, False),
        "Euclidean, first 3 dropped": (ones, 3, False),
        "cosine": (ones, 0, True),
        "whitened (/ spread)": (1 / spread, 0, False),
        "whitened cosine": (1 / spread, 0, True),
        "within-person-whitened cosine": (1 / within_spread, 0, True),
    }
    print("identification, K = %d (leave one photo out; strangers = photos of people with a"
          " single photo, %.1f%% of people have 10 photos or more):"
          % (K, 100 * (counts[usable_person] >= 10).mean()))
    table = {}
    for label, (weights, skip, cosine) in ways.items():
        top1, top10, balanced, hubs, queries = identification(
            coords[in_pca], owner[in_pca], people_count, weights, skip, cosine)
        table[label] = (top1, top10, balanced, hubs)
        print("  %-30s top 1 %.3f  top 10 %.3f  per person %.3f  strangers to 10+ %.3f"
              % (label, top1, top10, balanced, hubs), flush=True)
    print("  (%d photos asked)" % queries)
    metric_name = "within-person-whitened cosine"
    metric_scale = 1 / within_spread

    # the look-alike graph
    vectors = unit_rows(person_coords * metric_scale)
    neighbours = nearest_people(vectors, usable_person, NEIGHBOURS).astype(np.uint16)
    neighbours[~usable_person] = 65535
    fewest, most, mean_steps, most_steps = graph_summary(neighbours, usable_person, rng)
    print("look-alike graph: each of 50 random people reaches %d to %d of the %d usable"
          " people, in %.1f steps on average, at most %d"
          % (fewest, most, usable_person.sum(), mean_steps, most_steps), flush=True)

    # the mystery photos: how the page's nearest() ranks the right person
    mystery_coords = coords[mystery_photos]
    for photo, vector in zip(mystery_photos, mystery_coords):
        similarity = vectors @ (vector * metric_scale / np.linalg.norm(vector * metric_scale))
        similarity[~usable_person] = -np.inf
        rank = (similarity > similarity[owner[photo]]).sum()
        print("  guess who: %-40s rank of the right person %d" % (paths[photo], rank))

    # named directions, the pixel pairs, the real faces, the residuals of real faces
    direction_names, directions, direction_sizes = make_directions(
        coords, attributes, columns, in_pca)
    for name in direction_names:
        print("  direction %-9s from %d photos with, %d without"
              % (name, *direction_sizes[name]))
    pairs, correlations = pixel_pairs(pictures, in_pca, rng)
    print("  pixel pairs: near r = %.3f, far r = %.3f" % tuple(correlations))
    sample_photos = []
    for name in SAMPLE_PEOPLE:
        person = names.index(name)
        candidates = np.where(in_pca & (owner == person))[0]
        sample_photos.append(choose_photo(candidates, coords, person_coords[person],
                                          metric_scale))
    samples = np.clip(np.round(pictures[sample_photos] * 255), 0, 255).astype(np.uint8)

    # residuals of faces the PCA has not seen: two halves of the people, each PCA'd alone
    half = rng.random(people_count) < 0.5
    held_out = []
    for side in (half, ~half):
        train = in_pca & side[owner]
        test = in_pca & ~side[owner]
        part_mean, part_faces, _ = principal_components(faces[train], K)
        held_out.append(residual_lengths(faces[test], part_mean, part_faces))
    held_out = np.concatenate(held_out)
    seen = residual_lengths(faces[in_pca], mean, eigenfaces)
    residual = {"p5": float(np.percentile(held_out, 5)),
                "p50": float(np.percentile(held_out, 50)),
                "p95": float(np.percentile(held_out, 95))}
    upside_down = pictures[in_pca].reshape(-1, HEIGHT, WIDTH)[:, ::-1].reshape(-1, WIDTH * HEIGHT)
    upside_down = residual_lengths(normalize(upside_down, mask, level, contrast), mean, eigenfaces)
    flat = residual_lengths(np.full((1, WIDTH * HEIGHT), level, np.float32), mean, eigenfaces)
    print("  residual of unseen faces p5 %.3f p50 %.3f p95 %.3f; of faces in the PCA p50 %.3f;"
          " upside-down faces p5 %.3f p50 %.3f; a flat picture %.3f"
          % (residual["p5"], residual["p50"], residual["p95"], np.median(seen),
             np.percentile(upside_down, 5), np.median(upside_down), flat[0]))
    del upside_down

    # aggregate numbers for the page
    used = in_pca.copy()
    used[mystery_photos] = True
    labelled = used & ~np.isnan(attributes[:, columns["Male"]])
    photos_per_person = np.sort(np.bincount(owner[used], minlength=people_count))[::-1]
    top1, top10, _, _ = table[metric_name]
    about = {
        "lfwPeople": people_count,
        "lfwPhotos": len(paths),
        "people": int(usable_person.sum()),
        "photos": int(used.sum()),
        "peopleWithWiki": int(sum(1 for person in np.where(usable_person)[0] if titles[person])),
        "labelledPhotos": int(labelled.sum()),
        "malePhotos": round(float((attributes[labelled, columns["Male"]] > 0).mean()), 3),
        "whitePhotos": round(float((attributes[labelled, columns["White"]] > 0).mean()), 3),
        "topTenPhotos": round(float(photos_per_person[:10].sum() / used.sum()), 3),
        "residual": {key: round(value, 3) for key, value in residual.items()},
        "identification": {"top1": round(float(top1), 3), "top10": round(float(top10), 3),
                           "photos": int(queries)},
        "directions": direction_sizes,
        "sources": {
            "people, photos": "photos used: passed the quality checks (Labeled Faces in the "
                              "Wild, funneled, University of Massachusetts Amherst)",
            "malePhotos, whitePhotos": "share of the used photos that have attribute values "
                                       "whose 'Male' / 'White' value is positive (Kumar et al. "
                                       "2009, automatic classifiers, not human judgement)",
            "topTenPhotos": "share of the used photos that show the 10 people with most photos",
            "residual": "distanceFromFaceSpace of photos left out of the PCA (5th, 50th and 95th "
                        "percentile; two halves of the people, each projected on the "
                        "eigenfaces of the other half)",
            "identification": "leave one photo out, nearest person by the page's metric, over "
                              "the photos of people with 2 photos or more",
        },
    }

    # quantization and the files
    eigen_int8, eigen_scale = quantize_rows(eigenfaces)
    coords_int8, coord_scale = quantize_columns(person_coords)
    rebuilt = eigen_int8.astype(np.float32) * eigen_scale[:, None]
    rebuilt /= np.linalg.norm(rebuilt, axis=1, keepdims=True)
    test = faces[mystery_photos] - mean
    error = np.abs((test @ rebuilt.T) @ rebuilt - (test @ eigenfaces.T) @ eigenfaces).max()
    stored = coords_int8.astype(np.float32) * coord_scale
    stored_vectors = unit_rows(stored * metric_scale)
    stored_neighbours = nearest_people(stored_vectors, usable_person, NEIGHBOURS)
    agree = (stored_neighbours[usable_person, 0] == neighbours[usable_person, 0]).mean()
    print("int8 rounding: largest pixel change of a rebuilt face %.4f; nearest neighbour"
          " unchanged for %.1f%% of people" % (error, 100 * agree), flush=True)

    header = {
        "format": 1,
        "width": WIDTH,
        "height": HEIGHT,
        "count": K,
        "template": {"left": list(TEMPLATE["left"]), "right": list(TEMPLATE["right"])},
        "gray": list(GRAY),
        "ellipse": {key: round(value, 4) for key, value in ELLIPSE.items()},
        "level": level,
        "contrast": contrast,
        "metric": {"name": metric_name,
                   "description": "1 - cosine of the coordinates divided by their spread "
                                  "between photos of the same person"},
        "people": [[name.replace("_", " "), titles[index], int(images[index]),
                    int(usable_person[index])] for index, name in enumerate(names)],
        "neighbourCount": NEIGHBOURS,
        "mystery": [{"person": int(owner[photo])} for photo in mystery_photos],
        "directions": direction_names,
        "pixelPairs": {
            "count": PAIR_FACES,
            "near": {"a": list(NEAR_PAIR[0]), "b": list(NEAR_PAIR[1]),
                     "correlation": round(correlations[0], 3)},
            "far": {"a": list(FAR_PAIR[0]), "b": list(FAR_PAIR[1]),
                    "correlation": round(correlations[1], 3)},
        },
        "samples": [{"person": int(owner[photo])} for photo in sample_photos],
        "about": about,
    }
    arrays = {
        "mean": mean.astype(np.float32),
        "eigenfaces": eigen_int8,
        "eigenfaceScale": eigen_scale,
        "spread": spread,
        "coords": coords_int8,
        "coordScale": coord_scale,
        "metricScale": metric_scale.astype(np.float32),
        "neighbours": neighbours,
        "mystery": mystery_coords.astype(np.float32),
        "directions": directions,
        "pixelPairs": pairs,
        "samples": samples,
    }
    write_data(args.out, header, arrays)
    write_thumb(args.thumb, mean, eigenfaces, mask)
    for name, photo in [("mystery", p) for p in mystery_photos] + [
            ("sample", p) for p in sample_photos]:
        print("  %-7s %s %s" % (name, paths[photo], titles[owner[photo]] or "(no Wikipedia)"))
    for file in ("faces.json", "faces.bin"):
        print("wrote", os.path.join(args.out, file), os.path.getsize(os.path.join(args.out, file)),
              "bytes")
    print("wrote", args.thumb, os.path.getsize(args.thumb), "bytes")
    print("done in %.0f s" % (time.time() - started))


if __name__ == "__main__":
    sys.exit(main())
