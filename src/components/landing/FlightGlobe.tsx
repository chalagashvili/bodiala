import { useEffect, useRef, useState, useId } from "react";
import { geoDistance, geoGraticule10, geoInterpolate, geoOrthographic, geoPath } from "d3-geo";
import { feature, mesh } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import atlas from "world-atlas/countries-110m.json";
import { LocateFixed, MoveHorizontal, Plane } from "lucide-react";
import { useClientPrefs } from "@/lib/clientStore";
import type { PublicTour as Tour, DepartureAirport } from "@/types/tour";
type Point = [number, number];
const hubs: Record<DepartureAirport, Point> = { KUT: [42.4826, 42.1767], TBS: [44.9547, 41.6692] };
const world = atlas as unknown as Topology<{
  land: GeometryCollection<{}>;
  countries: GeometryCollection<{}>;
}>;
const land = feature(world, world.objects.land);
const borders = mesh(world, world.objects.countries, (a, b) => a !== b);
const grid = geoGraticule10();
const radius = 231;
const projection = (center: Point) =>
  geoOrthographic().scale(radius).translate([240, 240]).rotate([-center[0], -center[1]]).precision(0.45);
const limit = (lat: number) => Math.max(-85, Math.min(85, lat));
const wrap = (lon: number) => ((((lon + 180) % 360) + 360) % 360) - 180;

export default function Globe({
  tour,
  airport,
  selection,
}: {
  tour: Tour;
  airport: DepartureAirport;
  selection: number;
}) {
  const { lang } = useClientPrefs();
  const ka = lang === "ka";
  const uid = useId().replace(/:/g, "");
  const start = hubs[airport];
  const valid =
    Number.isFinite(tour.lng) &&
    Math.abs(tour.lng) <= 180 &&
    Number.isFinite(tour.lat) &&
    Math.abs(tour.lat) <= 90 &&
    !!(tour.lng || tour.lat);
  const end: Point = valid ? [tour.lng, tour.lat] : start;
  const center = geoInterpolate(start, end)(0.5);
  const svg = useRef<SVGSVGElement>(null);
  const current = useRef(center);
  const drag = useRef<{ x: number; y: number; center: Point; pointer: number } | null>(null);
  const frame = useRef(0);
  const [reset, setReset] = useState(0);
  const paths = useRef<{ grid: string; land: string; borders: string } | null>(null);
  if (!paths.current) {
    const path = geoPath(projection(center));
    paths.current = { grid: path(grid)!, land: path(land)!, borders: path(borders)! };
  }

  // Project only while moving. The static SVG remains visible without WebGL or a running animation loop.
  function draw(at: Point) {
    const el = svg.current;
    if (!el) return;
    current.current = at;
    const project = projection(at);
    const path = geoPath(project);
    for (const [name, shape] of [
      ["grid", grid],
      ["land", land],
      ["borders", borders],
    ] as const)
      el.querySelector(`[data-geo="${name}"]`)?.setAttribute("d", path(shape) || "");
    const route = el.querySelector<SVGGElement>("[data-route]")!;
    const visible = valid && [start, end].every((p) => geoDistance(at, p) < Math.PI / 2);
    route.style.visibility = visible ? "visible" : "hidden";
    if (!visible) return;
    const [ax, ay] = project(start)!;
    const [bx, by] = project(end)!;
    const cx = (ax + bx) / 2,
      cy = (ay + by) / 2 - Math.min(70, Math.hypot(ax - bx, ay - by) * 0.44);
    const line = route.querySelector("path")!;
    line.setAttribute("d", `M${ax} ${ay} Q${cx} ${cy} ${bx} ${by}`);
    route.querySelector("[data-start]")!.setAttribute("transform", `translate(${ax} ${ay})`);
    route.querySelector("[data-end]")!.setAttribute("transform", `translate(${bx} ${by})`);
    route
      .querySelector("[data-plane]")!
      .setAttribute(
        "transform",
        `translate(${cx} ${(ay + 2 * cy + by) / 4}) rotate(${(Math.atan2(by - ay, bx - ax) * 180) / Math.PI + 45})`,
      );
  }

  useEffect(() => {
    drag.current = null;
    const from = current.current;
    const delta = wrap(center[0] - from[0]);
    const startTime = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - startTime) / 480));
      const s = 1 - Math.pow(1 - p, 3);
      draw([wrap(from[0] + delta * s), from[1] + (center[1] - from[1]) * s]);
      if (p < 1) frame.current = requestAnimationFrame(tick);
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || geoDistance(from, center) < 0.001)
      draw(center);
    else frame.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame.current);
  }, [tour.id, tour.lat, tour.lng, airport, selection, reset]);

  const label = ka
    ? "გლობუსის მოსაბრუნებლად გადაათრიე ან გამოიყენე ისრები"
    : "Drag or use the arrow keys to rotate the globe";
  return (
    <div className="globe">
      <svg
        className="planet"
        ref={svg}
        viewBox="0 0 480 480"
        tabIndex={0}
        role="img"
        aria-label={label}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          cancelAnimationFrame(frame.current);
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { x: e.clientX, y: e.clientY, center: current.current, pointer: e.pointerId };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || d.pointer !== e.pointerId) return;
          const factor = 150 / e.currentTarget.getBoundingClientRect().width;
          const target: Point = [
            wrap(d.center[0] - (e.clientX - d.x) * factor),
            limit(d.center[1] + (e.clientY - d.y) * factor),
          ];
          cancelAnimationFrame(frame.current);
          frame.current = requestAnimationFrame(() => draw(target));
        }}
        onLostPointerCapture={() => {
          drag.current = null;
        }}
        onKeyDown={(e) => {
          if (e.key === "Home") {
            e.preventDefault();
            setReset((x) => x + 1);
            return;
          }
          if (!["ArrowUp", "ArrowLeft", "ArrowDown", "ArrowRight"].includes(e.key)) return;
          e.preventDefault();
          cancelAnimationFrame(frame.current);
          const [lon, lat] = current.current;
          draw([
            wrap(lon + (e.key === "ArrowLeft" ? 10 : e.key === "ArrowRight" ? -10 : 0)),
            limit(lat + (e.key === "ArrowUp" ? -10 : e.key === "ArrowDown" ? 10 : 0)),
          ]);
        }}
      >
        <defs>
          <radialGradient id={uid + "sea"} cx=".35" cy=".27" r=".72">
            <stop stopColor="#b4e5ea" />
            <stop offset="1" stopColor="#469eb5" />
          </radialGradient>
          <radialGradient id={uid + "shade"} cx=".47" cy=".44" r=".57">
            <stop offset=".6" stopColor="#153a51" stopOpacity="0" />
            <stop offset=".95" stopColor="#154f66" stopOpacity=".19" />
            <stop offset="1" stopColor="#164458" stopOpacity=".4" />
          </radialGradient>
        </defs>
        <circle cx="240" cy="240" r={radius} fill={`url(#${uid}sea)`} />
        <path
          data-geo="grid"
          d={paths.current.grid}
          fill="none"
          stroke="#fff"
          strokeOpacity=".42"
          strokeWidth=".7"
        />
        <path data-geo="land" d={paths.current.land} fill="#fff9e6" stroke="#f6f1da" strokeWidth=".65" />
        <path data-geo="borders" d={paths.current.borders} fill="none" stroke="#a4b0a6" strokeWidth=".7" />
        <circle cx="240" cy="240" r={radius} fill={`url(#${uid}shade)`} />
        <g data-route="" visibility="hidden" strokeLinejoin="round">
          <path fill="none" stroke="var(--color-accent)" strokeWidth="3" />
          <g data-start="">
            <circle r="6" fill="var(--color-ink)" stroke="white" strokeWidth="2" />
            <text
              x="10"
              y="5"
              fontWeight="800"
              fontSize="15"
              fill="var(--color-ink)"
              stroke="white"
              strokeWidth="4"
              paintOrder="stroke"
            >
              {airport}
            </text>
          </g>
          <g data-end="">
            <circle r="12" fill="var(--color-accent)" opacity=".22" />
            <circle r="6" fill="var(--color-accent)" stroke="white" strokeWidth="2" />
          </g>
          <g data-plane="">
            <Plane
              x="-12"
              y="-12"
              size={24}
              color="var(--color-accent)"
              fill="currentColor"
              style={{ color: "var(--color-accent)" }}
            />
          </g>
        </g>
      </svg>
      <div className="globe-tools">
        <MoveHorizontal size={18} />
        {!valid
          ? ka
            ? "კოორდინატები უცნობია"
            : "Coordinates unavailable"
          : ka
            ? "გადაათრიე და მოაბრუნე"
            : "Drag to rotate"}
        <button
          className="icon-btn"
          aria-label={ka ? "მარშრუტზე დაბრუნება" : "Recenter route"}
          onClick={() => setReset((n) => n + 1)}
        >
          <LocateFixed size={20} />
        </button>
      </div>
    </div>
  );
}
