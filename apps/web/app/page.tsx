"use client";

import { useMemo, useState } from "react";
import { MapContainer, Marker, Polyline, Popup, TileLayer } from "react-leaflet";
import L from "leaflet";

const defaultPayload = {
  visits: [
    {
      id: "visit-1",
      patient_name: "Alex Martin",
      address: "12 Rue de Rivoli, Paris",
      latitude: 48.8556,
      longitude: 2.3609,
      service_minutes: 60,
      time_window: "morning"
    },
    {
      id: "visit-2",
      patient_name: "Sam Lee",
      address: "5 Avenue Anatole, Paris",
      latitude: 48.8584,
      longitude: 2.2945,
      service_minutes: 45,
      time_window: "fixed",
      window_start: 14 * 60,
      window_end: 15 * 60
    }
  ]
};

type RoutePoint = { id: string; label: string; lat: number; lng: number };

export default function HomePage() {
  const [payload, setPayload] = useState(
    JSON.stringify(defaultPayload, null, 2)
  );
  const [result, setResult] = useState<string>("");
  const [routeData, setRouteData] = useState<RoutePoint[]>([]);
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState(false);

  const apiBaseUrl =
    process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setResult("");
    setRouteData([]);

    let parsedPayload: unknown;
    try {
      parsedPayload = JSON.parse(payload);
    } catch {
      setError("Payload must be valid JSON.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${apiBaseUrl}/optimize`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsedPayload)
      });
      const body = await response.json();
      if (!response.ok) {
        setError(body.detail ?? "Optimization failed.");
      } else {
        setResult(JSON.stringify(body, null, 2));
        const points = (body.routes?.[0]?.stops ?? []).map(
          (stop: any): RoutePoint | null => {
            const visit = stop.visit ?? stop;
            const lat = visit.latitude ?? visit.lat;
            const lng = visit.longitude ?? visit.lng;
            if (typeof lat !== "number" || typeof lng !== "number") {
              return null;
            }
            return {
              id: visit.id ?? "unknown",
              label: visit.patient_name ?? "Visit",
              lat,
              lng
            };
          }
        );
        const filteredPoints = points.filter(
          (point): point is RoutePoint => Boolean(point)
        );
        setRouteData(filteredPoints);
      }
    } catch (requestError) {
      setError("Unable to reach the API. Check the backend server.");
    } finally {
      setLoading(false);
    }
  };

  const mapCenter = useMemo(() => {
    if (routeData.length > 0) {
      return [routeData[0].lat, routeData[0].lng] as [number, number];
    }
    return [48.8566, 2.3522] as [number, number];
  }, [routeData]);

  const polyline = routeData.map((point) => [point.lat, point.lng]) as [
    number,
    number
  ][];

  return (
    <section className="stack">
      <div>
        <p className="eyebrow">Operations Console</p>
        <h1>Nurse Automation Planner</h1>
        <p className="subtitle">
          Paste visit data, optimize schedules, and inspect the planned routes.
        </p>
      </div>
      <form className="panel stack" onSubmit={handleSubmit}>
        <div className="stack-sm">
          <label htmlFor="payload">Optimization payload (JSON)</label>
          <textarea
            id="payload"
            name="payload"
            value={payload}
            onChange={(event) => setPayload(event.target.value)}
            rows={14}
          />
        </div>
        <button type="submit" disabled={loading}>
          {loading ? "Optimizing..." : "Run optimization"}
        </button>
        {error ? <p className="error">{error}</p> : null}
        {result ? (
          <div className="result">
            <h2>Optimization result</h2>
            <pre>{result}</pre>
          </div>
        ) : null}
      </form>
      <div className="panel stack">
        <h2>Route map</h2>
        <div className="map">
          <MapContainer center={mapCenter} zoom={12} scrollWheelZoom={false}>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {routeData.map((point) => (
              <Marker
                key={point.id}
                position={[point.lat, point.lng]}
              >
                <Popup>{point.label}</Popup>
              </Marker>
            ))}
            {polyline.length > 1 ? (
              <Polyline positions={polyline} color="#3f5efb" />
            ) : null}
          </MapContainer>
        </div>
        {routeData.length === 0 ? (
          <p className="muted">Add coordinates to see the route map.</p>
        ) : null}
      </div>
      <div className="panel">
        <h2>API connection</h2>
        <p>
          Backend target: <strong>{apiBaseUrl}</strong>. Set
          <code>NEXT_PUBLIC_API_BASE_URL</code> to point to another server.
        </p>
      </div>
    </section>
  );
}

L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png"
});
