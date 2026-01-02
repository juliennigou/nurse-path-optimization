"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";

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
    },
    {
      id: "visit-3",
      patient_name: "Jamie Dubois",
      address: "10 Boulevard Haussmann, Paris",
      latitude: 48.8738,
      longitude: 2.3318,
      service_minutes: 30,
      time_window: "afternoon"
    }
  ]
};

type RoutePoint = {
  id: string;
  label: string;
  lat: number;
  lng: number;
  order: number;
  timeLabel: string;
  travelMinutesFromPrevious: number | null;
};

const RouteMap = dynamic(() => import("./components/route-map"), {
  ssr: false
});

export default function HomePage() {
  const [payload, setPayload] = useState(
    JSON.stringify(defaultPayload, null, 2)
  );
  const [result, setResult] = useState<string>("");
  const [debug, setDebug] = useState<string>("");
  const [routeData, setRouteData] = useState<RoutePoint[]>([]);
  const [routePath, setRoutePath] = useState<[number, number][]>([]);
  const [routeError, setRouteError] = useState<string>("");
  const [trafficStatus, setTrafficStatus] = useState<string>("");
  const [trafficProvider, setTrafficProvider] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState(false);

  const apiBaseUrl =
    process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setResult("");
    setDebug("");
    setRouteData([]);
    setRoutePath([]);
    setRouteError("");
    setTrafficStatus("");
    setTrafficProvider("");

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
        setDebug(JSON.stringify({ optimize: body }, null, 2));
        setTrafficStatus(body.traffic_status ?? "");
        setTrafficProvider(body.traffic_provider ?? "");
        const points = (body.routes?.[0]?.stops ?? []).map(
          (stop: any, index: number): RoutePoint | null => {
            const visit = stop.visit ?? stop;
            const lat = visit.latitude ?? visit.lat;
            const lng = visit.longitude ?? visit.lng;
            if (typeof lat !== "number" || typeof lng !== "number") {
              return null;
            }
            const startMinute =
              typeof stop.start_minute === "number" ? stop.start_minute : null;
            const timeLabel =
              startMinute !== null
                ? formatMinute(startMinute)
                : "Time TBD";
            const travelMinutesFromPrevious =
              typeof stop.travel_minutes_from_previous === "number"
                ? stop.travel_minutes_from_previous
                : null;
            return {
              id: visit.id ?? "unknown",
              label: visit.patient_name ?? "Visit",
              lat,
              lng,
              order: index + 1,
              timeLabel,
              travelMinutesFromPrevious
            };
          }
        );
        const filteredPoints = points.filter(
          (point): point is RoutePoint => Boolean(point)
        );
        setRouteData(filteredPoints);
        if (filteredPoints.length > 1) {
          try {
            const routeResponse = await fetch(`${apiBaseUrl}/route`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                coordinates: filteredPoints.map((point) => ({
                  latitude: point.lat,
                  longitude: point.lng
                }))
              })
            });
            const routeBody = await routeResponse.json();
            setDebug((prev) => {
              if (!prev) {
                return JSON.stringify({ route: routeBody }, null, 2);
              }
              try {
                const parsed = JSON.parse(prev);
                return JSON.stringify({ ...parsed, route: routeBody }, null, 2);
              } catch {
                return JSON.stringify({ route: routeBody }, null, 2);
              }
            });
            if (routeResponse.ok) {
              if (Array.isArray(routeBody.path)) {
                setRoutePath(routeBody.path);
              }
            } else {
              setRouteError(routeBody.detail ?? "Routing provider unavailable.");
            }
          } catch {
            setRoutePath([]);
            setRouteError("Routing provider unavailable.");
          }
        }
      }
    } catch (requestError) {
      setError("Unable to reach the API. Check the backend server.");
    } finally {
      setLoading(false);
    }
  };

  const mapCenter = useMemo(() => {
    if (routeData.length > 0) {
      const averageLat =
        routeData.reduce((sum, point) => sum + point.lat, 0) / routeData.length;
      const averageLng =
        routeData.reduce((sum, point) => sum + point.lng, 0) / routeData.length;
      return [averageLat, averageLng] as [number, number];
    }
    return [48.8566, 2.3522] as [number, number];
  }, [routeData]);


  const fallbackPolyline = routeData.map((point) => [point.lat, point.lng]) as [
    number,
    number
  ][];
  const polyline = routePath.length > 0 ? routePath : fallbackPolyline;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div>
            <p className="eyebrow">Nurse Ops</p>
            <h2>Create a nursing route</h2>
          </div>
          <span className="badge">Draft</span>
        </div>
        <div className="card stack-sm">
          <h3>Patient details</h3>
          <div className="field">
            <label htmlFor="patient-name">Patient name</label>
            <input id="patient-name" placeholder="e.g., Alex Martin" />
          </div>
          <div className="field">
            <label htmlFor="patient-address">Address</label>
            <input id="patient-address" placeholder="12 Rue de Rivoli, Paris" />
          </div>
          <div className="field-row">
            <div className="field">
              <label htmlFor="patient-lat">Latitude</label>
              <input id="patient-lat" placeholder="48.8556" />
            </div>
            <div className="field">
              <label htmlFor="patient-lng">Longitude</label>
              <input id="patient-lng" placeholder="2.3609" />
            </div>
          </div>
          <div className="field-row">
            <div className="field">
              <label htmlFor="patient-service">Service (min)</label>
              <input id="patient-service" placeholder="45" />
            </div>
            <div className="field">
              <label htmlFor="patient-window">Time window</label>
              <select id="patient-window" defaultValue="morning">
                <option value="morning">Morning</option>
                <option value="afternoon">Afternoon</option>
                <option value="fixed">Fixed</option>
              </select>
            </div>
          </div>
          <button className="btn-outline" type="button">
            Add patient
          </button>
        </div>
        <div className="card stack-sm">
          <h3>Route actions</h3>
          <button type="button">Run optimization</button>
          <button className="btn-outline" type="button">
            Save draft
          </button>
        </div>
        <p className="muted">
          Sidebar will evolve with nurse availability, priorities, and shift
          settings.
        </p>
      </aside>
      <main className="main-content stack">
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
            <RouteMap center={mapCenter} points={routeData} polyline={polyline} />
          </div>
          {trafficStatus ? (
            <p className="muted">
              Traffic: {trafficStatus}
              {trafficProvider ? ` (${trafficProvider})` : ""}
            </p>
          ) : null}
          {routeData.length === 0 ? (
            <p className="muted">Add coordinates to see the route map.</p>
          ) : null}
          {routeError ? <p className="error">{routeError}</p> : null}
          {routeData.length > 0 ? (
            <ol className="route-list">
              {routeData.map((point) => (
                <li key={point.id}>
                  <div className="route-row">
                    <span className="route-order">{point.order}</span>
                    <div>
                      <div className="route-name">{point.label}</div>
                      <div className="route-meta">ETA {point.timeLabel}</div>
                    </div>
                  </div>
                  {point.travelMinutesFromPrevious != null ? (
                    <span className="badge badge-secondary">
                      {point.travelMinutesFromPrevious} min drive
                    </span>
                  ) : null}
                </li>
              ))}
            </ol>
          ) : null}
        </div>
        <div className="panel">
          <h2>API connection</h2>
          <p>
            Backend target: <strong>{apiBaseUrl}</strong>. Set
            <code>NEXT_PUBLIC_API_BASE_URL</code> to point to another server.
          </p>
          <p className="muted">
            Set <code>TRAFFIC_PROVIDER</code> (tomtom | google) and
            <code>TRAFFIC_API_KEY</code> in the backend to enable traffic-aware
            travel times.
          </p>
        </div>
        <div className="panel stack">
          <h2>Debug details</h2>
          {debug ? (
            <pre>{debug}</pre>
          ) : (
            <p className="muted">Run optimization to see debug output.</p>
          )}
        </div>
      </main>
    </div>
  );
}

function formatMinute(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}
