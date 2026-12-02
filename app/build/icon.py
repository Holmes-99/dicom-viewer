# Raybit icon generator. The app icon is: python build/icon.py xray couch laser
# (and the small one: python build/icon.py xray couch small). Then: npm run icons.
# Raybit icon, richer version. Same grid as before (one centre, one band width, one gap),
# no tile: the scanner ring is the silhouette, the PNG is see-through around it.
import math, sys, json
C = (512, 470); R1 = 330; RIM = 22; R2 = R1 - 96; R3 = 118; G = 26
cx, cy = C

PAL = {
  # X-ray film: deep blue-black gantry, icy cyan light, the colour of a lit radiograph
  'xray':   dict(ring_top='#1E4C86', ring_bot='#0A1B36', edge='#5FA8E8', rim='#7FE3FF', bore_in='#1D6FA3', bore_out='#06142A',
                 glow='#5CD6FF', fur_top='#FFFFFF', fur_bot='#D7F3FF', laser='#4DF0FF', stand_top='#1A4277', stand_bot='#0A1B36'),
  # Clinical teal: hospital scrubs and monitor greens, calmer
  'teal':   dict(ring_top='#147C86', ring_bot='#08343D', edge='#5FD3C8', rim='#8DFFF0', bore_in='#0F6A6E', bore_out='#04191E',
                 glow='#53F2DC', fur_top='#FFFFFF', fur_bot='#D9FBF5', laser='#7DFFEA', stand_top='#11666F', stand_bot='#062A31'),
  # MRI indigo: the deep blue-violet of MRI rooms, cyan light, a magenta laser line
  'mri':    dict(ring_top='#3B3AA8', ring_bot='#130F3F', edge='#8C8CFF', rim='#7FD8FF', bore_in='#2B3F9E', bore_out='#0A0A2A',
                 glow='#6FCBFF', fur_top='#FFFFFF', fur_bot='#E2E9FF', laser='#FF5FB0', stand_top='#2E2C8E', stand_bot='#130F3F'),
  # Graphite and ice: scanner hardware grey with a cold blue light
  'steel':  dict(ring_top='#5A6675', ring_bot='#1B2129', edge='#B8C4D2', rim='#A8E6FF', bore_in='#24506E', bore_out='#0B141C',
                 glow='#8FDcFF', fur_top='#FFFFFF', fur_bot='#E4F4FF', laser='#5FE0FF', stand_top='#4A5562', stand_bot='#1B2129'),
}
name = sys.argv[1]; p = PAL[name]
opts = set(sys.argv[2:])
laser = 'laser' in opts or 'cross' in opts
couch = 'couch' in opts
face = 'face' in opts
cross = 'cross' in opts
small = 'small' in opts
if small: laser = False

def ear(side, inset=0, start=None):
    a = math.radians(24) * side
    ux, uy = math.sin(a), -math.cos(a); px, py = -uy, ux
    P = lambda d, w: (cx + ux * d + px * w, cy + uy * d + py * w)
    f = lambda q: f'{q[0]:.1f} {q[1]:.1f}'
    base, tip = (R3 - 40 if start is None else start), R2 + RIM + 46 - inset
    wb, wm = (24 - inset if start is None else 4), 46 - inset
    mid = base + (tip - base) * 0.6
    return (f'M{f(P(base, wb))} C{f(P(base + 40, wb + 6))} {f(P(mid - 50, wm))} {f(P(mid, wm))} '
            f'C{f(P(mid + 60, wm))} {f(P(tip, wm * 0.62))} {f(P(tip, 0))} '
            f'C{f(P(tip, -wm * 0.62))} {f(P(mid + 60, -wm))} {f(P(mid, -wm))} '
            f'C{f(P(mid - 50, -wm))} {f(P(base + 40, -wb - 6))} {f(P(base, -wb))} Z')

top = cy + R3 + G; bot = cy + R1 + 28
ht = R3 * 0.52; hb = ht + (bot - top) / math.tan(math.radians(66)); rc = 16
stand = f'M{cx-ht:.1f} {top} L{cx+ht:.1f} {top} L{cx+hb:.1f} {bot} L{cx-hb:.1f} {bot} Z'

# faint slice circles in the bore: what a scanner sees
slices = ''.join(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="{p["glow"]}" stroke-opacity="{o}" stroke-width="3"/>'
                 for r, o in ([] if small else [(150, .10), (185, .14), (212, .18)]))
laser_el = (f'<g filter="url(#soft)"><rect x="{cx-R2}" y="{cy-4}" width="{2*R2}" height="8" fill="{p["laser"]}" opacity=".9"/></g>'
            f'<rect x="{cx-R2}" y="{cy-2}" width="{2*R2}" height="4" fill="#fff" opacity=".9"/>'
            + (f'<g filter="url(#soft)"><rect x="{cx-4}" y="{cy-R2}" width="8" height="{2*R2}" fill="{p["laser"]}" opacity=".55"/></g>'
               f'<rect x="{cx-1.5}" y="{cy-R2}" width="3" height="{2*R2}" fill="#fff" opacity=".6"/>' if cross else '')) if laser else ''
couch_top = cy + R3 - 14
couch_el = (f'<rect x="{cx-R2-10}" y="{couch_top}" width="{2*R2+20}" height="34" rx="10" fill="url(#couch)"/>'
            f'<rect x="{cx-R2-10}" y="{couch_top}" width="{2*R2+20}" height="6" rx="3" fill="#fff" opacity=".55"/>'
            '') if couch else ''
couch_shadow = f'<rect x="{cx-R2}" y="{couch_top+34}" width="{2*R2}" height="34" fill="#000" opacity=".35" filter="url(#soft)"/>' if couch else ''
pw, ph = 200, 96
base_el = (f'<rect x="{cx-pw}" y="{cy+R1-ph+40}" width="{2*pw}" height="{ph}" rx="34" fill="url(#stand)"/>'
           f'<rect x="{cx-pw+24}" y="{cy+R1-ph+44}" width="{2*pw-48}" height="6" rx="3" fill="{p["edge"]}" opacity=".5"/>') if couch else ''
face_el = (f'<g fill="#0A1B36"><ellipse cx="{cx-40}" cy="{cy+6}" rx="13" ry="16"/><ellipse cx="{cx+40}" cy="{cy+6}" rx="13" ry="16"/></g>'
           f'<g fill="#fff"><circle cx="{cx-36}" cy="{cy}" r="4.5"/><circle cx="{cx+44}" cy="{cy}" r="4.5"/></g>'
           f'<path d="M{cx-11} {cy+30} Q{cx} {cy+24} {cx+11} {cy+30} Q{cx+5} {cy+40} {cx} {cy+41} Q{cx-5} {cy+40} {cx-11} {cy+30}Z" fill="#F08CC4"/>'
           f'<g fill="#F7B3D9" opacity=".55"><ellipse cx="{cx-66}" cy="{cy+36}" rx="17" ry="10"/><ellipse cx="{cx+66}" cy="{cy+36}" rx="17" ry="10"/></g>') if face else ''

print(f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  <!-- Raybit ({name}{' + laser' if laser else ''}): a bunny inside a lit scanner ring, on its stand. No background. -->
  <defs>
    <linearGradient id="ring" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{p['ring_top']}"/><stop offset="1" stop-color="{p['ring_bot']}"/></linearGradient>
    <linearGradient id="stand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{p['stand_top']}"/><stop offset="1" stop-color="{p['stand_bot']}"/></linearGradient>
    <linearGradient id="edge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{p['edge']}" stop-opacity=".9"/><stop offset=".45" stop-color="{p['edge']}" stop-opacity="0"/></linearGradient>
    <radialGradient id="bore" cx="{cx}" cy="{cy}" r="{R2}" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="{p['bore_in']}"/><stop offset=".75" stop-color="{p['bore_out']}"/><stop offset="1" stop-color="{p['bore_out']}"/></radialGradient>
    <linearGradient id="couch" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#CFE3F5"/><stop offset="1" stop-color="#6F8FB5"/></linearGradient>
    <linearGradient id="fur" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{p['fur_top']}"/><stop offset="1" stop-color="{p['fur_bot']}"/></linearGradient>
    <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="22"/></filter>
    <filter id="soft" x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="6"/></filter>
    <filter id="shadow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14"/></filter>
    <mask id="gap" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024">
      <rect width="1024" height="1024" fill="#fff"/>
      <path d="{stand}" fill="#000" stroke="#000" stroke-width="{2*(rc+G)}" stroke-linejoin="round"/>
    </mask>
    <mask id="nohead" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024"><rect width="1024" height="1024" fill="#fff"/><circle cx="{cx}" cy="{cy}" r="{R3+14}" fill="#000"/></mask>
    <clipPath id="borec2"><circle cx="{cx}" cy="{cy}" r="{R2+RIM}"/></clipPath>
    <clipPath id="borec"><circle cx="{cx}" cy="{cy}" r="{R2}"/></clipPath>
  </defs>

  <!-- soft contact shadow -->
  <ellipse cx="{cx}" cy="{(cy+R1+60) if couch else bot+22}" rx="{(pw+10) if couch else hb+20:.0f}" ry="18" fill="#000" opacity=".28" filter="url(#shadow)"/>

  {base_el}
  <g {'' if couch else 'mask="url(#gap)"'}>
    <!-- gantry -->
    <circle cx="{cx}" cy="{cy}" r="{R1}" fill="url(#ring)"/>
    <circle cx="{cx}" cy="{cy}" r="{R1-5}" fill="none" stroke="url(#edge)" stroke-width="8"/>
    <!-- lit rim of the bore -->
    <circle cx="{cx}" cy="{cy}" r="{R2+RIM/2}" fill="none" stroke="{p['rim']}" stroke-width="{RIM+18}" opacity=".35" filter="url(#glow)"/>
    <circle cx="{cx}" cy="{cy}" r="{R2+RIM/2}" fill="none" stroke="{p['rim']}" stroke-width="{RIM}"/>
    <!-- the bore, with slice circles and the light behind the bunny -->
    <circle cx="{cx}" cy="{cy}" r="{R2}" fill="url(#bore)"/>
    <g clip-path="url(#borec)">
      {slices}
      <circle cx="{cx}" cy="{cy-10}" r="{R3+50}" fill="{p['glow']}" opacity=".45" filter="url(#glow)"/>
    </g>
  </g>

  <!-- bunny -->
  <g>
    <g fill="{p['glow']}" opacity=".55" filter="url(#glow)">
      <circle cx="{cx}" cy="{cy}" r="{R3}"/><path d="{ear(-1)}"/><path d="{ear(1)}"/>
    </g>
    <g fill="url(#fur)">
      <circle cx="{cx}" cy="{cy}" r="{R3}"/><path d="{ear(-1)}"/><path d="{ear(1)}"/>
    </g>
    <g fill="{p['glow']}" opacity=".22" ><path d="{ear(-1, 16, R3 + 16)}"/><path d="{ear(1, 16, R3 + 16)}"/></g>
  </g>
  <g clip-path="url(#borec)">{laser_el}</g>
  {face_el}
  <g clip-path="url(#borec)">{couch_shadow}</g>
  <g clip-path="url(#borec2)">{couch_el}</g>

  <!-- stand -->
  {'' if not couch else ''}<path display="{'none' if couch else 'inline'}" d="{stand}" fill="url(#stand)" stroke="url(#stand)" stroke-width="{2*rc}" stroke-linejoin="round"/>
  <path display="{'none' if couch else 'inline'}" d="M{cx-ht+4:.1f} {top-rc+4} L{cx+ht-4:.1f} {top-rc+4}" stroke="{p['edge']}" stroke-opacity=".7" stroke-width="6" stroke-linecap="round"/>
</svg>''')
