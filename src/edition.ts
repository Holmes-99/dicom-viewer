/**
 * The classic edition (VITE_EDITION=classic, `npm run dist:classic`): the same viewer, laid out the way
 * long-time users of older desktop DICOM viewers expect: a wide series column with the patient and study
 * on top, a title strip over each panel, bigger toolbar buttons, the image text in the classic corners and
 * a status bar. Raybit's own name, icon, colours and drawings stay. One code base, so every fix reaches both.
 */
export const CLASSIC = import.meta.env.VITE_EDITION === 'classic'
