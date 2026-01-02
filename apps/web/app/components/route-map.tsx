"use client";

import { MapContainer, Marker, Polyline, Popup, TileLayer } from "react-leaflet";
import L from "leaflet";

type RoutePoint = { id: string; label: string; lat: number; lng: number };

type RouteMapProps = {
  center: [number, number];
  points: RoutePoint[];
};

L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png"
});

export default function RouteMap({ center, points }: RouteMapProps) {
  const polyline = points.map((point) => [point.lat, point.lng]) as [
    number,
    number
  ][];

  return (
    <MapContainer center={center} zoom={12} scrollWheelZoom={false}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {points.map((point) => (
        <Marker key={point.id} position={[point.lat, point.lng]}>
          <Popup>{point.label}</Popup>
        </Marker>
      ))}
      {polyline.length > 1 ? (
        <Polyline positions={polyline} color="#3f5efb" />
      ) : null}
    </MapContainer>
  );
}
