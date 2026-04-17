import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.heat";
import axios from "axios";
import { useAuth } from "../context/AuthContext";

const API_URL = "http://localhost:5000/api";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png"
});

function HeatmapLayer({ issues }) {
  const map = useMap();

  useEffect(() => {
    if (!issues.length) return;

    const points = issues.map((issue) => [issue.location.lat, issue.location.lng, 0.6]);

    const heat = L.heatLayer(points, {
      radius: 25,
      blur: 15,
      maxZoom: 17,
      max: 1.0
    }).addTo(map);

    return () => {
      map.removeLayer(heat);
    };
  }, [issues, map]);

  return null;
}

export default function MapView() {
  const { authHeaders } = useAuth();
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [center, setCenter] = useState([28.6139, 77.2090]);

  useEffect(() => {
    (async () => {
      try {
        const r = await axios.get(`${API_URL}/issues`, { headers: authHeaders });
        if (r.data.success) setIssues(r.data.issues || []);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((position) => {
        setCenter([position.coords.latitude, position.coords.longitude]);
      });
    }
  }, [authHeaders]);

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center text-white">
        Loading map...
      </div>
    );
  }

  return (
    <div className="h-full relative">
      <div className="absolute top-4 left-4 z-[1000] bg-black/70 backdrop-blur-md rounded-xl p-4 text-white border border-white/20">
        <h3 className="font-bold text-lg mb-2">📊 Issue Heatmap</h3>
        <p className="text-sm text-gray-300">Total Issues: {issues.length}</p>
      </div>

      <MapContainer center={center} zoom={13} className="h-full w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <HeatmapLayer issues={issues} />

        {issues.map((issue) => (
          <Marker
            key={issue._id}
            position={[issue.location.lat, issue.location.lng]}
          >
            <Popup>
              <div className="min-w-[220px]">
                {issue.image ? (
                  <img src={issue.image} alt={issue.category} className="w-full h-28 object-cover rounded mb-2" />
                ) : (
                  <div className="w-full h-28 bg-gray-200 rounded mb-2" />
                )}
                <h3 className="font-bold text-lg">{issue.category}</h3>
                <p className="text-sm text-gray-700 mb-2">{issue.description}</p>

                <div className="flex items-center justify-between">
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    issue.status === "Resolved" ? "bg-green-100 text-green-800" :
                    issue.status === "In Progress" ? "bg-yellow-100 text-yellow-800" :
                    "bg-red-100 text-red-800"
                  }`}>
                    {issue.status}
                  </span>
                  <span className="text-xs text-gray-500">{issue.department}</span>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}