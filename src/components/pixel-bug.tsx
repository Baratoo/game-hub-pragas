// Cada "#" é um pixel aceso do desenho.
const ROWS = [
  "...#.....#...",
  "....#...#....",
  "....#####....",
  "#..#.###.#..#",
  ".#.#######.#.",
  "..####.####..",
  "...###.###...",
  "######.######",
  "...###.###...",
  "..####.####..",
  ".#..##.##..#.",
  "#...........#",
];

const PIXELS = ROWS.flatMap((row, y) =>
  [...row].flatMap((cell, x) => (cell === "#" ? [{ x, y }] : [])),
);

/** Uma "praga" (besouro) em pixel art. É decorativa, por isso fica oculta para leitores de tela. */
export function PixelBug({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${ROWS[0].length} ${ROWS.length}`}
      shapeRendering="crispEdges"
      fill="currentColor"
      className={className}
    >
      {PIXELS.map(({ x, y }) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} />
      ))}
    </svg>
  );
}
