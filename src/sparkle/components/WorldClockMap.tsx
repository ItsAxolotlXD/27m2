import React, { useMemo, useState } from "react";
import {
  type WorldCityDef,
  computeSolarTerminatorSvgPath,
  formatWorldClockCity,
  projectLonLatToMap,
} from "../services/clockStorage";

interface WorldClockMapProps {
  cities: WorldCityDef[];
  displayDate: Date;
  localTimeZone: string;
  hourFormat: "12h" | "24h";
  isDark: boolean;
  onSelectCity?: (cityId: string) => void;
  selectedCityId?: string | null;
}

/**
 * Geographic [lon, lat] outlines of major landmasses projected through projectLonLatToMap()
 * so every IANA timezone pin lands at its true geographic position.
 */
const CONTINENT_POLYGONS: ReadonlyArray<ReadonlyArray<[number, number]>> = [
  // North America
  [
    [-168, 66],
    [-162, 71],
    [-141, 70],
    [-130, 70],
    [-115, 74],
    [-95, 74],
    [-82, 70],
    [-76, 62],
    [-66, 60],
    [-55, 52],
    [-60, 46],
    [-67, 45],
    [-70, 42],
    [-75, 38],
    [-80, 32],
    [-81, 25],
    [-83, 29],
    [-89, 30],
    [-97, 26],
    [-96, 19],
    [-90, 21],
    [-87, 21],
    [-84, 15],
    [-83, 10],
    [-78, 8],
    [-80, 9],
    [-85, 11],
    [-92, 14],
    [-105, 19],
    [-110, 24],
    [-114, 31],
    [-117, 32],
    [-122, 37],
    [-124, 42],
    [-124, 49],
    [-132, 55],
    [-140, 60],
    [-152, 60],
    [-162, 56],
    [-166, 60],
  ],
  // Greenland
  [
    [-56, 76],
    [-42, 82],
    [-20, 81],
    [-18, 74],
    [-25, 69],
    [-40, 63],
    [-45, 60],
    [-52, 64],
    [-55, 70],
  ],
  // Caribbean (Cuba / Hispaniola)
  [
    [-84, 22],
    [-75, 20],
    [-74, 21],
    [-81, 23],
  ],
  [
    [-74, 19],
    [-68, 18],
    [-69, 20],
    [-74, 20],
  ],
  // South America
  [
    [-78, 9],
    [-72, 12],
    [-62, 10],
    [-51, 2],
    [-49, 0],
    [-40, -3],
    [-35, -6],
    [-38, -14],
    [-40, -21],
    [-47, -25],
    [-52, -33],
    [-57, -37],
    [-64, -41],
    [-67, -48],
    [-69, -54],
    [-74, -52],
    [-75, -43],
    [-72, -33],
    [-71, -20],
    [-77, -12],
    [-81, -5],
    [-79, 2],
  ],
  // UK & Ireland
  [
    [-6, 58],
    [-2, 58],
    [1.6, 53],
    [1.4, 51],
    [-5.2, 50],
    [-4.8, 54],
    [-6.2, 56],
  ],
  [
    [-10, 54],
    [-6.5, 55],
    [-6.2, 52],
    [-9.8, 51.5],
  ],
  // Continental Europe & Scandinavia
  [
    [-9.5, 37],
    [-9, 43],
    [-2, 43.5],
    [-4, 48],
    [2, 51],
    [8, 54],
    [9, 57],
    [11, 58],
    [5, 61],
    [12, 66],
    [20, 70],
    [29, 71],
    [32, 69],
    [28, 65],
    [21, 61],
    [29, 60],
    [24, 57],
    [19, 54],
    [14, 54],
    [10, 54],
    [12, 45],
    [16, 41],
    [15, 38],
    [12, 42],
    [9, 44],
    [4, 43],
    [0, 39],
    [-5.5, 36],
  ],
  // Africa
  [
    [-6, 36],
    [10, 37],
    [12, 33],
    [22, 32],
    [32, 31],
    [35, 27],
    [40, 18],
    [43, 12],
    [51, 12],
    [47, 3],
    [40, -5],
    [40, -15],
    [35, -24],
    [28, -33],
    [18.5, -34.5],
    [15, -26],
    [12, -16],
    [12, -6],
    [9, 4],
    [2, 6],
    [-8, 5],
    [-16, 12],
    [-17, 16],
    [-16, 23],
    [-10, 31],
  ],
  // Madagascar
  [
    [49, -12],
    [50, -18],
    [47, -25],
    [44, -24],
    [45, -17],
  ],
  // Eurasia (Russia + Middle East + Asia)
  [
    [29, 60],
    [34, 68],
    [44, 67],
    [60, 70],
    [72, 72],
    [88, 74],
    [105, 77],
    [125, 73],
    [142, 72],
    [165, 69],
    [178, 66],
    [170, 61],
    [162, 55],
    [156, 51],
    [142, 54],
    [136, 46],
    [130, 42],
    [129, 35],
    [126, 37],
    [124, 40],
    [120, 38],
    [122, 31],
    [118, 24],
    [110, 20],
    [108, 17],
    [109, 12],
    [105, 9],
    [100, 13],
    [104, 2],
    [100, 5],
    [98, 12],
    [95, 16],
    [90, 22],
    [85, 19],
    [80, 12],
    [77, 8],
    [73, 19],
    [68, 24],
    [60, 25],
    [56, 26],
    [51, 26],
    [49, 29],
    [56, 22],
    [53, 16],
    [44, 13],
    [40, 20],
    [35, 31],
    [35, 37],
    [27, 37],
    [27, 41],
    [34, 42],
    [41, 42],
    [38, 45],
    [31, 46],
    [28, 41],
    [24, 38],
    [20, 40],
    [18, 44],
    [24, 55],
  ],
  // Japan
  [
    [130, 32],
    [134, 34],
    [139, 35],
    [141, 39],
    [145, 44],
    [141, 45],
    [139, 40],
    [136, 37],
    [131, 34],
  ],
  // Taiwan & Philippines
  [
    [120.2, 22],
    [121.9, 25],
    [121.4, 22.8],
  ],
  [
    [120, 18],
    [122, 16],
    [126, 8],
    [123, 6],
    [120, 14],
  ],
  // Indonesia / Borneo / Sumatra / Java
  [
    [95, 5],
    [101, 1],
    [105, -5],
    [102, -3],
    [97, 2],
  ],
  [
    [105, -6],
    [114, -8],
    [114, -7],
    [106, -6],
  ],
  [
    [109, 1],
    [117, 6],
    [118, 1],
    [115, -3],
    [110, -2],
  ],
  // New Guinea
  [
    [132, -2],
    [141, -3],
    [150, -9],
    [145, -8],
    [137, -5],
  ],
  // Australia
  [
    [114, -22],
    [122, -17],
    [130, -12],
    [136, -12],
    [137, -15],
    [142, -11],
    [146, -18],
    [153, -26],
    [151, -34],
    [147, -38],
    [140, -38],
    [135, -34],
    [129, -32],
    [122, -34],
    [115, -34],
    [114, -27],
  ],
  // New Zealand
  [
    [173, -35],
    [178, -38],
    [175, -42],
    [167, -46],
    [171, -43],
    [174, -39],
  ],
];

function buildContinentPath(points: ReadonlyArray<[number, number]>): string {
  return (
    points
      .map(([lon, lat], idx) => {
        const { x, y } = projectLonLatToMap(lon, lat, 1000, 420);
        return `${idx === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(" ") + " Z"
  );
}

export const WorldClockMap: React.FC<WorldClockMapProps> = ({
  cities,
  displayDate,
  localTimeZone,
  hourFormat,
  isDark,
  onSelectCity,
  selectedCityId,
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const continentPaths = useMemo(
    () => CONTINENT_POLYGONS.map((poly) => buildContinentPath(poly)),
    [],
  );

  const nightTerminatorPath = useMemo(
    () => computeSolarTerminatorSvgPath(displayDate, 1000, 420),
    [displayDate],
  );

  const pins = useMemo(
    () =>
      cities.map((city) => {
        const coords = projectLonLatToMap(city.lon, city.lat, 1000, 420);
        const info = formatWorldClockCity(city, displayDate, localTimeZone, hourFormat);
        return { city, coords, info };
      }),
    [cities, displayDate, localTimeZone, hourFormat],
  );

  return (
    <div
      className={`relative w-full overflow-hidden select-none ${
        isDark ? "bg-[#1f2228]/70" : "bg-[#f4f5f7]/80"
      }`}
    >
      <svg
        viewBox="0 0 1000 420"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-[215px] sm:h-[260px] md:h-[290px] block"
        role="img"
        aria-label="World clock map with daylight shading and city pins"
      >
        <defs>
          <filter id="clock_night_blur" x="-12%" y="-12%" width="124%" height="124%">
            <feGaussianBlur stdDeviation="20" />
          </filter>
          <radialGradient id="clock_map_vignette" cx="50%" cy="48%" r="60%">
            <stop offset="0%" stopColor="transparent" />
            <stop
              offset="100%"
              stopColor={isDark ? "rgba(18,20,24,0.35)" : "rgba(225,228,232,0.35)"}
            />
          </radialGradient>
        </defs>

        {/* Subtle Daylight Backdrop */}
        <rect x="0" y="0" width="1000" height="420" fill={isDark ? "#23262d" : "#f7f8fa"} />

        {/* Continents */}
        <g fill={isDark ? "#3c414d" : "#d4d6da"}>
          {continentPaths.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>

        {/* Soft Solar Night Terminator Overlay */}
        <g filter="url(#clock_night_blur)">
          <path
            d={nightTerminatorPath}
            fill={isDark ? "rgba(10, 12, 16, 0.56)" : "rgba(180, 184, 192, 0.38)"}
          />
        </g>

        <rect x="0" y="0" width="1000" height="420" fill="url(#clock_map_vignette)" />

        {/* City Map Pins matching Windows 11 Clock teardrop markers */}
        {pins.map(({ city, coords }) => {
          const isHovered = hoveredId === city.id;
          const isSelected = selectedCityId === city.id;
          const pinFill = isSelected
            ? isDark
              ? "#4cc2ff"
              : "#0067b8"
            : isDark
              ? "#e4e4e7"
              : "#52525b";
          const innerFill = isSelected ? "#ffffff" : isDark ? "#23262d" : "#ffffff";

          return (
            <g
              key={city.id}
              transform={`translate(${coords.x.toFixed(1)}, ${coords.y.toFixed(1)}) scale(${
                isHovered || isSelected ? 1.18 : 1
              })`}
              className="cursor-pointer transition-transform duration-150"
              onMouseEnter={() => setHoveredId(city.id)}
              onMouseLeave={() => setHoveredId((prev) => (prev === city.id ? null : prev))}
              onClick={() => onSelectCity?.(city.id)}
            >
              {/* Invisible generous hit target */}
              <circle cx="0" cy="-10" r="16" fill="transparent" />
              {/* Teardrop pin silhouette */}
              <path
                d="M0 0 C-4.8 -5.8 -7.8 -9.6 -7.8 -13.6 A7.8 7.8 0 1 1 7.8 -13.6 C7.8 -9.6 4.8 -5.8 0 0 Z"
                fill={pinFill}
                stroke={isDark ? "rgba(0,0,0,0.45)" : "rgba(255,255,255,0.75)"}
                strokeWidth="1"
              />
              <circle cx="0" cy="-13.6" r="2.7" fill={innerFill} />
            </g>
          );
        })}
      </svg>

      {/* Hover Tooltip Card */}
      {hoveredId &&
        (() => {
          const active = pins.find((p) => p.city.id === hoveredId);
          if (!active) return null;
          const leftPct = Math.max(10, Math.min(90, (active.coords.x / 1000) * 100));
          const topPct = Math.max(16, Math.min(82, (active.coords.y / 420) * 100 - 11));
          return (
            <div
              style={{ left: `${leftPct}%`, top: `${topPct}%` }}
              className={`pointer-events-none absolute -translate-x-1/2 -translate-y-full z-20 px-2.5 py-1.5 rounded-[6px] text-[11.5px] shadow-lg border whitespace-nowrap ${
                isDark
                  ? "bg-[#2c3038]/95 border-white/10 text-white"
                  : "bg-white/95 border-black/10 text-[#18181b]"
              }`}
            >
              <div className="font-semibold leading-tight">{active.city.name}</div>
              <div className="text-[11px] opacity-80 tabular-nums">
                {active.info.timeMain} {active.info.meridiem} · {active.info.dateText}
              </div>
            </div>
          );
        })()}
    </div>
  );
};
