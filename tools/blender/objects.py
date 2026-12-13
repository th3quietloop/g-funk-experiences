"""Rebuild the museum's original objects in a fresh Blender background process."""

import bpy
import sys
import os
from pathlib import Path
from math import sin, cos, pi, tau
from mathutils import Vector

if not bpy.app.background or bpy.data.filepath:
    raise RuntimeError("Use a new background session with --factory-startup")
args = sys.argv[sys.argv.index("--") + 1 :]
root = Path(__file__).resolve().parents[2]
out = Path(os.environ.get("OBJECTS_OUT", str(root / "renders")))
out.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "CYCLES"
sc.cycles.samples = int(os.environ.get("SAMPLES", "16"))
sc.cycles.use_denoising = True
sc.cycles.max_bounces = 5
sc.cycles.diffuse_bounces = 2
sc.render.film_transparent = True
sc.render.image_settings.file_format = "PNG"
sc.render.image_settings.color_mode = "RGBA"
sc.render.image_settings.compression = 25
sc.render.resolution_percentage = int(os.environ.get("SCALE", "100"))
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast"
prefs = bpy.context.preferences.addons["cycles"].preferences
if sys.platform == "darwin" and prefs.get_devices_for_type("METAL"):
    prefs.compute_device_type = "METAL"
    for device in prefs.get_devices_for_type("METAL"):
        device.use = device.type == "METAL"
    sc.cycles.device = "GPU"
sc.world = bpy.data.worlds.new("Photography studio")
sc.world.use_nodes = True
nt = sc.world.node_tree
hdr = nt.nodes.new("ShaderNodeTexEnvironment")
hdr.image = bpy.data.images.load(
    str(Path(bpy.utils.resource_path("LOCAL")) / "datafiles/studiolights/world/studio.exr")
)
hdr.image.pack()
nt.links.new(hdr.outputs["Color"], nt.nodes.get("Background").inputs["Color"])
nt.nodes.get("Background").inputs["Strength"].default_value = 0.57


def mat(name, albedo, metal=0, rough=0.35):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    if isinstance(albedo, (int, float)):
        albedo = (albedo,) * 3
    m.diffuse_color = (*albedo, 1)
    shader = m.node_tree.nodes.get("Principled BSDF")
    for k, v in [("Base Color", m.diffuse_color), ("Roughness", rough), ("Metallic", metal)]:
        shader.inputs[k].default_value = v
    return m


chrome = mat("Polished chrome", (0.86, 0.88, 0.9), 1, 0.148)
alloy = mat("Spun alloy", (0.53, 0.56, 0.59), 0.92, 0.25)
brass = mat("Brass", (0.88, 0.49, 0.13), 0.95, 0.2)
charcoal = mat("Bakelite", 0.014, 0, 0.29)
paint = mat("Enamel", (0.035, 0.037, 0.038), 0.34, 0.38)
black = mat("Deep black", 0.002, 0, 0.56)
paper = mat("Cream ink", (0.97, 0.91, 0.78), 0, 0.52)
red = mat("Vermilion", (0.74, 0.028, 0.005), 0.12, 0.26)
rubber = mat("Rubber", 0.011, 0, 0.56)
ox = mat("Oxide tape", (0.042, 0.019, 0.012), 0.2, 0.35)


def link(name, data):
    ob = bpy.data.objects.new(name, data)
    sc.collection.objects.link(ob)
    return ob


def finish(ob, material=None, bevel=0, smooth=False):
    if material:
        ob.data.materials.append(material)
    if smooth:
        for face in ob.data.polygons:
            face.use_smooth = True
    if bevel:
        md = ob.modifiers.new("Rolled edges", "BEVEL")
        md.width = bevel
        md.segments = 4
        md.harden_normals = True
        ob.modifiers.new("Face normals", "WEIGHTED_NORMAL")
    return ob


def mesh(name, vs, fs, material, smooth=False, bevel=0):
    me = bpy.data.meshes.new(name)
    me.from_pydata(vs, [], fs)
    me.update()
    return finish(link(name, me), material, bevel, smooth)


def box(name, x, y, z, w, h, d, m, bev=0.015, rot=0):
    vs = [(a * w / 2, b * h / 2, c * d / 2) for c in (-1, 1) for a, b in [(-1, -1), (1, -1), (1, 1), (-1, 1)]]
    ob = mesh(
        name,
        vs,
        [(0, 3, 2, 1), (4, 5, 6, 7)] + [(j, (j + 1) % 4, (j + 1) % 4 + 4, j + 4) for j in range(4)],
        m,
        False,
        bev,
    )
    ob.location = (x, y, z)
    ob.rotation_euler.z = rot
    return ob


def lathe(name, profile, m, x=0, y=0, n=128, smooth=True):
    vs = [(x + r * cos(i * tau / n), y + r * sin(i * tau / n), z) for r, z in profile for i in range(n)]
    fs = [
        (j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i)
        for j in range(len(profile) - 1)
        for i in range(n)
    ]
    return mesh(name, vs, fs, m, smooth)


def ring(name, x, y, z, r, t, m, n=112, s=8):
    return lathe(
        name, [(r + t * cos(i * tau / s), z + t * sin(i * tau / s)) for i in range(s + 1)], m, x, y, n
    )


def disk(name, x, y, z, r, h, m, bev=0.008, n=96):
    b = min(h * 0.45, bev, r * 0.35)
    lo, hi = z - h / 2, z + h / 2
    p = [
        (0.0001, lo),
        (r - b, lo),
        (r, lo + b),
        (r, hi - b),
        (r - 0.3 * b, hi - 0.30 * b),
        (r - b, hi),
        (r - 1.3 * b, hi),
        (0.0001, hi),
    ]
    return lathe(name, p, m, x, y, n)


def tubes(name, lines, m, n=8):
    vs = []
    fs = []
    for p, q, r in lines:
        p, q = Vector(p), Vector(q)
        a = (q - p).normalized()
        b = a.orthogonal().normalized()
        c = a.cross(b)
        off = len(vs)
        vs.extend(
            tuple(pt + r * (b * cos(i * tau / n) + c * sin(i * tau / n))) for pt in (p, q) for i in range(n)
        )
        fs.extend((off + i, off + (i + 1) % n, off + (i + 1) % n + n, off + i + n) for i in range(n))
        fs.extend([tuple(off + i for i in range(n - 1, -1, -1)), tuple(off + n + i for i in range(n))])
    return mesh(name, vs, fs, m, True)


def text_at(txt, x, y, z, size, m, center="CENTER", angle=0):
    font = bpy.data.curves.new(txt, "FONT")
    font.body = txt
    font.size = size
    font.align_x = center
    font.align_y = "CENTER"
    font.extrude = 0.001
    ob = link("Lettering " + txt, font)
    ob.location = (x, y, z)
    ob.rotation_euler.z = angle
    ob.data.materials.append(m)
    return ob


def bolt(x, y, z, r=0.068):
    disk("Socket", x, y, z, r * 1.19, 0.018, black, 0.004, 32)
    disk("Screw", x, y, z + 0.01, r, 0.022, alloy, 0.009, 32)
    for a in (0.4, 0.4 + pi / 2):
        box("Screw cross", x, y, z + 0.022, r * 1.45, r * 0.28, 0.003, black, 0.001, a)


def camera(scale, w, h, position=(0, 0, 20)):
    cd = bpy.data.cameras.new("Product camera")
    cd.type = "ORTHO"
    cd.ortho_scale = scale
    sc.camera = cam = link("Product camera", cd)
    cam.location = position
    cam.rotation_euler = (-cam.location).to_track_quat("-Z", "Y").to_euler()
    if position[:2] == (0, 0):
        cam.rotation_euler = (0, 0, 0)
    sc.render.resolution_x = w
    sc.render.resolution_y = h


def light(name, pos, energy, width, height, color=(1, 0.97, 0.93)):
    ld = bpy.data.lights.new(name, "AREA")
    ld.energy = energy
    ld.shape = "RECTANGLE"
    ld.size = width
    ld.size_y = height
    ld.color = color
    ob = link(name, ld)
    ob.location = pos
    ob.rotation_euler = (-ob.location).to_track_quat("-Z", "Y").to_euler()


def studio(k=1):
    for name, pos, energy, w, h, c in [
        ("Left silk", (-5, 6, 7), 840, 5.8, 4, (1, 0.966, 0.896)),
        ("Strip", (6, -2, 5), 465, 1.4, 7, (0.83, 0.91, 1)),
        ("Edge", (-6, -3, 1.7), 300, 4, 0.9, (1, 1, 1)),
        ("Rim", (1, 6, -3), 520, 6, 3, (1, 0.98, 0.95)),
    ]:
        light(name, [v * k for v in pos], energy * k * k, w * k, h * k, c)


def save(name):
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(out / (name + ".blend")), compress=True)


def render(name):
    sc.render.filepath = str(out / (name + ".png"))
    bpy.ops.render.render(write_still=True)


def radial(r, a, z):
    return (r * cos(a), r * sin(a), z)


def wheel():
    # Model in a local frame with the axle along Z. Use separate names for inspection.
    camera(5.22, 1200, 1200, (10, 3.2, 18))
    studio(0.65)
    tire = [
        (1.63, -0.65),
        (1.79, -0.721),
        (2.04, -0.706),
        (2.21, -0.64),
        (2.30, -0.566),
        (2.37, -0.47),
        (2.397, -0.38),
    ]
    for edge in [-0.315, -0.109, 0.109, 0.315]:
        tire.extend([(2.40, edge - 0.027), (2.359, edge - 0.019), (2.359, edge + 0.019), (2.4, edge + 0.027)])
    tire += [
        (2.397, 0.38),
        (2.37, 0.47),
        (2.31, 0.55),
        (2.24, 0.62),
        (2.12, 0.685),
        (2.01, 0.714),
        (1.92, 0.731),
        (1.86, 0.73),
        (1.76, 0.712),
        (1.7, 0.679),
        (1.63, 0.65),
        (1.60, 0.58),
        (1.60, -0.56),
        (1.63, -0.65),
    ]
    lathe("Tire", tire, rubber, n=128)
    for j, r in enumerate([1.703, 1.747, 1.785, 2.114, 2.15, 2.237]):
        ring("Tire.trace", 0, 0, [0.68, 0.705, 0.715, 0.683, 0.666, 0.621][j], r, 0.016, rubber)
    lathe("Whitewall", [(2.069, 0.705), (2.015, 0.719), (1.927, 0.736), (1.84, 0.731)], paper)
    lathe("Whitewall.pin", [(2.101, 0.692), (2.086, 0.699)], paper)
    vs = []
    fs = []
    for i in range(84):
        for s in [-1, 1]:
            for row, (za, zb, shift) in enumerate([(0.015, 0.31, 0), (0.339, 0.53, 0.037)]):
                idx = len(vs)
                for z in [za, zb]:
                    angle = i * tau / 84 + shift + (z - za) * 0.115
                    rad = 2.399 if z < 0.395 else 2.313
                    for a, r in [(-0.005, rad), (0.005, rad), (0.005, rad + 0.025), (-0.005, rad + 0.025)]:
                        vs.append(radial(r, angle + a, z * s))
                for j in range(4):
                    fs.append(tuple(idx + x for x in [j, j + 4, (j + 1) % 4 + 4, (j + 1) % 4]))
    mesh("Tire.tread", vs, fs, rubber)
    rimprofile = [
        (1.52, -0.597),
        (1.64, -0.63),
        (1.70, -0.63),
        (1.70, -0.58),
        (1.62, -0.54),
        (1.62, 0.53),
        (1.70, 0.57),
        (1.70, 0.666),
        (1.665, 0.69),
        (1.598, 0.69),
        (1.55, 0.636),
        (1.541, 0.54),
        (1.516, 0.42),
        (1.465, 0.23),
        (1.42, 0.19),
        (1.41, 0.12),
        (1.435, 0.08),
        (1.44, -0.13),
        (1.46, -0.16),
        (1.46, -0.25),
        (1.5, -0.3),
        (1.53, -0.52),
        (1.52, -0.597),
    ]
    lathe("Rim", rimprofile, chrome)
    for r, z, t in [
        (1.656, 0.681, 0.023),
        (1.553, 0.635, 0.019),
        (1.482, 0.267, 0.019),
        (1.419, 0.185, 0.027),
        (1.48, -0.245, 0.023),
    ]:
        ring("Rim.lip", 0, 0, z, r, t, chrome)
    # Two opposing groups of 25 pairs lace both planes of the hub to the rim.
    spokes = []
    ferrules = []
    for i in range(25):
        for row in range(4):
            a = (i + row / 4) * tau / 25
            b = a + (-1 if row % 2 else 1) * (0.72 if row < 2 else 1.03)
            p = Vector(radial(0.465 if row < 2 else 0.54, b, 0.488 if row < 2 else -0.295))
            q = Vector(radial(1.447 if row < 2 else 1.47, a, 0.035 if row < 2 else -0.165))
            spokes.append((p, q, 0.0145))
            ferrules.append((q.lerp(p, 0.13), q, 0.032))
            ferrules.append((p, p.lerp(q, 0.052), 0.024))
    tubes("Lacing", spokes, chrome, 9)
    tubes("Lacing.ferrules", ferrules, alloy, 7)
    lathe(
        "Hub",
        [
            (0.29, -0.58),
            (0.548, -0.51),
            (0.58, -0.4),
            (0.58, -0.275),
            (0.479, -0.22),
            (0.389, 0.07),
            (0.389, 0.401),
            (0.468, 0.43),
            (0.499, 0.514),
            (0.476, 0.56),
            (0.39, 0.59),
            (0.36, 0.691),
            (0.004, 0.69),
        ],
        chrome,
    )
    for r, z in [(0.552, -0.307), (0.457, 0.55), (0.41, 0.623)]:
        ring("Hub.bead", 0, 0, z, r, 0.035, alloy)
    for i in range(3):
        a = tau / 3 * i + 0.32
        pts = [
            (0.23, -0.127, 0.646),
            (0.71, -0.112, 0.658),
            (0.884, 0.041, 0.733),
            (0.91, 0.163, 0.761),
            (0.8, 0.182, 0.754),
            (0.637, 0.133, 0.704),
            (0.28, 0.129, 0.703),
        ]
        vs = [
            (x * cos(a) - y * sin(a), x * sin(a) + y * cos(a), z + dz) for dz in [0, 0.118] for x, y, z in pts
        ]
        fs = [tuple(range(6, -1, -1)), tuple(range(7, 14))] + [
            (j, (j + 1) % 7, (j + 1) % 7 + 7, j + 7) for j in range(7)
        ]
        mesh("Cap.wing", vs, fs, chrome, False, 0.04)
    disk("Cap.lock", 0, 0, 0.763, 0.384, 0.215, chrome, 0.074)
    disk("Cap.inset", 0, 0, 0.86, 0.302, 0.073, black, 0.027)
    ring("Cap.bead", 0, 0, 0.888, 0.284, 0.019, chrome)
    # Three engraved chevrons in the enamel medallion.
    for i in range(3):
        a = i * tau / 3 + pi / 2
        mesh(
            "Cap.crest",
            [radial(r, a + t, 0.902) for r, t in [(0, 0), (0.2, -0.46), (0.12, 0), (0.2, 0.46)]],
            [(0, 1, 2, 3)],
            paper,
        )
    save("wire-wheel")
    bpy.ops.export_scene.gltf(
        filepath=str(out / "wire-wheel.glb"),
        export_format="GLB",
        export_apply=True,
        export_cameras=False,
        export_lights=False,
        export_yup=False,
        export_texcoords=False,
        export_tangents=False,
    )
    render("wheel")
    # Alternative view with a clear gap between the four subassemblies.
    for ob in list(sc.objects):
        if ob.type != "MESH":
            continue
        ob.location.z += dict(Tire=-1.35, Whitewall=-1.35, Rim=0, Lacing=0.96, Hub=0.96, Cap=2.22)[
            ob.name.split(".")[0]
        ]
    cam = sc.camera
    cam.location = (17, 2, 9)
    cam.rotation_euler = (-cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.ortho_scale = 7.25
    render("wheel-parts")


if args[0] == "wheel":
    wheel()


def pressing(x, y):
    lp = mat("Lacquer", (0.004, 0.004, 0.005), 0.17, 0.19)
    disk("Pressing", x, y, 0.34, 3.664, 0.046, lp, 0.01, 256)
    # A cut groove is a spiral in a record. Here each visible band approximates
    # that fine cut with rings of facets, including blank runout areas.
    grooved = mat("Modulated grooves", (0.009, 0.009, 0.011), 0.28, 0.21)
    profile = []
    for i in range(182):
        r = 3.598 - i * 0.0118
        if i in (0, 30, 31, 65, 66, 106, 107, 141, 142, 143, 181):
            continue
        profile.extend([(r, 0.364), (r - 0.0059, 0.3673), (r - 0.0117, 0.364)])
    lathe("Bands", profile, grooved, x, y, 320, False)
    for r in [1.298, 1.343, 1.379, 3.62, 3.64]:
        ring("Leader", x, y, 0.365, r, 0.0045, lp, 220, 6)
    disk("Paper label", x, y, 0.369, 1.193, 0.018, red)


# The same lacquer and groove profile live inside each jacket on the shelf.
if args[0] == "pressing":
    camera(7.365, 1024, 1024)
    studio()
    pressing(0, 0)
    ring("Inner rim", 0, 0, 0.38, 1.136, 0.008, black)
    ring("Type line", 0, 0, 0.38, 0.815, 0.012, black)
    disk("Hole", 0, 0, 0.383, 0.086, 0.012, black)
    text_at("g funk", 0, 0.347, 0.385, 0.414, black)
    text_at("M U S E U M", 0, -0.372, 0.385, 0.14, black)
    text_at("33", -0.972, 0, 0.385, 0.145, black)
    text_at("A", 0.968, 0, 0.385, 0.164, black)
    save("pressing")
    render("pressing")


def deck():
    camera(12, 1800, 1380)
    studio()
    # The camera looks directly down, so the physical spindle, pivot and switches
    # stay registered to their HTML hit areas at any display size.
    x, y = -1.33, 0.10
    X, Y = 3.65, 1.98
    silver = mat("Satin aluminum", (0.55, 0.54, 0.5), 0.59, 0.345)
    for name, z, w, h, d, m, b in [
        ("Isolating rubber", -0.36, 11.59, 8.68, 0.42, rubber, 0.18),
        ("Lower plinth", -0.17, 11.76, 8.86, 0.34, paint, 0.13),
        ("Chassis", 0.014, 11.73, 8.82, 0.26, silver, 0.11),
    ]:
        box(name, 0, 0, z, w, h, d, m, b)
    for tx in [-5.62, 5.62]:
        for ty in [-4.16, 4.16]:
            bolt(tx, ty, 0.15, 0.043)
    # Platter and three rows of machined dots.
    disk("Well", x, y, 0.146, 4.069, 0.03, black, n=200)
    disk("Drum", x, y, 0.21, 4.023, 0.126, paint, n=200)
    for r in [4.019, 3.793, 3.756]:
        ring("Machined trim", x, y, 0.271, r, 0.018, chrome, 196)
    dots = []
    for j, (r, count, size) in enumerate([(3.973, 264, 0.023), (3.90, 184, 0.042), (3.825, 250, 0.021)]):
        for i in range(count):
            a = tau * i / count
            xx, yy = x + r * cos(a), y + r * sin(a)
            dots.append(((xx, yy, 0.27), (xx, yy, 0.297), size))
    tubes("Strobe marks", dots, alloy, 10)
    disk("Slip mat", x, y, 0.284, 3.753, 0.071, rubber, n=256)
    pressing(x, y)
    disk("Spindle", x, y, 0.42, 0.089, 0.166, chrome, 0.025)
    # Hand controls on the lower left.
    for i, (ky, r) in enumerate([(-3.605, 0.407), (-2.625, 0.246)]):
        kx = -5.137
        disk("Switch socket", kx, ky, 0.155, r * 1.134, 0.057, black)
        disk("Switch ferrule", kx, ky, 0.201, r * 1.048, 0.103, chrome, 0.028)
        disk("Switch top", kx, ky, 0.26, r * 0.937, 0.095, red if i == 0 else paint, 0.03)
        if i:
            box("Power mark", kx, ky + 0.135, 0.315, 0.02, 0.105, 0.015, paper, 0.003)
            text_at("POWER", kx, ky + 0.43, 0.154, 0.119, black)
        else:
            ring("Button trim", kx, ky, 0.309, r * 0.756, 0.006, red)
            text_at("START / STOP", kx, ky - 0.562, 0.153, 0.13, black)
            mesh(
                "Run",
                [(kx - 0.086, ky - 0.135, 0.31), (kx + 0.14, ky, 0.31), (kx - 0.086, ky + 0.135, 0.31)],
                [(0, 1, 2)],
                paper,
            )
    # Adapter, oil well, nameplate.
    disk("Adapter pocket", -5.072, 3.652, 0.155, 0.458, 0.035, black)
    disk("45 adapter", -5.072, 3.652, 0.201, 0.417, 0.119, alloy, 0.029)
    ring("Adapter bevel", -5.072, 3.652, 0.254, 0.341, 0.019, chrome)
    disk("Adapter center", -5.072, 3.652, 0.26, 0.092, 0.01, black)
    box("Nameplate", 3.754, -3.974, 0.153, 2.962, 0.488, 0.021, paint, 0.01)
    text_at("g funk", 2.405, -3.96, 0.168, 0.327, paper, "LEFT")
    text_at("gf-33   /   STEREO", 5.05, -3.962, 0.168, 0.172, paper, "RIGHT")
    text_at("DIRECT DRIVE", 3.70, 3.941, 0.155, 0.203, black)
    # Speed controls and pitch fader channel.
    for i, txt in enumerate(["33", "45"]):
        bx = -3.97 + i * 0.65
        box("Speed surround", bx, -3.79, 0.164, 0.621, 0.387, 0.056, black, 0.023)
        box("Speed", bx, -3.79, 0.211, 0.561, 0.333, 0.095, alloy, 0.035)
        text_at(txt, bx, -3.787, 0.261, 0.19, black)
    box("Fader bed", 5.061, -1.586, 0.151, 0.81, 3.881, 0.029, paint)
    box("Fader slot", 5.143, -1.586, 0.17, 0.098, 3.626, 0.019, black)
    text_at("PITCH", 5.06, 0.58, 0.155, 0.147, black)
    for j in range(33):
        h = 0.183 if j % 4 == 0 else 0.073
        box("Fader tick", 5.018 - h / 2, -3.22 + j * 0.102, 0.179, h, 0.016, 0.006, paper, 0.001)
        if j % 8 == 0:
            text_at(str((16 - j) // 2), 4.772, -3.22 + j * 0.102, 0.18, 0.128, paper)
    # Tonearm mount and counterweight.
    for r, z, d, m in [
        (1.216, 0.17, 0.04, black),
        (1.153, 0.232, 0.134, paint),
        (1.042, 0.31, 0.051, alloy),
        (0.981, 0.375, 0.121, charcoal),
        (0.674, 0.47, 0.207, chrome),
        (0.501, 0.5, 0.25, black),
    ]:
        disk("Gimbal base", X, Y, z, r, d, m, 0.028)
    for i in range(50):
        a = i * tau / 50
        box("Index", X + 0.943 * cos(a), Y + 0.943 * sin(a), 0.444, 0.068, 0.011, 0.01, paper, 0.003, a)
    disk("Bias knob", X + 0.93, Y - 0.744, 0.365, 0.248, 0.223, paint)
    ring("Bias edge", X + 0.93, Y - 0.744, 0.476, 0.173, 0.015, alloy)
    for a in [0, 2, 4]:
        bolt(X + 1.092 * cos(a), Y + 1.092 * sin(a), 0.313, 0.048)
    box("Arm rest", X, -0.66, 0.309, 0.495, 0.374, 0.33, paint, 0.046)
    box("Rest groove", X, -0.66, 0.481, 0.233, 0.332, 0.058, black, 0.026)
    for i in range(4):
        bolt([2.22, 2.22, 5.252, 5.252][i], [-3.44, 3.63, -3.6, 3.63][i], 0.152, 0.042)
    body = set(sc.objects)

    def knob(ky, length, r, m):
        tubes("Balance weight", [((X, Y + ky, 0.888), (X, Y + ky + length, 0.888), r)], m, 48)

    knob(0.275, 1.257, 0.142, alloy)
    knob(0.77, 0.705, 0.353, paint)
    for i in range(10):
        knob(0.882 + i * 0.051, 0.018, 0.362, alloy if i == 0 else charcoal)
    knob(0.57, 0.174, 0.325, chrome)
    knob(1.406, 0.078, 0.357, chrome)
    tubes("Bearing pin", [((X - 0.47, Y, 0.807), (X + 0.47, Y, 0.807), 0.19)], chrome, 32)
    for r, z, h, m in [
        (0.414, 0.853, 0.30, paint),
        (0.342, 1.017, 0.16, alloy),
        (0.254, 1.102, 0.09, chrome),
        (0.155, 1.142, 0.038, charcoal),
    ]:
        disk("Gimbal", X, Y, z, r, h, m, 0.027)
    bolt(X, Y, 1.162, 0.093)
    curve = bpy.data.curves.new("Tonearm tube", "CURVE")
    curve.dimensions = "3D"
    curve.resolution_u = 22
    curve.bevel_depth = 0.084
    curve.bevel_resolution = 6
    sp = curve.splines.new("BEZIER")
    coords = [
        (0, -0.25, 0.862),
        (0, -2.56, 0.812),
        (0.182, -3.62, 0.763),
        (0.165, -4.18, 0.705),
        (0.053, -4.567, 0.655),
    ]
    sp.bezier_points.add(len(coords) - 1)
    for pt, (dx, dy, dz) in zip(sp.bezier_points, coords):
        pt.co = (X + dx, Y + dy, dz)
        pt.handle_left_type = pt.handle_right_type = "AUTO"
    curve.materials.append(chrome)
    link("S arm", curve)
    for a, b, r, m in [
        (-0.67, -0.34, 0.157, charcoal),
        (-0.7, -0.65, 0.158, chrome),
        (-4.68, -4.38, 0.134, alloy),
        (-4.75, -4.648, 0.142, paint),
    ]:
        tubes(
            "Arm collars",
            [
                (
                    (X + 0.082 if b < -4 else X, Y + a, 0.665 if b < -4 else 0.855),
                    (X + 0.082 if b < -4 else X, Y + b, 0.665 if b < -4 else 0.855),
                    r,
                )
            ],
            m,
            32,
        )
    box("Headshell", X - 0.023, Y - 5.016, 0.636, 0.336, 0.765, 0.174, paint, 0.035, -0.268)
    box("Finger lift", X + 0.258, Y - 4.935, 0.701, 0.398, 0.077, 0.062, chrome, 0.016)
    for k in range(3):
        box(
            "Headshell vent", X - 0.076 + k * 0.068, Y - 4.98, 0.724, 0.039, 0.334, 0.01, black, 0.004, -0.268
        )
    for dx in [-0.082, 0.082]:
        bolt(X + dx - 0.075, Y - 5.207, 0.73, 0.033)
    box("Stylus", X - 0.127, Y - 5.381, 0.576, 0.303, 0.274, 0.215, red, 0.03, -0.268)
    arm = set(sc.objects) - body
    for ob in arm:
        ob.hide_render = True
    render("deck")
    for ob in arm:
        ob.hide_render = False
    for ob in body:
        if ob.type in ("MESH", "FONT"):
            ob.hide_render = True
    render("arm")
    for ob in body:
        ob.hide_render = False
    save("turntable")


if args[0] == "deck":
    deck()


def cassette():
    camera(10, 1500, 960)
    studio(0.8)
    box("Tape shell", 0, 0, 0, 9.82, 6.14, 0.88, charcoal, 0.208)
    box("Panel", 0, 0.12, 0.427, 9.735, 5.787, 0.107, paint, 0.042)
    for x in [-4.668, 4.668]:
        for i in range(62):
            box("Edge grip", x, 0.315 + (i - 30.5) * 0.075, 0.485, 0.294, 0.036, 0.049, charcoal, 0.013)
    box("Label border", 0, 0.535, 0.479, 9.046, 4.284, 0.102, black, 0.047)
    box("Printed stock", 0, 0.535, 0.530, 8.935, 4.184, 0.039, paper, 0.018)
    for x in [-4.488, 4.488]:
        for y in [-2.715, 2.732]:
            bolt(x, y, 0.521, 0.16)
    # Four center windows with a recessed oxide tape and index marks.
    box("Window", 0, 0.025, 0.568, 5.82, 1.703, 0.053, paint, 0.023)
    for x in [-2.045, 2.045]:
        disk("Spool recess", x, 0.025, 0.608, 0.816, 0.05, black)
        ring("Chamfer", x, 0.025, 0.641, 0.744, 0.036, charcoal)
    box("Tape gauge", 0, 0.025, 0.608, 2.245, 1.075, 0.044, black, 0.016)
    for side in [-1, 1]:
        vs = []
        fs = []
        for i in range(28):
            y = (i / 27 - 0.5) * 0.942
            x = 1.073 - (0.43 if side == -1 else 0.69) + y * y * 0.382
            vs.extend([(side * x, y + 0.025, 0.641), (side * 1.073, y + 0.025, 0.641)])
            if i:
                fs.append((2 * i - 2, 2 * i - 1, 2 * i + 1, 2 * i))
        mesh("Tape windings", vs, fs, ox)
    for i in range(21):
        box("Minutes", i * 0.1 - 1, 0.689, 0.622, 0.015, 0.151 if i % 5 == 0 else 0.066, 0.011, paper, 0.005)
    for x, txt in [(-0.96, "0"), (0, "50"), (0.89, "100")]:
        text_at(txt, x, -0.663, 0.617, 0.151, paper)
    for side in [-1, 1]:
        x = side * 3.7
        text_at("60" if side > 0 else "g funk", x, 0.175, 0.561, 0.548 if side > 0 else 0.422, black)
        text_at("STEREO" if side > 0 else "MUSEUM", x, -0.273, 0.561, 0.169, black)
    pts = [(-3.38, -3.04), (3.38, -3.04), (3.023, -1.70), (-3.023, -1.70)]
    vs = [(x, y, z) for z in [0.39, 0.61] for x, y in pts]
    mesh(
        "Guide rail",
        vs,
        [(0, 3, 2, 1), (4, 5, 6, 7)] + [(j, (j + 1) % 4, (j + 1) % 4 + 4, j + 4) for j in range(4)],
        charcoal,
        False,
        0.067,
    )
    for i in range(18):
        box("Shell ribs", 0, -2.933 + i * 0.063, 0.611, 6.5 - 0.03 * i, 0.024, 0.019, paint, 0.007)
    for x in [-2.46, -1.1, 1.1, 2.46]:
        disk("Pin chamfer", x, -2.538, 0.634, 0.231, 0.045, paint)
        disk("Pin opening", x, -2.538, 0.658, 0.166, 0.02, black)
    bolt(0, -2.031, 0.655, 0.141)
    for x in [-3.85, 3.85]:
        for k in range(12):
            box("Molded grips", x, -2.407 + k * 0.054, 0.498, 0.728, 0.028, 0.062, charcoal, 0.01)
    base = set(sc.objects)
    render("cassette")
    reel = mat("Acetal", 0.775, 0, 0.29)

    def spindle(x, y):
        disk("Wheel shadow", x, y, 0.654, 0.68, 0.045, black)
        ring("Spindle lip", x, y, 0.701, 0.548, 0.079, reel)
        ring("Spindle trim", x, y, 0.692, 0.631, 0.025, alloy)
        for i in range(6):
            a = tau * i / 6
            box("Hub tooth", x + 0.46 * cos(a), y + 0.46 * sin(a), 0.705, 0.239, 0.146, 0.112, reel, 0.023, a)
            disk(
                "Tooth recess",
                x + 0.55 * cos(a + 0.52),
                y + 0.55 * sin(a + 0.52),
                0.782,
                0.031,
                0.01,
                charcoal,
                n=16,
            )

    spindle(-2.045, 0.025)
    spindle(2.045, 0.025)
    save("mixtape")
    for ob in base:
        if ob.type in ("MESH", "FONT"):
            ob.hide_render = True
    sc.camera.location.x = -2.045
    sc.camera.location.y = 0.025
    sc.camera.data.ortho_scale = 1.418
    sc.render.resolution_x = 384
    sc.render.resolution_y = 384
    render("hub")


if args[0] == "cassette":
    cassette()
