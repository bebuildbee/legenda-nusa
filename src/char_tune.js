// Adjustments made in the Character Studio (charstudio.html). m / f: body, face, hair and outfit parts for men and
// women (1 = as designed, numbers multiply; "...Y" values move things, in metres); fit: how each painted outfit sits.
export const CHAR_TUNE = { m: {}, f: {}, fit: {} };
export const tune = (g, k, d = 1) => CHAR_TUNE[g]?.[k] ?? d;
export const fitTune = (job, k, d = 1) => CHAR_TUNE.fit[job]?.[k] ?? d;
