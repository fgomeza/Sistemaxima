import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';

// Source of every app icon. Swap in a bigger PNG (or an SVG) here: the current logo is 82×77 px,
// so the large icons look soft.
const LOGO = path.join(process.cwd(), 'public', 'LimpiezaMaximaLogo-small.png');
const LOGO_RATIO = 82 / 77;

/** The logo centered on white at 60 % of the square, inside the maskable safe zone. */
export async function appIcon(size: number): Promise<ImageResponse> {
  const logo = `data:image/png;base64,${(await readFile(LOGO)).toString('base64')}`;
  const height = Math.round(size * 0.6);
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#ffffff' }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders plain <img>. */}
        <img src={logo} width={Math.round(height * LOGO_RATIO)} height={height} alt="" />
      </div>
    ),
    { width: size, height: size },
  );
}
