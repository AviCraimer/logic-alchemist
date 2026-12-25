/**
 * The settings gear (the level list). Line art in the weight of the Library and Courier icons: eight teeth and a hub,
 * drawn in the current text colour unless one is given.
 */
const f1 = (v: number) => (Math.round(v * 10) / 10).toString();

export function gearSvg(size = 22, color = 'currentColor'): string {
  const [c, R, r, hub] = [12, 9.6, 7.1, 2.9];
  const TEETH = 8;
  const step = (2 * Math.PI) / TEETH;
  // each tooth: up the flank, across the top, down the other flank, along the rim to the next
  const pt = (rad: number, a: number) => `${f1(c + rad * Math.cos(a))} ${f1(c + rad * Math.sin(a))}`;
  let d = '';
  for (let i = 0; i < TEETH; i++) {
    const a = i * step - Math.PI / 2;
    d += `${i ? 'L' : 'M'}${pt(r, a - step * 0.3)}L${pt(R, a - step * 0.17)}L${pt(R, a + step * 0.17)}L${pt(r, a + step * 0.3)}`;
  }
  return (
    `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true" focusable="false">` +
    `<path d="${d}Z"/><circle cx="${c}" cy="${c}" r="${hub}"/></svg>`
  );
}
