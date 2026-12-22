// All distances in metres. The baked soil atlas covers the original 512 m.
export const half = 288,
	span = half * 2,
	side = span + 1;
export const limit = 275,
	walkLimit = limit - 1;
export const soilHalf = 256;
export const atlasPercent = (coordinate: number) =>
	50 + (coordinate * 50) / limit;
