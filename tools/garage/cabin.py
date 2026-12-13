"""Blender coachwork for the web garage. Run tools/ride/model.py -- convertible."""

from itertools import pairwise
from math import cos, pi, sin

from mathutils import Vector
from mathutils.bvhtree import BVHTree

from objects import black, box, brass, charcoal, chrome, disk, mat, mesh, paper, text_at


def convertible(car):
    candy, red, iron = car.cherry, car.wine, car.iron
    line, rim, along, arc = car.line, car.rim, car.along, car.arc
    cream = mat("Pleated ivory", (0.82, 0.654, 0.431), 0.018, 0.48)
    stitch = mat("Cord", (0.524, 0.392, 0.219), 0.05, 0.49)
    velvet = mat("Oxblood velvet", (0.053, 0.004, 0.005), 0, 0.77)
    wood = mat("Walnut", (0.139, 0.035, 0.012), 0.1, 0.224)
    mirror = mat("Rear glass", 0.91, 1, 0.07)
    enamel = mat("Instrument face", (0.014, 0.018, 0.016), 0.22, 0.21)

    # A separate, hinged trunk lid. The carpeted well holds the speaker enclosure.
    box("Boot enamel", -2.026, 0.867, 0, 1.15, 0.069, 1.352, candy, 0.026)
    box("Boot lining", -2.026, 0.834, 0, 1.09, 0.028, 1.235, velvet, 0.012)
    for s in (-1, 1):
        z = s * 0.765
        box("Deck rail", -1.986, 0.735, z, 1.416, 0.325, 0.172, candy, 0.036)
        box("Seal", -2.016, 0.823, s * 0.663, 1.197, 0.029, 0.066, black, 0.012)
        box("Boot bead", -2.025, 0.902, s * 0.66, 1.087, 0.004, 0.004, brass, 0.002)
        box("Boot trim", -2.03, 0.816, s * 0.509, 0.937, 0.018, 0.027, chrome, 0.008)
    box("Trunk liner", -1.966, 0.485, 0, 1.37, 0.292, 1.372, velvet, 0.028)
    box("Valance", -2.631, 0.746, 0, 0.055, 0.265, 1.42, candy, 0.02)
    box("Firewall", -1.344, 0.642, 0, 0.22, 0.515, 1.405, velvet, 0.015)
    box("Convertible boot", -1.362, 0.934, 0, 0.309, 0.119, 1.653, cream, 0.05)
    for x in [-1.43, -1.35, -1.27]:
        box("Fold", x, 0.984, 0, 0.058, 0.031, 1.58, cream, 0.015)
    for z in arc(-0.733, 0.733, 12):
        stud = disk("Top snap", -1.465, 0.988, z, 0.012, 0.014, chrome, 0.003, 16)
        stud.rotation_euler.x = pi / 2
    # Split benches and piping. The backrest tilts along the local Y axis.
    box("Carpet", -0.21, 0.366, 0, 2.072, 0.048, 1.367, velvet, 0.024)
    for rear in [True, False]:
        x = -1.134 if rear else -0.193
        y = 0.854 if rear else 0.815
        for s in [-1, 1]:
            z = s * 0.327
            box("Seat plinth", x + 0.208, 0.485, z, 0.474, 0.224, 0.636, red, 0.049)
            box(
                "Bottom bolster", x + 0.207, 0.575, z, 0.536, 0.138, 0.645, cream, 0.056
            )
            box("Tuck and roll", x, y, z, 0.177, 0.55, 0.649, cream, 0.075, 0.175)
            box(
                "Seat shell",
                x - 0.071,
                y - 0.008,
                z,
                0.049,
                0.438,
                0.582,
                cream,
                0.023,
                0.175,
            )
            for k in range(9):
                m = z + (k - 4) * 0.061
                box(
                    "Top pleat",
                    x + 0.06,
                    y + 0.013,
                    m,
                    0.078,
                    0.46,
                    0.0615,
                    cream,
                    0.027,
                    0.175,
                )
                box(
                    "Seat pleat", x + 0.231, 0.627, m, 0.445, 0.052, 0.062, cream, 0.022
                )
            for k in [-1, 1]:
                w = z + k * 0.283
                line(
                    "Piping",
                    [
                        (x + 0.419, 0.639, w),
                        (x + 0.084, 0.639, w),
                        (x + 0.126, y - 0.17, w),
                        (x + 0.061, y + 0.212, w),
                        (x + 0.028, y + 0.252, w),
                        (x - 0.062, y + 0.26, w),
                    ],
                    0.005,
                    red,
                )
                for j in range(13):
                    h = -0.129 + 0.026 * j
                    line(
                        "Stitch",
                        [
                            (x + 0.079 - h * 0.176, y + h, w + 0.009),
                            (x + 0.076 - h * 0.176, y + h + 0.015, w + 0.009),
                        ],
                        0.0012,
                        stitch,
                        4,
                    )
            line(
                "Bench piping",
                [(x + 0.032, y + 0.253, z - 0.283), (x + 0.032, y + 0.253, z + 0.283)],
                0.005,
                red,
            )
            for dz in [-0.155, 0.155]:
                along(x + 0.087, y + 0.092, z + dz, 0.011, 0.01, stitch)
            box(
                "Belt buckle",
                x + 0.19,
                0.668,
                s * 0.052,
                0.075,
                0.031,
                0.05,
                chrome,
                0.008,
            )
            box(
                "Belt release",
                x + 0.19,
                0.685,
                s * 0.052,
                0.051,
                0.007,
                0.033,
                red,
                0.003,
            )

    for s in [-1, 1]:
        # Shaped inner doors, window winders, door locks and vents.
        box("Door cap", -0.269, 0.856, 0.764 * s, 2.15, 0.132, 0.212, cream, 0.049)
        box("Door card", -0.253, 0.636, 0.675 * s, 2.08, 0.371, 0.057, cream, 0.023)
        for k in range(10):
            box(
                "Card rib",
                -0.291,
                0.672 + 0.013 * k,
                0.644 * s,
                1.816,
                0.007,
                0.01,
                stitch,
                0.003,
            )
        for h in [0.586, 0.788, 0.872]:
            box("Inset strip", -0.25, h, 0.647 * s, 2.097, 0.011, 0.014, chrome, 0.005)
        box("Armrest", -0.213, 0.694, 0.637 * s, 0.418, 0.071, 0.119, red, 0.029)
        for x in [0.19, -0.725]:
            disk("Handle base", x, 0.726, 0.634 * s, 0.035, 0.025, chrome)
            box(
                "Crank",
                x - 0.032,
                0.743,
                0.612 * s,
                0.097,
                0.022,
                0.016,
                chrome,
                0.008,
                -0.41,
            )
            disk("Crank knob", x - 0.071, 0.762, 0.59 * s, 0.023, 0.033, wood)
        # Trim around windshield, mirror stalks and twin wipers.
        box(
            "Visor", 0.446, 1.335, 0.41 * s, 0.054, 0.077, 0.469, cream, 0.026
        ).rotation_euler.y = 0.123 * s
        line(
            "Glass surround",
            [(0.42, 1.353, 0.728 * s), (0.874, 0.928, 0.86 * s)],
            0.019,
            black,
        )
        line(
            "Screen chrome",
            [(0.421, 1.369, 0.734 * s), (0.88, 0.941, 0.866 * s)],
            0.016,
            chrome,
        )
        line(
            "Vent chrome",
            [(0.521, 0.946, 0.857 * s), (0.891, 0.946, 0.851 * s)],
            0.012,
            chrome,
        )
        line(
            "Wiper arm",
            [
                (0.965, 0.912, 0.69 * s),
                (0.947, 0.949, 0.5 * s),
                (0.94, 0.96, 0.269 * s),
            ],
            0.007,
            chrome,
        )
        line(
            "Wiper blade",
            [
                (0.951, 0.963, 0.049 * s),
                (0.93, 0.965, 0.284 * s),
                (0.922, 0.932, 0.542 * s),
            ],
            0.008,
            black,
        )
        for h in [0.717, 0.697]:
            line(
                "Hand striping",
                [
                    (x, h, (1.002 - 0.01 * (x / 2.665) ** 2) * s)
                    for x in arc(-2.523, 2.548, 32)
                ],
                0.0045,
                brass,
            )
        line(
            "Belt trim",
            [
                (x, 0.457, (1.011 - 0.01 * (x / 2.665) ** 2) * s)
                for x in arc(-1.139, 1.129, 32)
            ],
            0.011,
            chrome,
        )
        line(
            "Belt shadow",
            [
                (x, 0.439, (1.009 - 0.01 * (x / 2.665) ** 2) * s)
                for x in arc(-1.139, 1.129, 32)
            ],
            0.004,
            iron,
        )
        box("Molding", -0.21, 0.924, s * 0.831, 2.354, 0.018, 0.019, chrome, 0.008)
        label = text_at("Super Sport", 0.889, 0.532, 1.002 * s, 0.047, chrome)
        label.data.shear = 0.233
        if s < 0:
            label.rotation_euler.y = pi
    line(
        "Top rail",
        [(0.428 + (1 - u * u) * 0.089, 1.364, 0.723 * u) for u in arc(-1, 1, 36)],
        0.024,
        chrome,
        12,
    )
    line("Mirror post", [(0.475, 1.357, 0), (0.392, 1.291, 0)], 0.012, chrome)
    box("Rear view", 0.381, 1.287, 0, 0.045, 0.071, 0.221, chrome, 0.02)
    box("Silvering", 0.359, 1.287, 0, 0.008, 0.057, 0.201, mirror, 0.004)

    # Raked, padded dash with a ribbon speedometer and a tube radio.
    box("Dash", 0.697, 0.771, 0, 0.304, 0.289, 1.49, candy, 0.056)
    box("Dash pad", 0.705, 0.918, 0, 0.414, 0.083, 1.532, red, 0.04)
    box("Gauge strip", 0.531, 0.825, 0, 0.041, 0.148, 1.368, chrome, 0.02)
    box("Dash inlay", 0.509, 0.825, 0, 0.014, 0.122, 1.322, wood, 0.007)
    box("Speedo cowl", 0.569, 0.945, -0.353, 0.188, 0.131, 0.555, red, 0.043)
    box("Speedometer rim", 0.476, 0.943, -0.353, 0.032, 0.106, 0.513, chrome, 0.016)
    box("Speedometer", 0.457, 0.943, -0.353, 0.013, 0.085, 0.488, enamel, 0.005)
    for i in range(61):
        z = -0.574 + i * 0.0073
        box("Mark", 0.449, 0.948, z, 0.003, 0.014 if i % 5 else 0.025, 0.002, paper, 0)
        if i % 5 == 0:
            t = text_at(str(i * 2), 0.446, 0.97, z, 0.019, paper)
            t.rotation_euler.y = -pi / 2
    box("Needle", 0.443, 0.929, -0.565, 0.006, 0.053, 0.004, car.red, 0.002, -0.037)
    box("Radio case", 0.473, 0.819, 0.052, 0.075, 0.124, 0.332, chrome, 0.012)
    box("Tuner glass", 0.43, 0.842, 0.052, 0.012, 0.058, 0.218, enamel, 0.004)
    for i in range(6):
        box(
            "Preset",
            0.413,
            0.791,
            -0.028 + i * 0.033,
            0.042,
            0.026,
            0.028,
            chrome,
            0.005,
        )
    for z in [-0.079, 0.184]:
        along(0.407, 0.824, z, 0.028, 0.051, chrome)
        along(0.38, 0.824, z, 0.023, 0.007, black)
        rim(0.375, 0.824, z, 0.019, 0.002, brass)
    for z in [-0.562, -0.487, -0.205, -0.135, 0.416]:
        along(0.495, 0.822, z, 0.03, 0.025, charcoal)
        rim(0.475, 0.822, z, 0.029, 0.004, chrome)
        along(0.459, 0.822, z, 0.013, 0.034, chrome)
    line(
        "Steering column", [(0.561, 0.723, -0.358), (0.212, 0.943, -0.358)], 0.041, red
    )
    # Thin-rimmed two-spoke wheel and floating horn ring.
    for r, t, m in [
        (0.193, 0.013, wood),
        (0.18, 0.0035, chrome),
        (0.142, 0.005, chrome),
    ]:
        rim(0.218, 0.93, -0.358, r, t, m)
    for s in [-1, 1]:
        line(
            "Spoke",
            [(0.216, 0.919, -0.358), (0.221, 0.92, -0.358 + s * 0.195)],
            0.014,
            chrome,
        )
        line(
            "Horn bar",
            [(0.194, 0.906, -0.358), (0.19, 0.887, -0.358 + s * 0.135)],
            0.006,
            brass,
        )
    for r, x, m in [
        (0.047, 0.21, chrome),
        (0.04, 0.193, red),
        (0.028, 0.177, brass),
        (0.024, 0.169, candy),
    ]:
        along(x, 0.929, -0.358, r, 0.02, m)
    for z in [-0.431, -0.301]:
        box("Pedal", 0.566, 0.496, z, 0.026, 0.093, 0.067, charcoal, 0.01, -0.42)
    for i in range(12):
        box("Vent", 0.739, 0.96, 0.031 + i * 0.009, 0.113, 0.003, 0.004, black, 0.001)
    # Roll a carpet under the upper edges of both front arches.
    for side in [-1, 1]:
        for cx in [-1.51, 1.51]:
            rows = []
            for a in arc(0, pi, 40):
                x = cx + 0.388 * cos(a)
                y = (0.288 + 0.359 * sin(a)) if cx > 0 else (0.232 + 0.289 * sin(a))
                rows.append([(x, y, side * z) for z in [0.622, 0.958]])
            car.sheet("Inner arch", rows, black, side < 0)
    for i, c in enumerate("CHEVROLET"):
        badge = text_at(c, 2.707, 0.855, 0.362 - 0.09 * i, 0.042, chrome)
        badge.rotation_euler.y = pi / 2


def sweep(name, points, radius, material, segments):
    # One continuous section of metal around the arch rather than capped cylinders.
    pts = [Vector(p) for p in points]
    vs, fs = [], []
    axes = [(q - p).normalized() for p, q in pairwise(pts)]
    u = axes[0].orthogonal().normalized()
    for i, p in enumerate(pts):
        axis = (axes[max(0, i - 1)] + axes[min(len(axes) - 1, i)]).normalized()
        v = axis.cross(u).normalized()
        u = v.cross(axis).normalized()
        for j in range(segments):
            a = 2 * pi * j / segments
            vs.append(tuple(p + radius * (cos(a) * u + sin(a) * v)))
            if i:
                k = (i - 1) * segments
                b, c = k + j, k + (j + 1) % segments
                fs.append((b, c, c + segments, b + segments))
    return mesh(name, vs, fs, material, True)


def occlusion(ob):
    # Short, deterministic cosine rays on the exported copy. This keeps the
    # recessed dash hardware and seat piping readable even at phone resolution.
    m = ob.data
    vertices = [v.co.copy() for v in m.vertices]
    opaque = [
        tuple(f.vertices)
        for f in m.polygons
        if m.materials[f.material_index].name != "Tint"
    ]
    bvh = BVHTree.FromPolygons(vertices, opaque)
    colors = m.color_attributes.new(name="Shading", type="BYTE_COLOR", domain="POINT")
    rays = []
    for i in range(16):
        a = 2.399963 * i
        r = ((i + 0.5) / 16) ** 0.5
        rays.append(Vector((r * cos(a), r * sin(a), (1 - r * r) ** 0.5)))
    result = []
    normals = [v.normal.copy() for v in m.vertices]
    for i, n in enumerate(normals):
        p = vertices[i] + n * 0.002
        if n.length < 0.5:
            result.extend((1, 1, 1, 1))
            continue
        q = n.to_track_quat("Z", "Y")
        power = 0
        for ray in rays:
            d = bvh.ray_cast(p, q @ ray, 0.24)[3]
            if d is not None:
                power += 1 - d / 0.24
        k = max(0.15, 1 - power * 0.052)
        result.extend((k, k, k, 1))
    colors.data.foreach_set("color", result)
