type Guide = { platform: 'desktop' | 'mobile'; url: string }
export const IMPORT_SOURCES: Record<string, { name: string; mark: string; guides: Guide[] }> = {
  tally: { name: 'TallyPrime', mark: 'T', guides: [{ platform: 'desktop', url: 'https://youtu.be/LOOhGAT4nN0' }] },
  marg: { name: 'Marg', mark: 'M', guides: [{ platform: 'desktop', url: 'https://youtu.be/eL8x4zgObX8' }] },
  vyapar: { name: 'Vyapar', mark: 'V', guides: [
    { platform: 'desktop', url: 'https://www.youtube.com/watch?v=8FIiCkByOI8' },
    { platform: 'mobile', url: 'https://youtu.be/UsYUglIe1FQ' },
  ] },
  excel: { name: 'Excel / CSV', mark: '', guides: [] },
  other: { name: '', mark: '', guides: [] },
}
