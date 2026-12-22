/** The star challenges' mark: a small pennant (not a star: it never counts as one). Met: filled verdigris; not yet: its outline. */
export function challengeMarkSvg(size = 16, met = true, label = ''): string {
  const a = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  const pole = '<path d="M5 2.5V21.5" stroke="#C29A6B" stroke-width="2.2" stroke-linecap="round"/>';
  const flag = met
    ? '<path d="M6 3.5H20.5L16.5 8.5L20.5 13.5H6Z" fill="#4FB39A" stroke="#BFEFE2" stroke-width="1.3" stroke-linejoin="round"/><path d="M9 8.6L11.2 10.8L15 6.4" fill="none" stroke="#0F241F" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>'
    : '<path d="M6 3.5H20.5L16.5 8.5L20.5 13.5H6Z" fill="none" stroke="#8FB9AE" stroke-width="1.6" stroke-linejoin="round" stroke-dasharray="3 2"/>';
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" ${a} style="display:block;flex:none">${pole}${flag}</svg>`;
}
