import type { Session } from '../dicom/types'
import { SeriesThumb } from './SeriesThumb'
import { fmtDate, fmtName, fmtTime } from './format'

/**
 * Classic edition: the series column. Each patient gets a header (name, birth date), each study a header
 * (date, description, modality and series count), then its series as tiles with the name above the picture.
 */
export function ClassicSidebar({ session, selected, shownIn, hidePatient, onSelect, onOpen }: {
  session: Session; selected: string | null; shownIn: (seriesUid: string) => number | undefined; hidePatient: boolean
  onSelect: (seriesUid: string) => void; onOpen: (seriesUid: string) => void
}) {
  return (
    <div role="listbox" aria-label="Series" className="flex w-[150px] shrink-0 flex-col overflow-y-auto border-r border-border bg-surface">
      {session.patients.map((pt) => (
        <div key={pt.key} role="group" aria-label={hidePatient ? 'Patient' : `Patient ${fmtName(pt.name) || 'Unnamed'}`}>
          <div className="border-b border-border bg-accent-strong/35 px-1.5 py-1.5 text-center">
            <p className="truncate text-sm font-semibold">{hidePatient ? 'Patient data hidden' : fmtName(pt.name) || 'Unnamed'}</p>
            {!hidePatient && pt.birthDate && <p className="text-xs text-muted">{fmtDate(pt.birthDate)}</p>}
          </div>
          {pt.studies.map((st) => (
            <div key={st.studyUid}>
              <div className="border-b border-border bg-accent-strong/15 px-1.5 py-1 text-center text-xs leading-4">
                {!hidePatient && <p className="font-semibold">{[fmtDate(st.date), fmtTime(st.time)].filter(Boolean).join(' ')}</p>}
                {st.description && <p className="truncate text-muted">{st.description}</p>}
                <p className="text-muted">{st.modalities.join(', ') || '?'}: {st.series.length} series</p>
              </div>
              {st.series.map((se) => (
                <SeriesThumb key={se.seriesUid} classic series={se} selected={selected === se.seriesUid} panelIndex={shownIn(se.seriesUid)}
                  onSelect={() => onSelect(se.seriesUid)} onOpen={() => onOpen(se.seriesUid)} />
              ))}
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
