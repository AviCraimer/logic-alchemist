/** Art for the Hermetic Seal tile on the bench: a glass jar with a red wax seal (see ../art/sealJar). */
import { sealJarSvg } from '../art/sealJar';

/** inline SVG markup from our own generator (never user input), the same way Art.tsx renders art */
export function SealTileArt({ size, disabled }: { size: number; disabled?: boolean }) {
  return <span className="art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: sealJarSvg(size, { disabled }) }} />;
}
