"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";

const defaultPayload = {
    visits: [
      {
        "id": "visit-1",
        "patient_name": "Camille Bernard",
        "address": "3 Rue de l'Aiguillonne, 33680 Lacanau (Lacanau-Ville)",
        "latitude": 44.97879,
        "longitude": -1.07362,
        "service_minutes": 45,
        "time_window": "morning"
      },
      {
        "id": "visit-2",
        "patient_name": "Nicolas Moreau",
        "address": "27 Avenue de la Libération, 33680 Lacanau (Lacanau-Ville)",
        "latitude": 44.9781182,
        "longitude": -1.0765063,
        "service_minutes": 60,
        "time_window": "fixed",
        "window_start": 600,
        "window_end": 660
      },
      {
        "id": "visit-3",
        "patient_name": "Sarah Lemoine",
        "address": "11 Avenue de la Libération, 33680 Lacanau (Lacanau-Ville)",
        "latitude": 44.9784091,
        "longitude": -1.0785704,
        "service_minutes": 30,
        "time_window": "fixed",
        "window_start": 540,
        "window_end": 570
      },
      {
        "id": "visit-4",
        "patient_name": "Julien Faure",
        "address": "31 Avenue de la Libération, 33680 Lacanau (Lacanau-Ville)",
        "latitude": 44.983333,
        "longitude": -1.079,
        "service_minutes": 50,
        "time_window": "afternoon"
      },
      {
        "id": "visit-5",
        "patient_name": "Manon Dubreuil",
        "address": "Gare de Lacanau-ville, 33680 Lacanau (Lacanau-Ville)",
        "latitude": 44.977991,
        "longitude": -1.080938,
        "service_minutes": 40,
        "time_window": "morning"
      },
      {
        "id": "visit-6",
        "patient_name": "Thomas Girard",
        "address": "2 Place de l'Europe, 33680 Lacanau-Océan",
        "latitude": 45.001393,
        "longitude": -1.196312,
        "service_minutes": 45,
        "time_window": "fixed",
        "window_start": 780,
        "window_end": 825
      },
      {
        "id": "visit-7",
        "patient_name": "Lina Rousseau",
        "address": "15 Avenue de l'Europe, 33680 Lacanau-Océan",
        "latitude": 45.0018866,
        "longitude": -1.1956574,
        "service_minutes": 30,
        "time_window": "morning"
      },
      {
        "id": "visit-8",
        "patient_name": "Paul Nguyen",
        "address": "4 Avenue du Cantabria, 33680 Lacanau-Océan",
        "latitude": 45.0075708,
        "longitude": -1.1949723,
        "service_minutes": 60,
        "time_window": "afternoon"
      },
      {
        "id": "visit-9",
        "patient_name": "Chloé Perez",
        "address": "Plage Centrale, 33680 Lacanau-Océan",
        "latitude": 45.0015304,
        "longitude": -1.2024846,
        "service_minutes": 30,
        "time_window": "fixed",
        "window_start": 900,
        "window_end": 930
      },
      {
        "id": "visit-10",
        "patient_name": "Antoine Marchand",
        "address": "Allée de Sauviels (Le Huga), 33680 Lacanau",
        "latitude": 45.0086971,
        "longitude": -1.166918,
        "service_minutes": 75,
        "time_window": "afternoon"
      },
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
  const [sidebarWindow, setSidebarWindow] = useState("morning");
  const [activeTab, setActiveTab] = useState("map");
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
              <label htmlFor="patient-service">Service (min)</label>
              <input id="patient-service" placeholder="45" />
            </div>
            <div className="field">
              <label htmlFor="patient-window">Time window</label>
              <select
                id="patient-window"
                value={sidebarWindow}
                onChange={(event) => setSidebarWindow(event.target.value)}
              >
                <option value="morning">Morning</option>
                <option value="afternoon">Afternoon</option>
                <option value="fixed">Fixed</option>
              </select>
            </div>
          </div>
          {sidebarWindow === "fixed" ? (
            <div className="field-row">
              <div className="field">
                <label htmlFor="patient-start">Start time</label>
                <input id="patient-start" type="time" />
              </div>
              <div className="field">
                <label htmlFor="patient-end">End time</label>
                <input id="patient-end" type="time" />
              </div>
            </div>
          ) : null}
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
        <div className="tabs">
          <div className="tabs-list">
            <button
              className={`tabs-trigger ${activeTab === "map" ? "is-active" : ""}`}
              type="button"
              onClick={() => setActiveTab("map")}
            >
              Route map
            </button>
            <button
              className={`tabs-trigger ${activeTab === "payload" ? "is-active" : ""}`}
              type="button"
              onClick={() => setActiveTab("payload")}
            >
              Optimization payload
            </button>
          </div>
          {activeTab === "map" ? (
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
          ) : (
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
            </form>
          )}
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
      </main>
    </div>
  );
}

function formatMinute(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}
