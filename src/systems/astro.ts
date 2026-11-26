/**
 * Minimal positional astronomy: RA/Dec (J2000) to altitude/azimuth for a place and time.
 * Precision is a fraction of a degree, plenty for drawing the sky.
 */

const D2R = Math.PI / 180;

export function julianDate(d: Date): number {
  return d.getTime() / 86400000 + 2440587.5;
}

/** Local sidereal time in degrees. lon is east-positive (Santa Cruz is negative). */
export function localSiderealDeg(jd: number, lon: number): number {
  const T = jd - 2451545.0;
  const gmst = 280.46061837 + 360.98564736629 * T;
  return (((gmst + lon) % 360) + 360) % 360;
}

/** Returns altitude and azimuth in degrees (azimuth from north through east). */
export function altAz(raDeg: number, decDeg: number, lat: number, lst: number): { alt: number; az: number } {
  const H = (lst - raDeg) * D2R;
  const la = lat * D2R;
  const de = decDeg * D2R;
  const sinAlt = Math.sin(la) * Math.sin(de) + Math.cos(la) * Math.cos(de) * Math.cos(H);
  const alt = Math.asin(sinAlt);
  const az = Math.atan2(-Math.sin(H) * Math.cos(de), Math.cos(la) * Math.sin(de) - Math.sin(la) * Math.cos(de) * Math.cos(H));
  return { alt: alt / D2R, az: (((az / D2R) % 360) + 360) % 360 };
}

/** Galactic (l, b) to equatorial J2000 RA/Dec, all in degrees. */
export function galacticToEquatorial(l: number, b: number): { ra: number; dec: number } {
  const aG = 192.85948 * D2R;
  const dG = 27.12825 * D2R;
  const lNCP = 122.93192 * D2R;
  const lr = l * D2R;
  const br = b * D2R;
  const sinDec = Math.sin(dG) * Math.sin(br) + Math.cos(dG) * Math.cos(br) * Math.cos(lNCP - lr);
  const dec = Math.asin(sinDec);
  const y = Math.cos(br) * Math.sin(lNCP - lr);
  const x = Math.cos(dG) * Math.sin(br) - Math.sin(dG) * Math.cos(br) * Math.cos(lNCP - lr);
  const ra = aG + Math.atan2(y, x);
  return { ra: (((ra / D2R) % 360) + 360) % 360, dec: dec / D2R };
}

/** B-V color index to an RGB tint. */
export function bvToColor(bv: number): number {
  const stops: Array<[number, [number, number, number]]> = [
    [-0.3, [155, 176, 255]],
    [0.0, [202, 215, 255]],
    [0.3, [248, 247, 255]],
    [0.6, [255, 244, 234]],
    [1.0, [255, 222, 180]],
    [1.5, [255, 196, 140]],
    [2.0, [255, 170, 110]],
  ];
  const v = Math.max(-0.3, Math.min(2.0, bv));
  for (let i = 0; i < stops.length - 1; i++) {
    const [a, ca] = stops[i];
    const [b, cb] = stops[i + 1];
    if (v >= a && v <= b) {
      const t = (v - a) / (b - a);
      const r = Math.round(ca[0] + (cb[0] - ca[0]) * t);
      const g = Math.round(ca[1] + (cb[1] - ca[1]) * t);
      const bl = Math.round(ca[2] + (cb[2] - ca[2]) * t);
      return (r << 16) | (g << 8) | bl;
    }
  }
  return 0xffffff;
}
