"""Original pad sampler, with sixteen separately playable rubber keys."""

from objects import (
    alloy,
    black,
    bolt,
    box,
    charcoal,
    cos,
    disk,
    mat,
    paper,
    pi,
    red,
    ring,
    sin,
    text_at,
)


def sampler():
    skin = mat("Warm grey", (0.56, 0.519, 0.442), 0.28, 0.42)
    case = mat("Side panels", (0.253, 0.229, 0.196), 0.3, 0.44)
    pad = mat("Rubber pads", (0.062, 0.057, 0.055), 0, 0.76)
    key = mat("Pearl", (0.82, 0.77, 0.66), 0.12, 0.38)
    lcd = mat("LCD", (0.34, 0.47, 0.068), 0.03, 0.35)
    bs = lcd.node_tree.nodes.get("Principled BSDF")
    bs.inputs["Emission Color"].default_value = (0.79, 0.95, 0.28, 1)
    bs.inputs["Emission Strength"].default_value = 0.52
    box("Base", 0, 0, -0.11, 8, 5.67, 0.874, case, 0.126)
    box("Shell", 0, 0, 0.207, 7.88, 5.61, 0.484, skin, 0.063)
    box("Bottom seam", 0, 0, -0.236, 8.012, 5.676, 0.033, black)
    for s in [-1, 1]:
        box("Cheek", 3.874 * s, 0, 0.084, 0.273, 5.635, 0.801, case, 0.046)
        for y in [-2.488, 2.48]:
            bolt(3.498 * s, y, 0.458, 0.081)
            disk("Foot", s * 3.25, y, -0.584, 0.175, 0.162, charcoal, n=24)
        box("Slider housing", -3.22, 0.166 + s * 1.186, 0.465, 0.586, 1.967, 0.04, case)
        box("Fader slot", -3.22, 0.166 + s * 1.186, 0.484, 0.077, 1.561, 0.048, black)
        for k in range(10):
            box(
                "Tick",
                -3.035,
                -0.535 + 0.153 * k + s * 1.186,
                0.499,
                0.090 if k % 3 == 0 else 0.055,
                0.01,
                0.006,
                black,
                0,
            )
        box("Fader", -3.22, 0.403 + s * 1.41, 0.585, 0.395, 0.261, 0.166, pad, 0.029)
        box("Notch", -3.22, 0.403 + s * 1.41, 0.675, 0.345, 0.019, 0.012, paper)
    text_at(
        "g funk    /    MPC  213", -2.78, 2.447, 0.462, 0.267, black, "LEFT"
    ).data.shear = 0.16
    text_at("MIDI PRODUCTION CENTER", 1.313, 2.414, 0.469, 0.128, black, "RIGHT")
    for x in range(4):
        for y in range(4):
            X, Y = -2.249 + x * 0.921, -1.962 + 0.853 * y
            box("Keybed", X, Y, 0.449, 0.9, 0.827, 0.056, black, 0.019)
            box("Pad_" + str(y * 4 + x), X, Y, 0.522, 0.828, 0.758, 0.153, pad, 0.03)
    box("Display housing", -0.773, 1.663, 0.493, 3.91, 1.031, 0.28, charcoal, 0.09)
    box("Display bezel", -0.773, 1.663, 0.625, 3.588, 0.77, 0.095, black, 0.04)
    box("Screen", -0.773, 1.663, 0.677, 3.29, 0.558, 0.012, lcd, 0.005)
    text_at("  01   LOW & SLOW        96.0", -0.773, 1.67, 0.686, 0.205, black)
    for j in range(8):
        box("Vent", 2.078, 2.55 - 0.081 * j, 0.462, 1.149, 0.042, 0.034, charcoal)
    for i in range(4):
        for j in range(3):
            x = 1.519 + j * 0.746
            y = 1.718 - i * 0.384
            box("Bank", x, y, 0.482, 0.601, 0.228, 0.086, charcoal)
            box(
                "Bank key",
                x,
                y,
                0.54,
                0.529,
                0.191,
                0.115,
                key if i != 1 else case,
                0.029,
            )
            text_at(str(i * 3 + j + 1), x, y, 0.6, 0.094, black)
    disk("Jog well", 2.258, -0.346, 0.474, 0.691, 0.083, charcoal)
    disk("Jog", 2.258, -0.346, 0.557, 0.604, 0.189, case, 0.05)
    for i in range(46):
        a = 2 * pi * i / 46
        box(
            "Dial grip",
            2.258 + 0.56 * cos(a),
            -0.346 + 0.56 * sin(a),
            0.632,
            0.112,
            0.018,
            0.042,
            charcoal,
            0.006,
            a,
        )
    disk("Dial center", 2.258, -0.346, 0.636, 0.492, 0.072, pad, 0.029)
    disk("Thumb", 2.439, -0.556, 0.676, 0.132, 0.02, black)
    ring("Rim", 2.258, -0.346, 0.569, 0.633, 0.015, alloy)
    for j in range(4):
        for i in range(2):
            x = 1.467 + j * 0.545
            y = -1.395 - 0.641 * i
            box("Transport", x, y, 0.476, 0.486, 0.337, 0.079, black)
            box(
                "Action",
                x,
                y,
                0.535,
                0.443,
                0.31,
                0.129,
                red if not j or (i and j == 1) else key,
                0.025,
            )
            text_at(
                (["REC", "STOP", "PLAY", "PLAY >"] if i else ["TAP", "F1", "F2", "F3"])[
                    j
                ],
                x,
                y + 0.231,
                0.462,
                0.093,
                black,
            )
    for x in [1.302, 3.163]:
        for y in [-0.036, -0.312, -0.588, -0.864]:
            disk("LED", x, y, 0.479, 0.065, 0.067, red, n=16)
    text_at("SAMPLE LEVEL", -3.257, -2.207, 0.458, 0.087, black)
