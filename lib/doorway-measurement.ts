export type WorldPoint = [number, number, number];

const MIN_DOORWAY_WIDTH_CM = 40;
const MAX_DOORWAY_WIDTH_CM = 300;

export function averagePoint(points: WorldPoint[]): WorldPoint | null {
  if (!points.length) return null;

  const total = points.reduce<WorldPoint>(
    (sum, point) => [sum[0] + point[0], sum[1] + point[1], sum[2] + point[2]],
    [0, 0, 0],
  );

  return total.map((value) => value / points.length) as WorldPoint;
}

export function medianPoint(points: WorldPoint[]): WorldPoint | null {
  if (!points.length) return null;

  const middle = Math.floor(points.length / 2);
  return [0, 1, 2].map((axis) => {
    const values = points.map((point) => point[axis]).sort((a, b) => a - b);
    return values.length % 2 ? values[middle] : (values[middle - 1] + values[middle]) / 2;
  }) as WorldPoint;
}

export function filterPointOutliers(points: WorldPoint[], radiusMetres: number): WorldPoint[] {
  const centre = medianPoint(points);
  if (!centre) return [];

  return points.filter(
    (point) =>
      Math.hypot(point[0] - centre[0], point[1] - centre[1], point[2] - centre[2]) <= radiusMetres,
  );
}

export function horizontalDistanceCm(first: WorldPoint, second: WorldPoint, scale = 1): number {
  // AR's Y axis is vertical. Ignoring it avoids measuring a diagonal when the
  // two doorway edges are captured at slightly different heights.
  const metres = Math.hypot(second[0] - first[0], second[2] - first[2]);
  return Math.round(metres * scale * 100);
}

export function distanceCm(first: WorldPoint, second: WorldPoint): number {
  return Math.round(
    Math.hypot(second[0] - first[0], second[1] - first[1], second[2] - first[2]) * 100,
  );
}

/** Evenly spaced points from `start` to `end`, for drawing a dotted line. */
export function dotsBetween(
  start: WorldPoint,
  end: WorldPoint,
  spacingMetres: number,
  max: number,
) {
  const length = Math.hypot(end[0] - start[0], end[1] - start[1], end[2] - start[2]);
  const count = Math.min(max, Math.floor(length / spacingMetres));
  return Array.from({ length: count }, (_, index) => {
    const t = (index + 1) / (count + 1);
    return [0, 1, 2].map((axis) => start[axis] + (end[axis] - start[axis]) * t) as WorldPoint;
  });
}

export function pointSpread(points: WorldPoint[]): number {
  const centre = averagePoint(points);
  if (!centre) return Number.POSITIVE_INFINITY;

  return Math.max(
    ...points.map((point) =>
      Math.hypot(point[0] - centre[0], point[1] - centre[1], point[2] - centre[2]),
    ),
  );
}

export function isSensibleDoorwayWidth(widthCm: number): boolean {
  return widthCm >= MIN_DOORWAY_WIDTH_CM && widthCm <= MAX_DOORWAY_WIDTH_CM;
}
