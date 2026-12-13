"""Create Low & Slow assets in a new background Blender process.
Run from the museum root with blender -b --factory-startup -P tools/ride/model.py -- coupe
Use 'convertible' for the garage, 'sampler' for the drum machine. Local coordinates are X across, Y up, Z toward lens.
"""

import gzip
import os
import sys
from itertools import pairwise
from math import cos, pi, sin, sqrt
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools" / "blender"))
open_top = sys.argv[-1] == "convertible"
folder = "garage" if open_top else "ride"
os.environ["OBJECTS_OUT"] = str(ROOT / "renders" / folder)
import objects as obj
from objects import (
    alloy,
    black,
    box,
    brass,
    camera,
    charcoal,
    chrome,
    disk,
    mat,
    mesh,
    out,
    paper,
    red,
    ring,
    sc,
    studio,
    text_at,
    tubes,
)

mode = obj.args[0]
web = ROOT / "public" / folder
web.mkdir(exist_ok=True)
cherry = mat("Candy apple", (0.54, 0.005, 0.009), 0.68, 0.205)
wine = mat("Kandy shadow", (0.20, 0.003, 0.004), 0.63, 0.21)
glass = mat("Tint", (0.024, 0.044, 0.06), 0.68, 0.135)
warm = mat("Amber", (0.99, 0.25, 0.008), 0.25, 0.28)
milk = mat("Sealed beam", (1, 0.88, 0.67), 0.52, 0.21)
iron = mat("Black chrome", 0.067, 0.87, 0.26)
lacquer = mat("Stop lamp", (0.92, 0.003, 0.001), 0.35, 0.22)
leather = mat("Leather", (0.31, 0.023, 0.016), 0, 0.51)
for m, e, l in [
    (cherry, None, 0),
    (lacquer, (1, 0.014, 0.002, 1), 1.1),
    (milk, (1, 0.82, 0.64, 1), 1.1),
]:
    bs = m.node_tree.nodes.get("Principled BSDF")
    bs.inputs["Coat Weight"].default_value = 0.7
    bs.inputs["Coat Roughness"].default_value = 0.105
    if e:
        bs.inputs["Emission Color"].default_value = e
        bs.inputs["Emission Strength"].default_value = l


def line(name, pts, r, m, n=7):
    if open_top:
        from cabin import sweep

        return sweep(name, pts, r, m, max(n, 10))
    return tubes(name, [(p, q, r) for p, q in pairwise(pts)], m, n)


def along(x, y, z, r, d, m, name="Trim", s=1):
    a = disk(name, 0, 0, 0, r, d, m, min(d * 0.25, 0.006), 48)
    a.location = (x, y, z)
    a.rotation_euler.y = pi / 2 * s
    return a


def rim(x, y, z, r, t, m):
    a = ring("Bezel", 0, 0, 0, r, t, m, 56, 7)
    a.location = (x, y, z)
    a.rotation_euler.y = pi / 2
    return a


def sheet(name, rows, m, reverse=False):
    n = len(rows[0])
    faces = []
    for j in range(len(rows) - 1):
        for i in range(n - 1):
            a = j * n + i
            face = (a, a + n, a + n + 1, a + 1)
            faces.append(face[::-1] if reverse else face)
    return mesh(name, [v for row in rows for v in row], faces, m, True)


def lerp(a, b, t):
    return a + (b - a) * t


def arc(a, b, count):
    return [lerp(a, b, i / count) for i in range(count + 1)]


def coupe():
    # Independent fender surfaces wrap over the two wheel cutouts.
    if open_top:
        sys.path.insert(0, str(ROOT / "tools" / "garage"))
        from cabin import convertible

        convertible(sys.modules[__name__])
        box("Pan", 0, 0.29, 0, 5.27, 0.14, 1.334, wine, 0.054)
        box("Belly", 0, 0.238, 0, 5.22, 0.125, 1.349, iron, 0.043)
        for left, right in [(0.76, 2.671)]:
            x, length = (left + right) / 2, right - left
            box("Shoulder", x, 0.737, 0, length, 0.29, 1.89, cherry, 0.07)
            box("Hood", x, 0.851, 0, length - 0.09, 0.096, 1.724, cherry, 0.04)
            box("Firewall", x, 0.504, 0, length, 0.34, 1.335, wine, 0.05)
        box("Hood spine", 1.765, 0.9, 0, 1.624, 0.014, 0.023, chrome, 0.007)
        box("Nose return", 2.596, 0.83, 0, 0.213, 0.118, 1.937, cherry, 0.04)
        box("Front lip", 2.689, 0.83, 0, 0.049, 0.024, 1.935, chrome, 0.011)
        box("Tail return", -2.65, 0.807, 0, 0.107, 0.14, 1.954, cherry, 0.048)
        box("Deck spine", -2.685, 0.855, 0, 0.046, 0.017, 1.891, chrome, 0.007)
        for sign in (-1, 1):
            box(
                "Shoulder cap",
                2.582,
                0.767,
                sign * 0.921,
                0.222,
                0.235,
                0.12,
                cherry,
                0.049,
            )
            box(
                "Rear cap",
                -2.589,
                0.773,
                sign * 0.921,
                0.211,
                0.215,
                0.123,
                cherry,
                0.047,
            )
    else:
        box("Lower floor", 0, 0.508, 0, 5.27, 0.56, 1.33, wine, 0.055)
        box("Belly", 0, 0.238, 0, 5.22, 0.125, 1.349, iron, 0.043)
        box("Hood", -0.01, 0.751, 0, 5.29, 0.258, 1.89, cherry, 0.06)
        box("Deck", -0.03, 0.859, 0, 5.19, 0.08, 1.7, cherry, 0.035)
    for z in [-0.59, 0.59]:
        for x, w in [(1.79, 1.56), (-2.054, 1.06)]:
            if open_top and x < 0:
                continue
            line(
                "Hood seam",
                [(x - w * 0.5, 0.9, z), (x + w * 0.5, 0.9, z)],
                0.0035,
                wine,
            )
    for sign in [-1, 1]:
        s = sign
        # Channels in the floor pan, twin chrome pipes, fuel tank, axle and shock mounts.
        box("Rocker frame", 0, 0.17, s * 0.54, 5.22, 0.116, 0.105, iron, 0.023)
        for i in range(4):
            box("Rib", 0, 0.164, s * (0.22 + i * 0.05), 4.65, 0.04, 0.035, iron, 0.01)
        for x in [-1.51, 1.51]:
            # Garage suspension links are articulated between the hub and body at runtime.
            if not open_top:
                disk("Axle", x, 0.185, 0, 0.07, 1.62, iron, n=24)
                box("Wishbone", x, 0.19, s * 0.51, 0.39, 0.072, 0.62, iron, 0.03, 0.09)
                line(
                    "Shock",
                    [(x - 0.15, 0.13, s * 0.55), (x + 0.12, 0.35, s * 0.73)],
                    0.042,
                    chrome,
                )
            box("Wheel well", x, 0.428, s * 0.645, 0.88, 0.494, 0.07, black, 0.08)
        line(
            "Header",
            [
                (-2.67, 0.145, 0.627 * s),
                (-2.08, 0.14, 0.42 * s),
                (-1.36, 0.165, 0.42 * s),
                (-1.13, 0.115, 0.28 * s),
                (0.88, 0.115, 0.28 * s),
                (1.47, 0.23, 0.16 * s),
            ],
            0.034,
            chrome,
            14,
        )
        along(-2.599, 0.145, 0.60 * s, 0.055, 0.22, chrome)
        along(-2.712, 0.145, 0.60 * s, 0.047, 0.009, black)
        box("Muffler", -0.62, 0.131, s * 0.28, 0.65, 0.115, 0.196, alloy, 0.046)
        # The rocker has a slight tumblehome. The haunch covers part of the rear wheel.
        xs = [-2.664, -2.63, -2.54, -2.271, -2.006]
        for x in [-1.51, 1.51]:
            xs += (
                [x - 0.453, x - 0.422]
                + [x - 0.402 * cos(a) for a in arc(0, pi, 28)]
                + [x + 0.422, x + 0.453]
            )
            if x < 0:
                xs += [-0.76, -0.4, 0, 0.48, 0.893]
        xs += [2.16, 2.489, 2.58, 2.628]
        rows = []

        def contour(x):
            d = min(abs(x - 1.51), abs(x + 1.51))
            y = (0.309 if x > 0 else 0.247) + (0.363 if x > 0 else 0.279) * sqrt(
                max(0, 1 - (d / 0.402) ** 2)
            )
            return (
                y
                if d < 0.403
                else lerp(
                    0.181, 0.309 if x > 0 else 0.247, max(0, 1 - (d - 0.403) / 0.05)
                )
            )

        def depth(x):
            return (
                1
                - 0.032 * max(0, (abs(x) - 2.52) / 0.145) ** 1.8
                - 0.01 * (x / 2.665) ** 2
            )

        for x in xs:
            y = contour(x)
            z = depth(x)
            rows.append(
                [
                    (x, h, s * (z + v))
                    for h, v in [
                        (y, -0.096),
                        (y, -0.022),
                        (y + 0.018, -0.01),
                        (0.5 * (y + 0.697), -0.003),
                        (0.693, 0),
                        (0.711, 0.001),
                        (0.729, 0.008),
                        (0.749, 0.006),
                        (0.793, -0.009),
                        (0.881, -0.023),
                        (0.906, -0.037),
                        (0.915, -0.06),
                        (0.912, -0.084),
                        (0.879, -0.117),
                        (0.796, -0.151),
                        (0.775, -0.31),
                        (y, -0.345),
                        (y, -0.096),
                    ]
                ]
            )
        if open_top:
            # Crown the panels and roll the ends around the headlight buckets.
            for i, row in enumerate(rows):
                x = xs[i]
                roll = max(0, (abs(x) - 2.48) * 5.6) ** 2
                rows[i] = [
                    (
                        u,
                        h - 0.037 * roll * max(0, (h - 0.53) * 2.68),
                        v + s * 0.009 * sin((h - 0.21) * 6.43),
                    )
                    for u, h, v in row
                ]
                rows[i][0] = (x, rows[i][0][1], s * (depth(x) - 0.106))
        sheet("Quarter panel", rows, cherry, s < 0)
        for x in [1.51, -1.51]:
            cuts = [u for u in xs if abs(u - x) < 0.46]
            line(
                "Wheel lip",
                [
                    (
                        u,
                        contour(u) + 0.007,
                        s * (depth(u) - 0.008 if open_top else depth(u) - 0.017),
                    )
                    for u in cuts
                ],
                0.011,
                chrome,
            )
        for y, offset, r, m in [
            (0.74, 0.008, 0.012, chrome),
            (0.721, 0.009, 0.0035, brass),
            (0.772, 0.001, 0.0034, brass),
            (0.886, -0.022, 0.005, chrome),
            (0.696, 0.003, 0.0046, wine),
        ]:
            if open_top:
                if y not in [0.74, 0.886]:
                    continue
                line(
                    "Waistline",
                    [
                        (
                            x,
                            y - 0.027 * max(0, (abs(x) - 2.48) * 5.6) ** 2,
                            s * (depth(x) + offset + 0.009 * sin((y - 0.21) * 6.43)),
                        )
                        for x in xs
                    ],
                    0.007,
                    chrome,
                )
            else:
                line("Waistline", [(x, y, s * (depth(x) + offset)) for x in xs], r, m)
        for a, b in [(-2.607, -2.00), (-1.028, 1.028), (1.992, 2.57)]:
            box(
                "Sill",
                (a + b) / 2,
                0.216,
                0.989 * s,
                b - a,
                0.062,
                0.018,
                chrome,
                0.007,
            )
            box("Inlay", (a + b) / 2, 0.221, 1.00 * s, b - a, 0.02, 0.007, iron, 0.003)
        for x in [-0.68, 0.853]:
            line(
                "Door gap",
                [
                    (x - 0.025, 0.215, 0.988 * s),
                    (x, 0.27, 0.996 * s),
                    (x, 0.59, 1.001 * s),
                    (x, 0.746, 1.008 * s),
                    (x, 0.804, 0.993 * s),
                    (x, 0.898, 0.972 * s),
                ],
                0.0045,
                black,
            )
        box("Handle", -0.529, 0.815, s * 0.998, 0.164, 0.024, 0.035, chrome, 0.01)
        disk("Lock", -0.584, 0.766, s * 1.006, 0.012, 0.016, chrome, n=18)
        for j in range(3):
            box(
                "Fin",
                -0.994 + 0.064 * j,
                0.804,
                s * 0.997,
                0.033,
                0.046,
                0.012,
                chrome,
                0.004,
                -0.17,
            )
        # Cabin trim, seating and hardtop B-pillar.
        box("Door top", -0.325, 0.913, 0.87 * s, 2.62, 0.052, 0.063, chrome, 0.024)
        pane = [
            (-1.456, 0.938, 0.86 * s),
            (-1.005, 1.35, 0.731 * s),
            (0.426, 1.35, 0.731 * s),
            (0.879, 0.938, 0.859 * s),
        ]
        if not open_top:
            line("Window frame", pane + [pane[0]], 0.019, chrome, 10)
            mesh(
                "Quarter glass",
                [
                    pane[0],
                    pane[1],
                    (-0.458, 1.35, 0.731 * s),
                    (-0.425, 0.938, 0.86 * s),
                ],
                [(0, 1, 2, 3)],
                glass,
            )
            line(
                "Divider",
                [(-0.458, 1.35, 0.731 * s), (-0.425, 0.938, 0.86 * s)],
                0.012,
                chrome,
            )
        line(
            "Vent frame",
            [(0.433, 1.35, 0.73 * s), (0.532, 0.938, 0.86 * s)],
            0.014,
            chrome,
        )
        mesh(
            "Vent glass",
            [pane[2], pane[3], (0.532, 0.938, 0.86 * s)],
            [(0, 1, 2)],
            glass,
        )
        if not open_top:
            pillar = [
                (-1.707, 0.914, 0.82 * s),
                (-1.186, 1.355, 0.70 * s),
                (-0.99, 1.381, 0.739 * s),
                (-1.435, 0.921, 0.878 * s),
            ]
            mesh("Sail", pillar, [(0, 1, 2, 3)], cherry)
            line("Rear trim", pillar + [pillar[0]], 0.014, chrome)
        line(
            "A pillar",
            [(0.428, 1.363, 0.727 * s), (0.899, 0.93, 0.841 * s)],
            0.027,
            chrome,
        )
        line(
            "Mirror stalk",
            [(0.663, 0.89, 0.93 * s), (0.548, 0.972, 1.09 * s)],
            0.014,
            chrome,
        )
        along(0.548, 0.983, 1.096 * s, 0.064, 0.052, chrome)
        along(0.519, 0.983, 1.096 * s, 0.056, 0.008, glass)
        if open_top:
            continue
        for x in [-0.91, -0.12]:
            box(
                "Seat back",
                x,
                0.92,
                s * 0.393,
                0.163,
                0.41,
                0.704,
                leather,
                0.074,
                -0.15,
            )
            for j in range(7):
                box(
                    "Leather pleat",
                    x + 0.056,
                    0.93,
                    s * (0.134 + 0.085 * j),
                    0.071,
                    0.367,
                    0.061,
                    leather,
                    0.03,
                    -0.15,
                )
        box("Dashboard", 0.726, 0.926, s * 0.365, 0.238, 0.109, 0.764, iron, 0.031)
    if not open_top:
        rim(0.386, 1.065, -0.447, 0.154, 0.016, charcoal)
        box("Roof", -0.364, 1.362, 0, 1.69, 0.091, 1.527, cherry, 0.044)
        box("Headliner", -0.35, 1.316, 0, 1.56, 0.029, 1.449, leather, 0.014)
    for a, b, dr in [(0.893, 0.444, 1), (-1.693, -1.175, -1)]:
        if open_top and dr < 0:
            continue
        rows = []
        for t in arc(0, 1, 8):
            rows.append(
                [
                    (
                        lerp(a, b, t) + dr * (1 - v * v) * 0.086,
                        0.917 + t * 0.441,
                        lerp(0.85, 0.708, t) * v,
                    )
                    for v in arc(-1, 1, 24)
                ]
            )
        sheet("Glass", rows, glass, dr == -1)
        for row in [rows[0], rows[-1]]:
            line("Window seal", row, 0.014, chrome)
    for s in [1, -1]:
        # Deep wraparound bumpers. Circle geometry is oriented along the road axis.
        x = 2.634 if s > 0 else -2.646
        box("Face", x, 0.636, 0, 0.12, 0.411, 1.949, cherry, 0.046)
        box("Bumper", x + 0.052 * s, 0.36, 0, 0.192, 0.229, 2.001, chrome, 0.061)
        box("Bumper crest", x + 0.135 * s, 0.416, 0, 0.051, 0.049, 1.94, chrome, 0.022)
        box("Bumper inset", x + 0.147 * s, 0.336, 0, 0.019, 0.078, 1.807, iron, 0.008)
        for u in [-1, 1]:
            box(
                "End cap",
                x - 0.107 * s,
                0.353,
                0.963 * u,
                0.381,
                0.176,
                0.103,
                chrome,
                0.044,
            )
            for i in range(3):
                box(
                    "Bumper groove",
                    x + 0.157 * s,
                    0.314 + i * 0.024,
                    0.496 * u,
                    0.014,
                    0.009,
                    0.534,
                    alloy,
                    0.003,
                )
            box(
                "Guard",
                x + 0.155 * s,
                0.368,
                0.481 * u,
                0.094,
                0.256,
                0.058,
                chrome,
                0.019,
            )
            if s == 1:
                box(
                    "Signal",
                    x + 0.16 * s,
                    0.354,
                    0.786 * u,
                    0.027,
                    0.054,
                    0.161,
                    warm,
                    0.011,
                )
        box("License frame", x + 0.158 * s, 0.341, 0, 0.036, 0.19, 0.382, chrome, 0.011)
        box("License", x + 0.178 * s, 0.341, 0, 0.019, 0.165, 0.352, black, 0.007)
        for y, text, size in [
            (0.396, "C A L I F O R N I A", 0.025),
            (
                0.329,
                ("213" if s < 0 else "1964")
                if open_top
                else ("1964" if s < 0 else "g funk"),
                0.107,
            ),
        ]:
            label = text_at(text, x + 0.19 * s, y, 0, size, brass)
            label.rotation_euler.y = s * pi / 2
    box("Grille", 2.701, 0.638, 0, 0.055, 0.321, 1.917, black, 0.025)
    for j in range(11):
        box("Grille bar", 2.735, 0.485 + 0.03 * j, 0, 0.027, 0.008, 1.84, chrome, 0.003)
    for z in arc(-0.556, 0.556, 16):
        box("Vertical", 2.737, 0.637, z, 0.034, 0.308, 0.009, alloy, 0.003)
    for y in [0.471, 0.804]:
        box("Lip", 2.723, y, 0, 0.078, 0.035, 1.931, chrome, 0.013)
    for s in [-1, 1]:
        box("Light mount", 2.736, 0.64, 0.729 * s, 0.071, 0.307, 0.461, chrome, 0.035)
        for z in [0.623, 0.837]:
            z *= s
            along(2.775, 0.64, z, 0.108, 0.035, iron)
            rim(2.801, 0.64, z, 0.097, 0.012, chrome)
            along(2.802, 0.64, z, 0.085, 0.026, milk)
            rim(2.818, 0.64, z, 0.078, 0.003, alloy)
            for u in arc(-0.067, 0.067, 8):
                box(
                    "Lens flute",
                    2.816,
                    0.64,
                    z + u,
                    0.003,
                    1.94 * sqrt(0.084**2 - u**2),
                    0.002,
                    alloy,
                    0.0007,
                )
    box("Rear panel", -2.711, 0.641, 0, 0.03, 0.314, 1.913, wine, 0.015)
    for y in [0.47, 0.804]:
        box("Rear molding", -2.729, y, 0, 0.035, 0.026, 1.91, chrome, 0.01)
    for s in [-1, 1]:
        for a in [0.434, 0.631, 0.828]:
            z = a * s
            along(-2.739, 0.636, z, 0.098, 0.039, chrome)
            rim(-2.76, 0.636, z, 0.088, 0.007, chrome)
            along(-2.765, 0.636, z, 0.078, 0.033, lacquer)
            for r in [0.034, 0.046, 0.06]:
                rim(-2.783, 0.636, z, r, 0.0036, wine)
            along(-2.788, 0.636, z, 0.029, 0.012, warm)
    label = text_at("C H E V R O L E T", -2.735, 0.697, 0, 0.068, chrome)
    label.rotation_euler.y = -pi / 2
    for s in [-1, 1]:
        x = 2.768 if s > 0 else -2.736
        for a in [-1, 1]:
            box(
                "Badge", x, 0.627, 0.051 * a, 0.014, 0.019, 0.13, chrome, 0.004, 0.0
            ).rotation_euler.x = a * 0.39


def build_sampler():
    sys.path.insert(0, str(ROOT / "tools" / "ride"))
    from machine import sampler

    sampler()


def save_project():
    # Save the editable version with the four complete wheels. The runtime shares one GLB.
    if mode in ("coupe", "convertible"):
        with bpy.data.libraries.load(str(ROOT / "blender" / "wire-wheel.blend")) as (
            src,
            dst,
        ):
            dst.objects = src.objects
        for s in [-1, 1]:
            for x in [-1.51, 1.51]:
                parent = obj.link("Wheel", None)
                parent.location = (x, 0.177 if x > 0 else 0.264, 0.831 * s)
                if open_top:
                    parent.location = (x, 0.322, 0.863 * s)
                parent.rotation_euler.y = pi if s < 0 else 0
                parent.scale = (0.135,) * 3
                for ob in dst.objects:
                    if ob.type != "MESH":
                        continue
                    wheel = ob.copy()
                    sc.collection.objects.link(wheel)
                    wheel.parent = parent
        camera(6.3, 1500, 875, (5.6, -1.4, 9))
        sc.camera.rotation_euler = (
            (Vector((0, 0.55, 0)) - sc.camera.location)
            .to_track_quat("-Z", "Y")
            .to_euler()
        )
        studio(0.64)
    else:
        camera(10, 1400, 1050, (4, -5, 19))
        studio()
    obj.save(mode)
    (ROOT / "blender" / (mode + ".blend")).write_bytes(
        (out / (mode + ".blend")).read_bytes()
    )


def export():
    # Flatten only the runtime copy, merging material ranges while preserving moving parts.
    for ob in [o for o in sc.objects if o.parent or o.type not in ("FONT", "MESH")]:
        bpy.data.objects.remove(ob, do_unlink=True)
    buckets = {}
    for ob in sc.objects:
        for mod in ob.modifiers:
            if mod.type == "BEVEL":
                if open_top:
                    mod.segments = (
                        5 if mod.width > 0.023 else (3 if mod.width > 0.007 else 1)
                    )
                else:
                    mod.segments = 2 if mod.width > 0.008 else 1
        if ob.type == "FONT":
            ob.data.resolution_u = 4
        group = mode
        if open_top and ob.name.startswith("Boot "):
            group = "Trunk"
        if ob.name.startswith("Pad_"):
            group = ob.name
        buckets.setdefault(group, []).append(ob)

    def clear():
        bpy.ops.object.select_all(action="DESELECT")

    for key, obs in buckets.items():
        clear()
        for ob in obs:
            ob.select_set(True)
        bpy.context.view_layer.objects.active = obs[0]
        bpy.ops.object.convert(target="MESH")
        if len(obs) > 1:
            bpy.ops.object.join()
        ob = bpy.context.view_layer.objects.active
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        ob.name = key
        if open_top and key == "convertible":
            from cabin import occlusion

            occlusion(ob)
    clear()
    bpy.ops.export_scene.gltf(
        filepath=str(out / (mode + ".glb")),
        export_format="GLB",
        export_apply=True,
        export_yup=False,
        export_texcoords=False,
        export_vertex_color="ACTIVE",
        export_tangents=False,
        export_cameras=False,
        export_lights=False,
    )

    def compress(path):
        (web / (path.stem + ".bin")).write_bytes(
            gzip.compress(path.read_bytes(), compresslevel=8, mtime=0)
        )

    compress(out / (mode + ".glb"))
    if mode == "coupe":
        compress(ROOT / "public" / "objects" / "wire-wheel.glb")


{"coupe": coupe, "convertible": coupe, "sampler": build_sampler}[
    mode
]()
bpy.context.view_layer.update()
save_project()
export()
