"use client";

import { useEffect } from "react";
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";

type RoutePoint = {
  id: string;
  label: string;
  lat: number;
  lng: number;
  order: number;
  timeLabel: string;
  travelMinutesFromPrevious: number | null;
};

type RouteMapProps = {
  center: [number, number];
  points: RoutePoint[];
  polyline: [number, number][];
};

L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png"
});

function MapAutoFit({ points }: { points: RoutePoint[] }) {
  const map = useMap();

  useEffect(() => {
    if (points.length === 0) {
      return;
    }
    const bounds = L.latLngBounds(points.map((point) => [point.lat, point.lng]));
    map.fitBounds(bounds.pad(0.2));
  }, [map, points]);

  return null;
}

export default function RouteMap({ center, points, polyline }: RouteMapProps) {
  return (
    <MapContainer center={center} zoom={12} scrollWheelZoom={false}>
      <MapAutoFit points={points} />
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {points.map((point) => (
        <Marker
          key={point.id}
          position={[point.lat, point.lng]}
          icon={L.divIcon({
            className: "",
            html: `<div class="marker-label">${point.order}</div>`
          })}
        >
          <Popup>
            {point.label}
            <br />
            {point.timeLabel}
          </Popup>
        </Marker>
      ))}
      {points.slice(1).map((point, index) => {
        const previous = points[index];
        if (!previous || point.travelMinutesFromPrevious == null) {
          return null;
        }
        const midLat = (previous.lat + point.lat) / 2;
        const midLng = (previous.lng + point.lng) / 2;
        return (
          <Marker
            key={`leg-${point.id}`}
            position={[midLat, midLng]}
            icon={L.divIcon({
              className: "leg-marker",
              iconSize: [0, 0],
              html: `<div class="leg-label badge badge-secondary">${point.travelMinutesFromPrevious} min</div>`
            })}
            interactive={false}
          />
        );
      })}
      {polyline.length > 1 ? (
        <Polyline positions={polyline} color="#3f5efb" />
      ) : null}
    </MapContainer>
  );
}
