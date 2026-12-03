import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  ArrowDownUp, Circle, CircleHelp, Columns2, Contrast, Copy, Cuboid, Disc, Download, Film, FolderOpen, Hand, Info, Layers,
  LayoutGrid, Link2, Maximize, Printer, RotateCw, Ruler, Server, Square, SunMoon, Tags, Triangle, Undo2, ZoomIn, Database, Sparkles,
} from 'lucide-react'
import { CineControl, ToolButton, ToolSep, Toolbar, LayoutPicker } from '../components/viewer'
import { Button, Checkbox } from '../components/controls'
import { Dialog, DialogClose, Progress, Toast, TooltipProvider, type MenuEntry } from '../components/overlays'
import { DataTable, type Column } from '../components/DataTable'
import { Popover } from 'radix-ui'
import { webSource, filesFromDrop, DISC_INDEX } from '../dicom/webSource'
import { desktop, fetchOpened, type DriveDisc, type OpenedFile } from '../dicom/desktop'
import { allSeries, findSeries, studyOf, type OpenProgress, type Series, type Session } from '../dicom/types'
import { initEngine, setActiveTool, setReferenceSource, setSyncedViewports, stackViewport, type ToolId } from './engine'
import {
  CT_PRESETS, calibrate, copyImage, flip, lastLength, playCine, resetView, resetWindow, rotate, scrollBy, scrollTo, setWindow, stopCine, toggleInvert,
} from './actions'
import { StackPanel } from './StackPanel'
import { SeriesThumb } from './SeriesThumb'
import { TagsDialog } from './TagsDialog'
import { CalibrateDialog, ExportDialog, PasswordDialog } from './dialogs'
import { DiscDialog } from './DiscDialog'
import { fmtDate } from './format'
import { ZipPasswordError } from '../dicom/zip'
import type { DataSet } from 'dicom-parser'
import { X } from 'lucide-react'
import { CLASSIC } from '../edition'
import { ClassicSidebar } from './ClassicSidebar'
import { CLASSIC_ICONS } from '#classic-icons'
import type { ClassicIcons } from '../classic/types'
import { fmtName, fmtTime } from './format'

const source = webSource
const MAX = 25
const vpId = (i: number) => `panel-${i}`
const I = CLASSIC ? 24 : 20
const NOTICE_KEY = 'viewer.notice.v1'

type ToastMsg = { tone: 'success' | 'warning' | 'danger'; title: string; body?: string; disc?: DriveDisc }

export default function ViewerApp() {
  const [engineReady, setEngineReady] = useState(false)
  const [engineError, setEngineError] = useState('')
  const [session, setSession] = useState<Session | null>(null)
  const [progress, setProgress] = useState<OpenProgress | null>(null)
  const [layout, setLayout] = useState<[number, number]>([1, 1])
  const [panels, setPanels] = useState<(string | null)[]>(Array(MAX).fill(null))
  const [active, setActive] = useState(0)
  const [tool, setTool] = useState<ToolId>('wl')
  const [hidePatient, setHidePatient] = useState(false)
  const [showOverlay, setShowOverlay] = useState(true)
  const [seriesOpen, setSeriesOpen] = useState(false)
  const [selectedThumb, setSelectedThumb] = useState<string | null>(null)
  const [toast, setToast] = useState<ToastMsg | null>(null)
  const [notice, setNotice] = useState(() => { try { return localStorage.getItem(NOTICE_KEY) !== '1' } catch { return true } })
  const [noticeAck, setNoticeAck] = useState(false)
  const [about, setAbout] = useState(false)
  const [dropping, setDropping] = useState(false)
  const [cine, setCine] = useState<{ panel: number; fps: number; loop: boolean; playing: boolean; series: string | null } | null>(null)
  const [sync, setSync] = useState(true) // VERIFY: is auto sync on by default in the original?
  const [refLines, setRefLines] = useState(true)
  const [tags, setTags] = useState<{ header: DataSet | null; title: string } | null>(null)
  const [exportOpen, setExportOpen] = useState(false)
  const [discOpen, setDiscOpen] = useState(false)
  const [calib, setCalib] = useState<{ length: number; unit: string } | null | false>(false)
  const [pwRequest, setPwRequest] = useState<{ zipName: string; retry: boolean } | null>(null)
  const pwAnswer = useRef<((p: string | null) => void) | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const folderInput = useRef<HTMLInputElement>(null)
  const zipInput = useRef<HTMLInputElement>(null)
  const panelEls = useRef<(HTMLDivElement | null)[]>([])

  useEffect(() => {
    initEngine().then(() => setEngineReady(true)).catch((e) => setEngineError(String(e)))
  }, [])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 5000)
    return () => clearTimeout(t)
  }, [toast])

  const count = layout[0] * layout[1]
  const series = useMemo(() => allSeries(session), [session])

  // ------------------------------------------------------------ opening
  const loadSession = useCallback((s: Session) => {
    const list = allSeries(s)
    if (!list.length) {
      const index = s.skipped.find((f) => f.reason === DISC_INDEX)
      setToast({ tone: 'danger', title: 'No images found', body: index ? DISC_INDEX : s.skipped.length ? `${s.skipped.length} files were not DICOM images.` : 'The selection was empty.' })
      return
    }
    // first panel: the series with the most images (VERIFY: which series the original shows first)
    const main = [...list].sort((a, b) => b.imageIds.length - a.imageIds.length)[0]
    const next = Array<string | null>(MAX).fill(null)
    next[0] = main.seriesUid
    let k = 1
    for (const se of list) if (se !== main && k < MAX) next[k++] = se.seriesUid
    setSession(s)
    setPanels(next)
    setActive(0)
    setSelectedThumb(main.seriesUid)
    if (s.skipped.length) setToast({ tone: 'warning', title: `${s.skipped.length} files skipped`, body: 'They are not DICOM images or are damaged.' })
  }, [])

  const open = useCallback(async (run: (p: (x: OpenProgress) => void) => Promise<Session>) => {
    setProgress({ done: 0, total: 1 })
    try {
      setSession(null)
      setPanels(Array(MAX).fill(null))
      source.closeAll()
      loadSession(await run(setProgress))
    } catch (e) {
      if (e instanceof ZipPasswordError) setToast({ tone: 'warning', title: 'Not opened', body: e.message })
      else setToast({ tone: 'danger', title: 'Could not open the files', body: String(e) })
    } finally {
      setProgress(null)
    }
  }, [loadSession])

  const askPassword = (zipName: string, retry: boolean) => new Promise<string | null>((resolve) => {
    pwAnswer.current = resolve
    setPwRequest({ zipName, retry })
  })
  const openFiles = (files: FileList | File[] | null) => { if (files && files.length) open((p) => source.openFiles([...files], p, askPassword)) }
  const openDemo = () => open((p) => source.openDemo(p))

  // desktop: files from a double-click, "Open with", a second launch or the disc launcher
  const openHandedOver = useRef(openFiles)
  useEffect(() => { openHandedOver.current = openFiles })
  const openList = useCallback(async (list: OpenedFile[]) => {
    if (!list.length) return
    setProgress({ done: 0, total: list.length * 2 })
    const files = await fetchOpened(list, (done) => setProgress({ done, total: list.length * 2 }))
    openHandedOver.current(files)
  }, [])
  useEffect(() => {
    if (!engineReady || !desktop) return
    desktop.onOpenRequest(openList)
  }, [engineReady, openList])

  // desktop: a patient disc put in a drive opens by itself when nothing is open; otherwise it is offered
  const [drives, setDrives] = useState<DriveDisc[]>([])
  const busy = useRef(false)
  useEffect(() => { busy.current = !!session || !!progress })
  const openDrive = useCallback(async (d: DriveDisc) => {
    setToast(null)
    const list = await desktop!.drives.open(d.id)
    if (list.length) openList(list)
    else setToast({ tone: 'warning', title: `The disc in ${d.name} is gone`, body: 'Put it back in, then try again.' })
  }, [openList])
  useEffect(() => {
    if (!engineReady || !desktop) return
    desktop.drives.watch(({ discs, inserted }) => {
      setDrives(discs)
      const d = discs.find((x) => inserted.includes(x.id))
      if (!d) return
      if (!busy.current) openDrive(d)
      else setToast({ tone: 'success', title: `Disc found in ${d.name}`, body: 'It has DICOM images.', disc: d })
    })
  }, [engineReady, openDrive])

  // ------------------------------------------------------------ panel helpers
  const activeId = vpId(active)
  const showInActive = (uid: string) => setPanels((p) => { const n = [...p]; n[active] = uid; return n })
  const chooseTool = (t: ToolId) => { setTool(t); setActiveTool(t) }
  const changeLayout = (l: [number, number]) => { setLayout(l); if (active >= l[0] * l[1]) setActive(0) }

  const copy = async () => {
    const el = panelEls.current[active]
    if (el && (await copyImage(el).catch(() => false))) setToast({ tone: 'success', title: 'Image copied to the clipboard' })
  }

  // ------------------------------------------------------------ cine
  // cine belongs to one panel and one series; once the panel goes away or shows something else it is over
  const liveCine = cine && cine.panel < count && panels[cine.panel] === cine.series ? cine : null
  useEffect(() => { if (cine?.playing && !liveCine) stopCine(vpId(cine.panel)) }, [cine, liveCine])
  const toggleCine = () => {
    if (liveCine?.playing) { stopCine(vpId(liveCine.panel)); setCine({ ...liveCine, playing: false }); return }
    const fps = cine?.fps ?? 15, loop = cine?.loop ?? true
    const panel = liveCine ? liveCine.panel : active
    if (playCine(vpId(panel), fps, loop)) setCine({ panel, fps, loop, playing: true, series: panels[panel] })
    else setToast({ tone: 'warning', title: 'Nothing to play', body: 'The selected panel shows a single image.' })
  }
  const closeCine = () => { if (liveCine) stopCine(vpId(liveCine.panel)); setCine(null) }
  const updateCine = (patch: { fps?: number; loop?: boolean }) => {
    if (!liveCine) return
    const next = { ...liveCine, ...patch }
    if (next.playing) playCine(vpId(next.panel), next.fps, next.loop)
    setCine(next)
  }

  // ------------------------------------------------------------ sync + reference lines
  // Auto sync links panels whose series share the active one's frame of reference and plane (within 5°).
  const visibleKey = panels.slice(0, count).join('|')
  useEffect(() => {
    if (!engineReady) return
    const act = findSeries(session, panels[active])
    const n0 = act && normal(act)
    const ids: string[] = []
    if (sync && act?.frameOfReference && n0) {
      panels.slice(0, count).forEach((uid, i) => {
        const se = findSeries(session, uid)
        const n = se && normal(se)
        if (se && n && se.frameOfReference === act.frameOfReference && Math.abs(dot(n, n0)) > Math.cos((5 * Math.PI) / 180)) ids.push(vpId(i))
      })
    }
    // let newly enabled panels mount first
    const t = setTimeout(() => setSyncedViewports(vpId(active), ids.length > 1 ? ids : []), 0)
    return () => clearTimeout(t)
  }, [engineReady, sync, session, active, visibleKey, count]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!engineReady) return
    setReferenceSource(refLines && session && count > 1 ? activeId : null)
  }, [engineReady, refLines, session, activeId, count, visibleKey])

  // ------------------------------------------------------------ tags, export, calibrate
  const openTags = () => {
    const v = stackViewport(activeId)
    const se = findSeries(session, panels[active])
    // right after a series is shown the panel may not have its stack yet: fall back to the series' first image
    const index = v?.getImageIds().length ? v.getCurrentImageIdIndex() : 0
    const imageId = (v?.getImageIds().length ? v.getCurrentImageId() : undefined) ?? se?.imageIds[index]
    setTags({
      header: imageId ? (source.getHeader(imageId) as DataSet | undefined) ?? null : null,
      title: se ? `${se.description || se.modality} · image ${index + 1}` : '',
    })
  }
  const activeSeries = findSeries(session, panels[active])
  const exportName = activeSeries ? `${activeSeries.modality}_Se${activeSeries.number ?? 0}` : 'image'

  // classic edition: the window title names what is on screen (the patient only while patient data shows)
  const activeCtx = activeSeries ? studyOf(session, activeSeries.seriesUid) : null
  const windowTitle = CLASSIC && activeSeries
    ? [!hidePatient && activeCtx && (fmtName(activeCtx.patient.name) || 'Unnamed'),
      !hidePatient && activeCtx && [fmtDate(activeCtx.study.date), fmtTime(activeCtx.study.time)].filter(Boolean).join(' '),
      activeSeries.description || activeSeries.modality, 'Raybit DICOM Viewer'].filter(Boolean).join(' - ')
    : null
  useEffect(() => {
    if (!CLASSIC) return
    document.title = windowTitle ?? 'Raybit DICOM Viewer'
  }, [windowTitle])
  const toggleFullScreen = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    else document.documentElement.requestFullscreen().catch(() => {})
  }

  // ------------------------------------------------------------ keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target
      if (t instanceof Element && t.closest('input, textarea, select, [role=dialog], [role=menu]')) return
      const k = e.key
      const ctrl = e.ctrlKey || e.metaKey
      const run = (f: () => void) => { e.preventDefault(); f() }
      if (ctrl && k.toLowerCase() === 'o') return run(() => (e.shiftKey ? fileInput : folderInput).current?.click())
      if (ctrl && k.toLowerCase() === 'c') return run(copy)
      if (ctrl && k.toLowerCase() === 't') return run(() => setShowOverlay((v) => !v))
      if (CLASSIC && k === 'F12') return run(() => setShowOverlay((v) => !v))
      if (ctrl && k.toLowerCase() === 'r') return run(() => rotate(activeId, 90))
      if (ctrl && k.toLowerCase() === 'h') return run(() => flip(activeId, 'h'))
      if (ctrl && k.toLowerCase() === 's' && session) return run(() => setExportOpen(true))
      if (ctrl) return
      if (k === 'F4') return run(() => setSeriesOpen(true))
      if (!session) return
      if (k === 'F2') return run(openTags) // VERIFY the original's tags shortcut
      if (k.toLowerCase() === 'c') return run(toggleCine) // VERIFY the original's cine shortcut
      if (k === 'ArrowUp' || k === 'ArrowLeft') return run(() => scrollBy(activeId, -1))
      if (k === 'ArrowDown' || k === 'ArrowRight') return run(() => scrollBy(activeId, 1))
      if (k === 'PageUp') return run(() => scrollBy(activeId, -10))
      if (k === 'PageDown') return run(() => scrollBy(activeId, 10))
      if (k === 'Home') return run(() => scrollTo(activeId, 'first'))
      if (k === 'End') return run(() => scrollTo(activeId, 'last'))
      if (k === 'Escape') return run(() => resetView(activeId))
      const toolKeys: Record<string, ToolId> = { b: 'scroll', w: 'wl', z: 'zoom', p: 'pan', l: 'length', a: 'angle', e: 'ellipse', r: 'rect' }
      if (toolKeys[k.toLowerCase()]) return run(() => chooseTool(toolKeys[k.toLowerCase()]))
      if (k.toLowerCase() === 'i') return run(() => toggleInvert(activeId))
      if (k === '1') return run(() => resetWindow(activeId))
      const preset = CT_PRESETS.find((p) => p.key === k)
      if (preset) return run(() => setWindow(activeId, preset.width, preset.center))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // ------------------------------------------------------------ menus
  const openMenu: MenuEntry[] = [
    { label: 'Open folder…', shortcut: 'Ctrl+O', icon: <FolderOpen size={14} />, onSelect: () => folderInput.current?.click() },
    { label: 'Open files…', shortcut: 'Ctrl+Shift+O', onSelect: () => fileInput.current?.click() },
    ...(drives.length
      ? drives.map((d) => ({ label: `Open disc in ${d.name}`, icon: <Disc size={14} />, onSelect: () => openDrive(d) }))
      : [{ label: desktop ? 'Open disc (no disc found)' : 'Open disc (desktop app)', icon: <Disc size={14} />, disabled: true }]),
    { label: 'Open ZIP archive…', onSelect: () => zipInput.current?.click() },
    { type: 'separator' },
    { label: 'Search PACS…', icon: <Server size={14} />, disabled: true },
    { label: 'Local archive…', icon: <Database size={14} />, disabled: true },
    { type: 'separator' },
    { label: 'Open demo study', icon: <Sparkles size={14} />, onSelect: openDemo },
  ]
  const wlMenu: MenuEntry[] = [
    { type: 'label', label: 'CT presets' },
    ...CT_PRESETS.map((p) => ({ label: p.label, shortcut: p.key, onSelect: () => setWindow(activeId, p.width, p.center) })),
    { type: 'separator' },
    { label: 'Default (from file)', shortcut: '1', onSelect: () => resetWindow(activeId) },
  ]
  const rotateMenu: MenuEntry[] = [
    { label: 'Rotate 90° right', shortcut: 'Ctrl+R', onSelect: () => rotate(activeId, 90) },
    { label: 'Rotate 90° left', onSelect: () => rotate(activeId, -90) },
    { label: 'Rotate 180°', onSelect: () => rotate(activeId, 180) },
    { type: 'separator' },
    { label: 'Flip horizontal', shortcut: 'Ctrl+H', onSelect: () => flip(activeId, 'h') },
    { label: 'Flip vertical', onSelect: () => flip(activeId, 'v') },
  ]
  const viewMenu: MenuEntry[] = [
    { type: 'check', label: 'Show overlay text', checked: showOverlay, shortcut: 'Ctrl+T', onChange: setShowOverlay },
    { type: 'check', label: 'Hide patient data', checked: hidePatient, onChange: setHidePatient },
    { type: 'separator' },
    { label: 'Copy image', shortcut: 'Ctrl+C', onSelect: copy },
  ]
  const syncMenu: MenuEntry[] = [
    { type: 'check', label: 'Auto sync (same plane)', checked: sync, onChange: setSync },
    { type: 'check', label: 'Reference lines', checked: refLines, onChange: setRefLines },
  ]
  const lengthMenu: MenuEntry[] = [
    { label: 'Length', shortcut: 'L', onSelect: () => chooseTool('length') },
    { label: 'Calibrate…', onSelect: () => setCalib(lastLength(activeId)) },
  ]
  const t = (id: ToolId) => ({ active: !!session && tool === id, onClick: () => chooseTool(id), disabled: !session })
  const soon = (label: string, icon: ReactNode) => <ToolButton icon={icon} label={`${label} (coming soon)`} disabled />

  // classic edition: RadiAnt's toolbar, button for button, with its icons (used with permission)
  const measureTools: { id: ToolId; label: string; key: string; icon: keyof ClassicIcons }[] = [
    { id: 'length', label: 'Length', key: 'L', icon: 'length' },
    { id: 'angle', label: 'Angle', key: 'A', icon: 'angle' },
    { id: 'cobb', label: 'Cobb angle', key: '', icon: 'cobb' },
    { id: 'ellipse', label: 'Ellipse', key: 'E', icon: 'ellipse' },
    { id: 'rect', label: 'Rectangle', key: 'R', icon: 'rect' },
  ]
  const measure = measureTools.find((m) => m.id === tool) ?? measureTools[0]
  const classicToolbar = (ic: ClassicIcons) => {
    const img = (name: keyof ClassicIcons) => <img src={ic[name]} alt="" width={32} height={32} draggable={false} />
    return (
      <Toolbar>
        {soon('Local archive', img('archive'))}
        <ToolSep />
        <ToolButton icon={img('open')} label="Open folder" shortcut="Ctrl+O" onClick={() => folderInput.current?.click()} menu={openMenu} />
        {soon('Search and download studies from PACS', img('pacs'))}
        <ToolButton icon={img('export')} label="Export images" shortcut="Ctrl+S" onClick={() => setExportOpen(true)} disabled={!session}
          menu={[
            { label: 'Export images…', shortcut: 'Ctrl+S', onSelect: () => setExportOpen(true) },
            { label: 'Copy image', shortcut: 'Ctrl+C', onSelect: copy },
            { label: desktop ? 'Prepare disc folder…' : 'Prepare disc folder… (desktop app)', icon: <Disc size={14} />, disabled: !desktop, onSelect: () => setDiscOpen(true) },
          ]} />
        {soon('Print', img('print'))}
        <ToolSep />
        <Popover.Root>
          <Popover.Trigger asChild>
            <button aria-label="Layout" className="grid h-10 w-10 place-items-center rounded-sm border border-transparent hover:border-[var(--classic-toolbar-edge)] hover:bg-[var(--classic-toolbar-hover)] disabled:pointer-events-none disabled:[&_img]:opacity-40 disabled:[&_img]:grayscale" disabled={!session}>{img('layout')}</button>
          </Popover.Trigger>
          <Popover.Portal><Popover.Content sideOffset={4} className="z-50"><LayoutPicker value={layout} onChange={changeLayout} /></Popover.Content></Popover.Portal>
        </Popover.Root>
        <ToolButton icon={img(sync ? 'syncOn' : 'syncOff')} label={sync ? 'Auto sync: on' : 'Auto sync: off'} active={!!session && sync} onClick={() => setSync((v) => !v)} disabled={!session} menu={syncMenu} />
        <ToolButton icon={img('annotations')} label="Toggle annotations" shortcut="F12" active={!!session && showOverlay} onClick={() => setShowOverlay((v) => !v)} disabled={!session} menu={viewMenu} />
        <ToolSep />
        <ToolButton icon={img('series')} label="Series" shortcut="F4" onClick={() => setSeriesOpen(true)} disabled={!session}
          menu={[
            { label: 'Series list…', shortcut: 'F4', onSelect: () => setSeriesOpen(true) },
            { label: 'Scroll through images', shortcut: 'B', onSelect: () => chooseTool('scroll') },
            { label: 'DICOM tags…', shortcut: 'F2', onSelect: openTags },
          ]} />
        <ToolButton icon={img('wl')} label="Adjust image window" shortcut="W" {...t('wl')} menu={wlMenu} />
        <ToolButton icon={img('pan')} label="Pan" shortcut="P" {...t('pan')} />
        <ToolButton icon={img('zoom')} label="Zoom" shortcut="Z" {...t('zoom')}
          menu={[{ label: 'Zoom', shortcut: 'Z', onSelect: () => chooseTool('zoom') }, { label: 'Reset view', shortcut: 'Esc', onSelect: () => resetView(activeId) }]} />
        <ToolButton icon={img(measure.icon)} label={`Measure: ${measure.label}`} shortcut={measure.key || undefined} {...t(measure.id)}
          active={!!session && measureTools.some((m) => m.id === tool)}
          menu={[
            ...measureTools.map((m): MenuEntry => ({ label: m.label, shortcut: m.key || undefined, onSelect: () => chooseTool(m.id) })),
            { type: 'separator' },
            { label: 'Calibrate…', onSelect: () => setCalib(lastLength(activeId)) },
          ]} />
        <ToolSep />
        <ToolButton icon={img('transform')} label="Transformations" onClick={() => rotate(activeId, 90)} disabled={!session}
          menu={[...rotateMenu, { type: 'separator' }, { label: 'Invert', shortcut: 'I', onSelect: () => toggleInvert(activeId) }, { label: 'Reset view', shortcut: 'Esc', onSelect: () => resetView(activeId) }]} />
        <ToolButton icon={img('cine')} label={liveCine?.playing ? 'Pause cine' : 'Play cine'} shortcut="C" active={!!liveCine?.playing} onClick={toggleCine} disabled={!session} />
        {soon('3D MPR', img('mpr'))}
        {soon('3D volume rendering', img('vr'))}
        {soon('Fusion', img('fusion'))}
        {soon('Subtraction', img('subtraction'))}
        <ToolSep />
        <ToolButton icon={img('help')} label="Help" menu={[{ label: 'About Raybit', onSelect: () => setAbout(true) }]} onClick={() => setAbout(true)} />
        <div className="flex-1" />
        <ToolButton icon={<Maximize size={20} className="text-[#2a2a2a]" />} label="Full screen" shortcut="F11" onClick={toggleFullScreen} />
      </Toolbar>
    )
  }

  // ------------------------------------------------------------ render
  return (
    <TooltipProvider>
      <div
        className="flex h-full min-w-0 flex-col overflow-hidden"
        onDragOver={(e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setDropping(true) } }}
        onDragLeave={(e) => { if (e.currentTarget === e.target) setDropping(false) }}
        onDrop={async (e) => { if (!e.dataTransfer.types.includes('Files')) return; e.preventDefault(); setDropping(false); openFiles(await filesFromDrop(e.dataTransfer)) }}
      >
        <input ref={fileInput} aria-label="Choose files to open" type="file" multiple hidden onChange={(e) => { openFiles(e.target.files); e.target.value = '' }} />
        <input ref={folderInput} aria-label="Choose a folder to open" type="file" multiple hidden {...{ webkitdirectory: '' }} onChange={(e) => { openFiles(e.target.files); e.target.value = '' }} />
        <input ref={zipInput} aria-label="Choose ZIP archives to open" type="file" accept=".zip,application/zip" multiple hidden onChange={(e) => { openFiles(e.target.files); e.target.value = '' }} />

        {CLASSIC_ICONS ? classicToolbar(CLASSIC_ICONS) : (<Toolbar>
          <ToolButton icon={<img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width={26} height={26} className="rounded-md" />} label="About Raybit" onClick={() => setAbout(true)} />
          <ToolSep />
          <ToolButton icon={<FolderOpen size={I} />} label="Open folder" shortcut="Ctrl+O" onClick={() => folderInput.current?.click()} menu={openMenu} />
          <ToolSep />
          <Popover.Root>
            <Popover.Trigger asChild>
              <button aria-label="Layout" className="grid h-9 w-9 place-items-center rounded-md text-fg hover:bg-surface-hover disabled:text-disabled" disabled={!session}><LayoutGrid size={I} /></button>
            </Popover.Trigger>
            <Popover.Portal><Popover.Content sideOffset={4} className="z-50"><LayoutPicker value={layout} onChange={changeLayout} /></Popover.Content></Popover.Portal>
          </Popover.Root>
          <ToolButton icon={<Layers size={I} />} label="Series" shortcut="F4" onClick={() => setSeriesOpen(true)} disabled={!session} />
          <ToolSep />
          <ToolButton icon={<ArrowDownUp size={I} />} label="Scroll" shortcut="B" {...t('scroll')} />
          <ToolButton icon={<SunMoon size={I} />} label="Window / level" shortcut="W" {...t('wl')} menu={wlMenu} />
          <ToolButton icon={<ZoomIn size={I} />} label="Zoom" shortcut="Z" {...t('zoom')} />
          <ToolButton icon={<Hand size={I} />} label="Pan" shortcut="P" {...t('pan')} />
          <ToolSep />
          <ToolButton icon={<Ruler size={I} />} label="Length" shortcut="L" {...t('length')} menu={lengthMenu} />
          <ToolButton icon={<Triangle size={I} />} label={tool === 'cobb' ? 'Cobb angle' : 'Angle'} shortcut="A" {...t(tool === 'cobb' ? 'cobb' : 'angle')}
            active={!!session && (tool === 'angle' || tool === 'cobb')}
            menu={[{ label: 'Angle', onSelect: () => chooseTool('angle') }, { label: 'Cobb angle', onSelect: () => chooseTool('cobb') }]} />
          <ToolButton icon={<Circle size={I} />} label="Ellipse" shortcut="E" {...t('ellipse')} />
          <ToolButton icon={<Square size={I} />} label="Rectangle" shortcut="R" {...t('rect')} />
          <ToolSep />
          <ToolButton icon={<RotateCw size={I} />} label="Rotate / flip" onClick={() => rotate(activeId, 90)} menu={rotateMenu} disabled={!session} />
          <ToolButton icon={<Contrast size={I} />} label="Invert" shortcut="I" onClick={() => toggleInvert(activeId)} disabled={!session} />
          <ToolButton icon={<Undo2 size={I} />} label="Reset view" shortcut="Esc" onClick={() => resetView(activeId)} disabled={!session} />
          <ToolButton icon={<Copy size={I} />} label="Copy image" shortcut="Ctrl+C" onClick={copy} disabled={!session} menu={viewMenu} />
          <ToolSep />
          <ToolButton icon={<Link2 size={I} />} label={sync ? 'Auto sync: on' : 'Auto sync: off'} active={!!session && sync} onClick={() => setSync((v) => !v)} disabled={!session} menu={syncMenu} />
          <ToolButton icon={<Film size={I} />} label={liveCine?.playing ? 'Pause cine' : 'Play cine'} shortcut="C" active={!!liveCine?.playing} onClick={toggleCine} disabled={!session} />
          <ToolSep />
          {soon('3D MPR', <Columns2 size={I} />)}
          {soon('Volume rendering', <Cuboid size={I} />)}
          <ToolSep />
          <ToolButton icon={<Download size={I} />} label="Export images" shortcut="Ctrl+S" onClick={() => setExportOpen(true)} disabled={!session}
            menu={[
              { label: 'Export images…', shortcut: 'Ctrl+S', onSelect: () => setExportOpen(true) },
              { label: desktop ? 'Prepare disc folder…' : 'Prepare disc folder… (desktop app)', icon: <Disc size={14} />, disabled: !desktop, onSelect: () => setDiscOpen(true) },
            ]} />
          {soon('Print', <Printer size={I} />)}
          <ToolButton icon={<Tags size={I} />} label="DICOM tags" shortcut="F2" onClick={openTags} disabled={!session} />
          <div className="flex-1" />
          <ToolButton icon={<CircleHelp size={I} />} label="Help" menu={[{ label: 'About Raybit', onSelect: () => setAbout(true) }, ...(import.meta.env.DEV ? [{ label: 'Design system page', onSelect: () => { location.hash = '#/design' } }] : [])]} />
        </Toolbar>)}

        {progress && (
          <div className="border-b border-border bg-surface px-3 py-2">
            <Progress value={Math.round((progress.done / Math.max(1, progress.total)) * 100)} label={`Reading files: ${progress.done} / ${progress.total}`} />
          </div>
        )}

        <div className="flex min-h-0 flex-1">
          {session && CLASSIC && (
            <ClassicSidebar session={session} selected={selectedThumb} hidePatient={hidePatient}
              shownIn={(uid) => { const i = panels.slice(0, count).indexOf(uid); return i >= 0 ? i + 1 : undefined }}
              onSelect={setSelectedThumb} onOpen={showInActive} />
          )}
          {session && !CLASSIC && (
            <div role="listbox" aria-label="Series" className="flex w-[120px] shrink-0 flex-col items-center gap-2 overflow-y-auto border-r border-border bg-surface py-2">
              {series.map((se) => {
                const shownIn = panels.slice(0, count).indexOf(se.seriesUid)
                return (
                  <SeriesThumb key={se.seriesUid} series={se} selected={selectedThumb === se.seriesUid}
                    panelIndex={shownIn >= 0 ? shownIn + 1 : undefined}
                    onSelect={() => setSelectedThumb(se.seriesUid)}
                    onOpen={() => showInActive(se.seriesUid)} />
                )
              })}
            </div>
          )}

          <div className="relative min-w-0 flex-1">
            {engineError && <p role="alert" className="p-6 text-danger">The image engine failed to start: {engineError}</p>}
            {engineReady && (
              <div className="grid h-full gap-0.5 bg-bg" style={{ gridTemplateColumns: `repeat(${layout[1]}, minmax(0,1fr))`, gridTemplateRows: `repeat(${layout[0]}, minmax(0,1fr))` }}>
                {Array.from({ length: count }, (_, i) => {
                  const se = findSeries(session, panels[i])
                  const ctx = se ? studyOf(session, se.seriesUid) : null
                  return (
                    <div key={i} ref={(n) => { panelEls.current[i] = n }} className="min-h-0 min-w-0">
                      <StackPanel viewportId={vpId(i)} series={se} patient={ctx?.patient ?? null} study={ctx?.study ?? null}
                        active={i === active && count > 1} hidePatient={hidePatient} showOverlay={showOverlay}
                        onActivate={() => setActive(i)}
                        onDropSeries={(uid) => setPanels((p) => { const n = [...p]; n[i] = uid; return n })}
                        onClose={() => setPanels((p) => { const n = [...p]; n[i] = null; return n })} />
                    </div>
                  )
                })}
              </div>
            )}
            {liveCine && (
              <div className="absolute bottom-3 left-1/2 z-10 -translate-x-1/2">
                <CineControl playing={liveCine.playing} fps={liveCine.fps} loop={liveCine.loop}
                  onPlayingChange={toggleCine} onFpsChange={(fps) => updateCine({ fps })} onLoopChange={(loop) => updateCine({ loop })}
                  extra={<>
                    {count > 1 && <span className="text-xs text-muted">Panel {liveCine.panel + 1}</span>}
                    <button aria-label="Close cine" onClick={closeCine} className="grid size-7 place-items-center rounded-md text-muted hover:bg-surface-hover hover:text-fg"><X size={14} /></button>
                  </>} />
              </div>
            )}
            {!session && !progress && <StartScreen onFolder={() => folderInput.current?.click()} onFiles={() => fileInput.current?.click()} onDemo={openDemo} drives={drives} onDrive={openDrive} />}
            {dropping && (
              <div className="pointer-events-none absolute inset-2 grid place-items-center rounded-lg border-2 border-dashed border-accent bg-black/60 text-lg">Drop files or folders to open them</div>
            )}
          </div>
        </div>

        {CLASSIC && (
          <div role="status" className="flex h-6 shrink-0 items-center gap-4 border-t border-black bg-[var(--classic-status)] px-2 text-xs text-[var(--classic-status-text)]">
            <span>{progress ? `Reading files: ${progress.done} / ${progress.total}` : 'Ready'}</span>
            {session && <span>{series.length} series</span>}
          </div>
        )}

        {toast && (
          <div className="fixed bottom-4 right-4 z-50">
            <Toast tone={toast.tone} title={toast.title} body={toast.body} onClose={() => setToast(null)}
              action={toast.disc && <Button size="sm" variant="primary" onClick={() => openDrive(toast.disc!)}><Disc size={14} />Open disc</Button>} />
          </div>
        )}

        <SeriesDialog open={seriesOpen} onOpenChange={setSeriesOpen} session={session}
          onPick={(uid) => { showInActive(uid); setSeriesOpen(false) }} />

        <TagsDialog open={!!tags} onOpenChange={(v) => { if (!v) setTags(null) }} header={tags?.header ?? null} title={tags?.title ?? ''}
          onCopied={(what) => setToast({ tone: 'success', title: `Copied: ${what}` })} />

        <ExportDialog key={`export-${exportOpen}`} open={exportOpen} onOpenChange={setExportOpen} viewportId={activeId}
          getElement={() => panelEls.current[active] ?? null} baseName={exportName} onDone={setToast} />

        <DiscDialog key={`disc-${discOpen}`} open={discOpen} onOpenChange={setDiscOpen} session={session} source={source} onDone={setToast} />

        <CalibrateDialog key={`calib-${calib ? calib.length : String(calib)}`} open={calib !== false} onOpenChange={(v) => { if (!v) setCalib(false) }} measured={calib || null}
          onApply={(mm) => {
            const ok = calibrate(activeId, mm)
            setCalib(false)
            setToast(ok ? { tone: 'success', title: 'Calibrated', body: `Lengths in this series now use your ${mm} mm reference.` } : { tone: 'danger', title: 'Calibration failed' })
          }} />

        <PasswordDialog key={pwRequest ? `pw-${pwRequest.zipName}-${pwRequest.retry}` : 'pw'} request={pwRequest} onAnswer={(p) => { setPwRequest(null); pwAnswer.current?.(p); pwAnswer.current = null }} />

        <Dialog open={notice} onOpenChange={(v) => { if (!v && (noticeAck || !isFirstRun())) setNotice(false) }} title="Before you start"
          footer={<Button variant="primary" disabled={isFirstRun() && !noticeAck} onClick={() => { try { localStorage.setItem(NOTICE_KEY, '1') } catch { /* private mode */ } setNotice(false) }}>Continue</Button>}>
          <div className="flex gap-3">
            <Info size={18} className="mt-0.5 shrink-0 text-accent" aria-hidden />
            <p className="text-sm text-muted">
              Raybit is a free image viewer. It is not a certified medical device. It shows the images; the clinician who reads them is responsible for any diagnosis or treatment decision. Images you open stay on this computer.
            </p>
          </div>
          {isFirstRun() && <Checkbox label="I understand" checked={noticeAck} onChange={setNoticeAck} />}
        </Dialog>

        <Dialog open={about} onOpenChange={setAbout} title="About Raybit" size="sm"
          footer={<DialogClose asChild><Button variant="primary">Close</Button></DialogClose>}>
          <div className="flex flex-col items-center gap-1 text-center">
            <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width={64} height={64} className="mb-2 rounded-xl" />
            <p className="text-lg">Raybit DICOM Viewer</p>
            <p className="text-sm text-muted">by Eng. Shatha Abualrob</p>
            <p className="text-xs text-muted">Version {__APP_VERSION__}</p>
          </div>
          <p className="text-sm text-muted">
            Free and open source under the MIT License. Raybit is not a certified medical device: the clinician who reads the images makes the diagnosis.
          </p>
          {CLASSIC_ICONS && (
            <p className="text-xs text-muted">Toolbar icons © Medixant (RadiAnt DICOM Viewer), used with permission.</p>
          )}
        </Dialog>
      </div>
    </TooltipProvider>
  )
}

/** Slice normal of a series (row × column direction), or null without orientation. */
function normal(se: Series): [number, number, number] | null {
  const o = se.instances[0]?.orientation
  if (!o || o.length < 6) return null
  const [a, b, c, d, e, f] = o
  return [b * f - c * e, c * d - a * f, a * e - b * d]
}
const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

function isFirstRun() { try { return localStorage.getItem(NOTICE_KEY) !== '1' } catch { return true } }

function StartScreen({ onFolder, onFiles, onDemo, drives, onDrive }: {
  onFolder: () => void; onFiles: () => void; onDemo: () => void; drives: DriveDisc[]; onDrive: (d: DriveDisc) => void
}) {
  return (
    <div className="absolute inset-0 grid place-items-center bg-bg p-4">
      <div className="flex w-full max-w-md flex-col items-center gap-4 rounded-lg border border-dashed border-border p-8 text-center">
        <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width={56} height={56} className="rounded-xl" />
        <div>
          <h1 className="text-lg">Open a study</h1>
          <p className="text-sm text-muted">
            {desktop ? 'Put in a patient disc and it opens by itself. Or pick a folder or files, or drag them onto this window.' : 'Pick a folder, a disc or files, or drag them onto this window.'}
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {drives.map((d) => <Button key={d.id} variant="primary" onClick={() => onDrive(d)}><Disc size={14} />Open disc in {d.name}</Button>)}
          <Button variant={drives.length ? 'secondary' : 'primary'} onClick={onFolder}><FolderOpen size={14} />Open folder</Button>
          <Button onClick={onFiles}>Open files</Button>
        </div>
        <Button variant="ghost" size="sm" onClick={onDemo}><Sparkles size={14} />Try the demo study</Button>
      </div>
    </div>
  )
}

type SeriesRow = { id: string; num: string; mod: string; desc: string; images: number; patient: string; date: string }
function SeriesDialog({ open, onOpenChange, session, onPick }: { open: boolean; onOpenChange: (v: boolean) => void; session: Session | null; onPick: (uid: string) => void }) {
  const [filter, setFilter] = useState('')
  const rows: SeriesRow[] = []
  for (const p of session?.patients ?? []) for (const st of p.studies) for (const se of st.series as Series[]) {
    rows.push({ id: se.seriesUid, num: String(se.number ?? ''), mod: se.modality, desc: se.description || '—', images: se.imageIds.length, patient: p.name.replace(/\^/g, ' '), date: fmtDate(st.date) })
  }
  const cols: Column<SeriesRow>[] = [
    { key: 'num', label: '#', width: 44, mono: true }, { key: 'mod', label: 'Mod.', width: 56 }, { key: 'desc', label: 'Description' },
    { key: 'images', label: 'Images', width: 70, mono: true }, { key: 'patient', label: 'Patient', width: 150 }, { key: 'date', label: 'Date', width: 96, mono: true },
  ]
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Open series" size="lg"
      footer={<DialogClose asChild><Button>Close</Button></DialogClose>}>
      <input autoFocus aria-label="Search series" placeholder="Search…" value={filter} onChange={(e) => setFilter(e.target.value)}
        onKeyDown={(e) => {
          // ↓ moves into the list; Enter opens the first match
          const first = e.currentTarget.closest('[role=dialog]')?.querySelector<HTMLElement>('tbody tr[tabindex]')
          if (e.key === 'ArrowDown' && first) { e.preventDefault(); first.focus() }
          if (e.key === 'Enter' && first) { e.preventDefault(); first.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })) }
        }}
        className="h-7 w-64 rounded-sm border border-border-input bg-bg px-2 text-sm text-fg placeholder:text-disabled" />
      <div className="max-h-[50vh] overflow-auto">
        <DataTable label="Series" columns={cols} rows={rows} filter={filter} emptyText="Nothing is open yet." onRowActivate={(r) => onPick(r.id)} />
      </div>
      <p className="text-xs text-muted">Double-click or press Enter to show a series in the selected panel.</p>
    </Dialog>
  )
}
