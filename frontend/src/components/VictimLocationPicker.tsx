import { useEffect } from 'react';
import { CircleMarker, MapContainer, TileLayer, useMap, useMapEvents } from 'react-leaflet';

type Point = [number, number];

function Recenter({ center }: { center: Point }) {
  const map = useMap();
  const [lat, lng] = center;
  useEffect(() => { map.setView([lat, lng], 10); }, [map, lat, lng]);
  return null;
}

function ClickCapture({ onPick }: { onPick: (point: Point) => void }) {
  useMapEvents({ click: event => onPick([event.latlng.lat, event.latlng.lng]) });
  return null;
}

export default function VictimLocationPicker({ center, point, onPick }: {
  center: Point; point: Point | null; onPick: (point: Point) => void;
}) {
  return (
    <MapContainer center={center} zoom={10} className="h-64 w-full rounded-lg border border-[#D2D1CA]" scrollWheelZoom={false}>
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        maxZoom={19}
      />
      <Recenter center={center} />
      <ClickCapture onPick={onPick} />
      {point && <CircleMarker center={point} radius={8} pathOptions={{ color: '#17406F', fillColor: '#17406F', fillOpacity: 0.6 }} />}
    </MapContainer>
  );
}
