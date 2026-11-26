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

/** Low-precision Moon position (about 0.3 degrees). Returns RA/Dec in degrees and illuminated fraction. */
export function moonPosition(jd: number): { ra: number; dec: number; illum: number; waxing: boolean } {
  const T = (jd - 2451545.0) / 36525;
  const L = 218.316 + 481267.881 * T;
  const M = 134.963 + 477198.867 * T;
  const F = 93.272 + 483202.018 * T;
  const D = 297.850 + 445267.115 * T;
  const Ms = 357.529 + 35999.050 * T;
  const lon =
    L +
    6.289 * Math.sin(M * D2R) +
    1.274 * Math.sin((2 * D - M) * D2R) +
    0.658 * Math.sin(2 * D * D2R) +
    0.214 * Math.sin(2 * M * D2R) -
    0.186 * Math.sin(Ms * D2R);
  const lat = 5.128 * Math.sin(F * D2R);
  const eps = 23.439 * D2R;
  const l = lon * D2R;
  const b = lat * D2R;
  const ra = Math.atan2(Math.sin(l) * Math.cos(eps) - Math.tan(b) * Math.sin(eps), Math.cos(l));
  const dec = Math.asin(Math.sin(b) * Math.cos(eps) + Math.cos(b) * Math.sin(eps) * Math.sin(l));
  // Phase from elongation (approximate)
  const sunLon = 280.46 + 36000.77 * T + 1.915 * Math.sin(Ms * D2R);
  const elong = ((((lon - sunLon) % 360) + 360) % 360);
  const illum = (1 - Math.cos(elong * D2R)) / 2;
  return { ra: (((ra / D2R) % 360) + 360) % 360, dec: dec / D2R, illum, waxing: elong < 180 };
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
