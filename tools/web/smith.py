"""Draws the Smith chart on the wall of the installer page: python3 smith.py ../../docs/img/smith.svg
The grid is computed. The trace is a made-up antenna: a series resonance behind 0.12 to 0.2 wavelengths of coax."""
import cmath
import math
import sys

R = 480


def at(gamma):
    return f"{500 + R * gamma.real:.1f} {500 - R * gamma.imag:.1f}"


grid = []
for r in (0.2, 0.5, 1, 2, 5):
    grid.append(f'<circle cx="{500 + R * r / (1 + r):.1f}" cy="500" r="{R / (1 + r):.1f}"/>')
for x in (0.2, 0.5, 1, 2, 5):
    for s in (x, -x):
        edge = (1j * s - 1) / (1j * s + 1)
        grid.append(f'<path d="M{at(edge)}A{R / x:.1f} {R / x:.1f} 0 0 {int(s < 0)} {at(1 + 0j)}"/>')
trace = []
for i in range(161):
    f = 0.9 + i / 160 * 0.2
    z = 1.15 + 1j * 14 * (f - 1 / f)
    trace.append((z - 1) / (z + 1) * cmath.exp(-4j * math.pi * 0.16 * f))
best = min(trace, key=abs)
marks = "".join(f'<circle cx="{at(g).split()[0]}" cy="{at(g).split()[1]}" r="11"/>' for g in (trace[40], best, trace[120]))
ticks = "".join(f'<path d="M{at(cmath.rect(1, math.radians(a)))}L{at(cmath.rect(1.03 if a % 30 else 1.05, math.radians(a)))}"/>' for a in range(0, 360, 10))
open(sys.argv[1], "w").write(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -20 1040 1040"><g fill="none" stroke="#c06cd8" stroke-width="2.5" opacity=".6">'
    f'<circle cx="500" cy="500" r="{R}" stroke-width="5"/><path d="M20 500H980"/>{"".join(grid)}{ticks}</g>'
    f'<path d="M{"L".join(at(g) for g in trace)}" fill="none" stroke="#ffd000" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>'
    f'<g fill="#160a1c" stroke="#ffd000" stroke-width="5">{marks}</g></svg>\n')
