// DICOM value formatting. Dates/times are shown as written: DICOM has no time zone.
export const fmtName = (pn: string) => pn.split('=')[0].split('^').filter(Boolean).join(' ').trim()
export const fmtDate = (da: string) => (/^\d{8}$/.test(da) ? `${da.slice(0, 4)}-${da.slice(4, 6)}-${da.slice(6, 8)}` : da)
export const fmtTime = (tm: string) => (/^\d{4}/.test(tm) ? `${tm.slice(0, 2)}:${tm.slice(2, 4)}` : tm)
/** whole years between a DICOM birth date and a DICOM date (the scan), e.g. "56y"; '' when either is missing */
export function fmtAge(birth: string, on: string) {
  if (!/^\d{8}$/.test(birth) || !/^\d{8}$/.test(on)) return ''
  const n = (d: string, a: number, b: number) => Number(d.slice(a, b))
  let y = n(on, 0, 4) - n(birth, 0, 4)
  if (n(on, 4, 8) < n(birth, 4, 8)) y--
  return y >= 0 ? `${y}y` : ''
}
