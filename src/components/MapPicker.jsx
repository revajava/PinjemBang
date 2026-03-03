import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet";

function ClickHandler({ onPick }) {
  useMapEvents({
    click(e) {
      onPick({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });
  return null;
}

export default function MapPicker({ value, onChange }) {
  const center = value ?? { lat: -6.2, lng: 106.816666 }; // default Jakarta

  return (
    <div style={{ height: 380, borderRadius: 12, overflow: "hidden", border: "1px solid #ddd" }}>
      <MapContainer center={center} zoom={13} style={{ height: "100%", width: "100%" }}>
        <TileLayer
          attribution='&copy; OpenStreetMap contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <ClickHandler onPick={onChange} />

        {value ? <Marker position={value} /> : null}
      </MapContainer>
    </div>
  );
}