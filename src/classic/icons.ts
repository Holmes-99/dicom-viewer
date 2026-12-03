// The classic edition's toolbar icons: RadiAnt DICOM Viewer's own, used with Medixant's permission (icons/NOTICE.md).
// vite.config.ts points `#classic-icons` here only in classic mode; every other build gets no-icons.ts,
// so these images never ship in the main edition or the web version.
import angle from './icons/angle.png'
import annotations from './icons/annotations.png'
import archive from './icons/archive.png'
import cine from './icons/cine.png'
import cobb from './icons/cobb.png'
import dropdown from './icons/dropdown.png'
import ellipse from './icons/ellipse.png'
import exportIcon from './icons/export.png'
import fusion from './icons/fusion.png'
import help from './icons/help.png'
import layout from './icons/layout.png'
import length from './icons/length.png'
import mpr from './icons/mpr.png'
import open from './icons/open.png'
import pacs from './icons/pacs.png'
import pan from './icons/pan.png'
import print from './icons/print.png'
import rect from './icons/rect.png'
import series from './icons/series.png'
import subtraction from './icons/subtraction.png'
import syncOff from './icons/sync-off.png'
import syncOn from './icons/sync-on.png'
import transform from './icons/transform.png'
import vr from './icons/vr.png'
import wl from './icons/wl.png'
import zoom from './icons/zoom.png'
import type { ClassicIcons } from './types'

export const CLASSIC_ICONS: ClassicIcons | null = {
  angle, annotations, archive, cine, cobb, dropdown, ellipse, export: exportIcon, fusion, help, layout, length, mpr, open,
  pacs, pan, print, rect, series, subtraction, syncOff, syncOn, transform, vr, wl, zoom,
}
