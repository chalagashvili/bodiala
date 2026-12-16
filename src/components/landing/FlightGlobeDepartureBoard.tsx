import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { ArrowUpRight, Plane, Radio } from "lucide-react";
import type { AgencySettings, Tour } from "@/types/tour";
import { formatMoney, useClientPrefs } from "@/lib/clientStore";
import { t } from "@/lib/i18n";

interface FlightGlobeDepartureBoardProps {
  tours: Tour[];
  settings: AgencySettings;
}

const TBILISI_COORDS = { lat: 41.6692, lng: 44.9547 };

function latLngToVec3(lat: number, lng: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

export function FlightGlobeDepartureBoard({
  tours,
  settings,
}: FlightGlobeDepartureBoardProps) {
  const prefs = useClientPrefs();
  const copy = t(prefs.lang);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const [airportFilter, setAirportFilter] = useState<"ALL" | "TBS" | "KUT">("ALL");
  const [selectedTourId, setSelectedTourId] = useState<string>(
    tours[0]?.id || ""
  );
  const [webglFallback, setWebglFallback] = useState(false);

  const visibleTours = tours
    .filter((item) =>
      airportFilter === "ALL" ? true : item.departureAirports.includes(airportFilter)
    )
    .slice(0, 7);

  const activeTour =
    visibleTours.find((item) => item.id === selectedTourId) ||
    visibleTours[0] ||
    tours[0];

  const targetRotationRef = useRef<{ lat: number; lng: number }>({
    lat: activeTour?.lat ?? 41.9,
    lng: activeTour?.lng ?? 18.0,
  });

  useEffect(() => {
    if (activeTour) {
      targetRotationRef.current = { lat: activeTour.lat, lng: activeTour.lng };
    }
  }, [activeTour]);

  useEffect(() => {
    const container = canvasHostRef.current;
    if (!container || typeof window === "undefined") return;

    let renderer: THREE.WebGLRenderer | null = null;
    let rafId = 0;
    const width = container.clientWidth || 480;
    const height = container.clientHeight || 420;

    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setWebglFallback(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.15, 3.25);

    const globeGroup = new THREE.Group();
    scene.add(globeGroup);

    // Warm sunlit porcelain core sphere
    const sphereGeo = new THREE.SphereGeometry(1, 48, 48);
    const sphereMat = new THREE.MeshPhongMaterial({
      color: new THREE.Color("#FBF8F2"),
      emissive: new THREE.Color("#EFE5D4"),
      emissiveIntensity: 0.35,
      shininess: 22,
    });
    const sphereMesh = new THREE.Mesh(sphereGeo, sphereMat);
    globeGroup.add(sphereMesh);

    // Latitude / longitude architectural wireframe
    const wireGeo = new THREE.SphereGeometry(1.004, 24, 18);
    const wireMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#1C6DD0"),
      wireframe: true,
      transparent: true,
      opacity: 0.14,
    });
    const wireMesh = new THREE.Mesh(wireGeo, wireMat);
    globeGroup.add(wireMesh);

    // Georgia Hub beacon (TBS/KUT)
    const hubPos = latLngToVec3(TBILISI_COORDS.lat, TBILISI_COORDS.lng, 1.02);
    const hubGeo = new THREE.SphereGeometry(0.032, 16, 16);
    const hubMat = new THREE.MeshBasicMaterial({ color: new THREE.Color("#1A1816") });
    const hubMesh = new THREE.Mesh(hubGeo, hubMat);
    hubMesh.position.copy(hubPos);
    globeGroup.add(hubMesh);

    const disposableGeos: THREE.BufferGeometry[] = [sphereGeo, wireGeo, hubGeo];
    const disposableMats: THREE.Material[] = [sphereMat, wireMat, hubMat];

    // Curved flight arcs from Georgia to every tour destination
    const markerMeshes: Array<{ mesh: THREE.Mesh; id: string }> = [];
    for (const tour of tours.slice(0, 10)) {
      const destPos = latLngToVec3(tour.lat, tour.lng, 1.02);
      const mid = hubPos.clone().add(destPos).multiplyScalar(0.5);
      const dist = hubPos.distanceTo(destPos);
      mid.normalize().multiplyScalar(1.02 + Math.min(0.45, dist * 0.28));

      const curve = new THREE.QuadraticBezierCurve3(hubPos, mid, destPos);
      const arcGeo = new THREE.TubeGeometry(curve, 36, 0.006, 6, false);
      const isHighlight = tour.id === activeTour?.id;
      const arcMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(isHighlight ? "#DF5A38" : "#1C6DD0"),
        transparent: true,
        opacity: isHighlight ? 0.92 : 0.36,
      });
      globeGroup.add(new THREE.Mesh(arcGeo, arcMat));
      disposableGeos.push(arcGeo);
      disposableMats.push(arcMat);

      const dotGeo = new THREE.SphereGeometry(isHighlight ? 0.03 : 0.02, 12, 12);
      const dotMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(isHighlight ? "#DF5A38" : "#1C6DD0"),
      });
      const dotMesh = new THREE.Mesh(dotGeo, dotMat);
      dotMesh.position.copy(destPos);
      globeGroup.add(dotMesh);
      markerMeshes.push({ mesh: dotMesh, id: tour.id });
      disposableGeos.push(dotGeo);
      disposableMats.push(dotMat);
    }

    // Soft daylight illumination
    scene.add(new THREE.AmbientLight("#FFFDF8", 1.65));
    const dirLight = new THREE.DirectionalLight("#FFE6C7", 1.5);
    dirLight.position.set(3, 2, 4);
    scene.add(dirLight);

    // Drag interaction + smooth camera slew
    let isDragging = false;
    let prevX = 0;
    let prevY = 0;
    let dragOffsetY = 0;
    let dragOffsetX = 0;

    const dom = renderer.domElement;
    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      dragOffsetY += (e.clientX - prevX) * 0.006;
      dragOffsetX = Math.max(-0.5, Math.min(0.5, dragOffsetX + (e.clientY - prevY) * 0.005));
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onPointerUp = () => {
      isDragging = false;
    };

    dom.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    const onResize = () => {
      if (!container || !renderer) return;
      const w = container.clientWidth || 480;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    // Orient toward Europe/Mediterranean initially
    globeGroup.rotation.y = -2.25;
    globeGroup.rotation.x = 0.55;

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const tLat = targetRotationRef.current.lat;
      const tLng = targetRotationRef.current.lng;
      const midLng = (tLng + TBILISI_COORDS.lng) * 0.5;
      const desiredY = -((midLng + 90) * (Math.PI / 180)) + dragOffsetY;
      const desiredX = ((tLat + TBILISI_COORDS.lat) * 0.5 * (Math.PI / 180)) * 0.72 + dragOffsetX;

      globeGroup.rotation.y += (desiredY - globeGroup.rotation.y) * 0.045;
      globeGroup.rotation.x += (desiredX - globeGroup.rotation.x) * 0.045;
      if (!isDragging) {
        dragOffsetY += 0.0008;
      }

      renderer?.render(scene, camera);
    };
    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      dom.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("resize", onResize);
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
      renderer?.dispose();
    };
  }, [tours, activeTour?.id]);

  const rates = { eurRate: settings.eurRate, usdRate: settings.usdRate };

  return (
    <section className="py-20 sm:py-28 px-4">
      <div className="mx-auto max-w-[1380px]">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <span className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.18em] uppercase text-[#DF5A38]">
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              TBS · KUT FLIGHT TELEMETRY
            </span>
            <h2 className="mt-2 font-serif text-[clamp(2rem,3.8vw,3.4rem)] font-semibold tracking-tight text-[#1A1816]">
              {copy.globeTitle}
            </h2>
            <p className="mt-2 text-[15px] text-[#6B6258] max-w-2xl">
              {copy.globeSubtitle}
            </p>
          </div>

          {/* Departure Filter Pills */}
          <div className="inline-flex items-center gap-1 rounded-full bg-white p-1.5 border border-[#1A1816]/8 shadow-modern-card self-start">
            {(
              [
                { id: "ALL", label: prefs.lang === "ka" ? "ყველა აეროპორტი" : "All Departures" },
                { id: "TBS", label: prefs.lang === "ka" ? "თბილისი (TBS)" : "Tbilisi (TBS)" },
                { id: "KUT", label: prefs.lang === "ka" ? "ქუთაისი (KUT)" : "Kutaisi (KUT)" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setAirportFilter(opt.id)}
                className={`px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  airportFilter === opt.id
                    ? "bg-[#1A1816] text-white shadow-sm"
                    : "text-[#6B6258] hover:text-[#1A1816]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Main Split Layout: 3D Globe Left + Mechanical Solari Board Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* 3D WebGL Globe Panel */}
          <div className="lg:col-span-5 relative rounded-[32px] bg-white/92 backdrop-blur-xl border border-[#1A1816]/8 shadow-modern-dock overflow-hidden flex flex-col justify-between min-h-[430px]">
            <div className="flex items-center justify-between px-6 pt-5 pb-2 z-10">
              <span className="font-mono text-[11px] font-semibold text-[#6B6258] uppercase tracking-wider">
                DRAG TO ROTATE GLOBE
              </span>
              {activeTour && (
                <span className="rounded-full bg-[#F6F2EB] px-3 py-1 font-mono text-[11px] font-bold text-[#1A1816]">
                  {activeTour.flightInfo.outboundRoute}
                </span>
              )}
            </div>

            {!webglFallback ? (
              <div
                ref={canvasHostRef}
                className="w-full h-[310px] sm:h-[340px] cursor-grab active:cursor-grabbing"
              />
            ) : (
              <div className="w-full h-[310px] flex items-center justify-center p-6">
                <svg viewBox="0 0 360 220" className="w-full h-full">
                  <circle cx="180" cy="110" r="95" fill="#FBF8F2" stroke="#1C6DD0" strokeOpacity="0.25" />
                  <path d="M250,115 Q175,45 110,95" fill="none" stroke="#DF5A38" strokeWidth="2.2" strokeDasharray="4 4" />
                  <circle cx="250" cy="115" r="5" fill="#1A1816" />
                  <circle cx="110" cy="95" r="5" fill="#DF5A38" />
                </svg>
              </div>
            )}

            {activeTour && (
              <div className="mx-4 mb-4 rounded-2xl bg-[#F6F2EB]/90 border border-[#1A1816]/8 p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[#DF5A38] font-semibold">
                    {activeTour.flightInfo.airline} ·{" "}
                    {activeTour.flightInfo.direct ? "Direct Flight" : "1 Stop"}
                  </div>
                  <div className="font-serif text-xl font-semibold text-[#1A1816] truncate">
                    {prefs.lang === "ka" ? activeTour.titleKa : activeTour.titleEn}
                  </div>
                </div>
                <a
                  href={`/tours/${activeTour.slug}`}
                  className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-[#DF5A38] text-white px-4 py-2 text-xs font-semibold shadow-sm hover:bg-[#c84a29]"
                >
                  <span>{formatMoney(activeTour.pricePerPersonGel, prefs.currency, rates)}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>
            )}
          </div>

          {/* Solari Split-Flap Mechanical Departure Board */}
          <div className="lg:col-span-7 rounded-[32px] bg-[#1A1816] text-[#F6F2EB] p-5 sm:p-7 shadow-modern-dock flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-white/12 pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <Plane className="w-4 h-4 text-[#DF5A38]" />
                  <span className="font-mono text-xs font-semibold tracking-[0.2em] uppercase text-white/85">
                    BODIALA DEPARTURES · {airportFilter}
                  </span>
                </div>
                <span className="font-mono text-[11px] text-emerald-400">
                  ● LIVE AVAILABILITY
                </span>
              </div>

              <div className="grid grid-cols-12 px-3 pb-2 font-mono text-[10px] uppercase tracking-wider text-white/45">
                <div className="col-span-3">ROUTE</div>
                <div className="col-span-4">DESTINATION</div>
                <div className="col-span-2 hidden sm:block">STAY</div>
                <div className="col-span-5 sm:col-span-3 text-right">FARE</div>
              </div>

              <div className="space-y-2">
                {visibleTours.map((tour) => {
                  const isActive = activeTour?.id === tour.id;
                  return (
                    <button
                      key={`${tour.id}-${airportFilter}`}
                      type="button"
                      onClick={() => setSelectedTourId(tour.id)}
                      className={`animate-solari w-full grid grid-cols-12 items-center px-3 py-3 rounded-xl text-left transition-all cursor-pointer border ${
                        isActive
                          ? "bg-white/12 border-[#DF5A38]/70 shadow-[0_8px_24px_rgba(223,90,56,0.2)]"
                          : "bg-white/[0.04] border-white/[0.06] hover:bg-white/[0.08]"
                      }`}
                    >
                      <div className="col-span-3 font-mono text-xs font-semibold text-[#F6AC96] truncate">
                        {tour.flightInfo.outboundRoute}
                      </div>
                      <div className="col-span-4 pr-2 min-w-0">
                        <div className="text-sm font-semibold text-white truncate">
                          {prefs.lang === "ka"
                            ? tour.destinationCityKa
                            : tour.destinationCityEn}
                        </div>
                        <div className="font-mono text-[10px] text-white/55 truncate">
                          {tour.mealPlan} · Booking {tour.bookingRating.toFixed(1)}★
                        </div>
                      </div>
                      <div className="col-span-2 hidden sm:block font-mono text-xs text-white/75">
                        {tour.days}D / {tour.nights}N
                      </div>
                      <div className="col-span-5 sm:col-span-3 flex items-center justify-end gap-2">
                        <span className="font-mono text-sm font-bold text-white tabular-nums bg-black/40 px-2.5 py-1 rounded-md border border-white/10">
                          {formatMoney(tour.pricePerPersonGel, prefs.currency, rates)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-white/65">
              <span>
                {prefs.lang === "ka"
                  ? "დააწკაპუნე ნებისმიერ რეისზე გლობუსის გადასართავად"
                  : "Click any departure row to orient the 3D globe & inspect flight baggage"}
              </span>
              <a
                href="/explore"
                className="font-mono text-xs font-semibold text-[#F6AC96] hover:text-white inline-flex items-center gap-1"
              >
                <span>Open Full AI Explorer</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
