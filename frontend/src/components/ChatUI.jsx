import { useMemo, useRef, useState } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";

const API_URL = "http://localhost:5000/api";

const DEPTS = [
  { department: "Road Department", categories: ["Pothole"] },
  { department: "Municipal", categories: ["Garbage"] },
  { department: "Electricity", categories: ["Streetlight"] },
  { department: "Water Department", categories: ["Water Leak"] },
  { department: "General", categories: ["Other"] }
];

export default function ChatUI() {
  const { authHeaders, user } = useAuth();

  const fileInputRef = useRef(null);

  const [department, setDepartment] = useState("Road Department");
  const categories = useMemo(
    () => DEPTS.find((d) => d.department === department)?.categories || ["Pothole"],
    [department]
  );

  const [category, setCategory] = useState(categories[0] || "Pothole");
  const [image, setImage] = useState(null); // base64
  const [description, setDescription] = useState("");
  const [latitude, setLatitude] = useState(null);
  const [longitude, setLongitude] = useState(null);

  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");

  const canSubmit = !!image && !!description.trim() && Number.isFinite(latitude) && Number.isFinite(longitude) && !!category;

  const onDepartmentChange = (v) => {
    setDepartment(v);
    const nextCat = DEPTS.find((d) => d.department === v)?.categories?.[0] || "Other";
    setCategory(nextCat);
  };

  const handlePickImage = () => fileInputRef.current?.click();

  const handleImageFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      setErr("Please upload an image under 8MB.");
      return;
    }
    setErr("");
    const reader = new FileReader();
    reader.onloadend = () => setImage(reader.result);
    reader.readAsDataURL(file);
  };

  const useMyLocation = () => {
    setErr("");
    if (!navigator.geolocation) {
      setErr("Geolocation is not supported in this browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude);
        setLongitude(pos.coords.longitude);
      },
      (geoErr) => {
        console.error(geoErr);
        setErr("Could not get your location. Please allow location access or try again.");
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  };

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    setOk("");

    if (!category) return setErr("Please choose a category.");
    if (!image) return setErr("Please upload an image.");
    if (!description.trim()) return setErr("Please add a short description.");
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return setErr("Please capture GPS location.");

    setLoading(true);
    try {
      const payload = { category, description: description.trim(), image, latitude, longitude };

      const r = await axios.post(`${API_URL}/issues`, payload, { headers: authHeaders });

      if (r.data?.success) {
        setOk("✅ Report submitted successfully! Our team will review it shortly.");
        setImage(null);
        setDescription("");
        setLatitude(null);
        setLongitude(null);
        setErr("");
      } else {
        setErr(r.data?.message || "Submission failed.");
      }
    } catch (e2) {
      const msg = e2?.response?.data?.message || e2?.message || "Submission failed.";
      setErr(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-full w-full overflow-y-auto p-4 sm:p-6">
      <div className="max-w-3xl mx-auto">
        {/* Header card */}
        <div className="mb-5 rounded-2xl border border-white/10 bg-white/5 backdrop-blur-md p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-white text-xl font-bold">Report a Civic Issue</h2>
              <p className="text-gray-300 text-sm mt-1">
                Choose the department, upload an image, attach GPS, and submit.
              </p>
            </div>
            <div className="shrink-0 px-3 py-2 rounded-xl bg-purple-600/30 border border-purple-400/30 text-white text-xs font-semibold">
              Signed in: {user?.role}
            </div>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={submit} className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-md p-5">
          {err && <div className="mb-4 text-sm text-red-200 bg-red-500/10 border border-red-500/20 rounded-xl p-3">{err}</div>}
          {ok && <div className="mb-4 text-sm text-green-200 bg-green-500/10 border border-green-500/20 rounded-xl p-3">{ok}</div>}

          {/* Department + Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm text-gray-200 font-medium">Department</label>
              <select
                value={department}
                onChange={(e) => onDepartmentChange(e.target.value)}
                className="w-full px-3 py-3 rounded-xl bg-black/20 border border-white/10 text-white outline-none focus:ring-2 focus:ring-purple-500"
              >
                {DEPTS.map((d) => (
                  <option key={d.department} value={d.department} className="bg-slate-900">
                    {d.department}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm text-gray-200 font-medium">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-3 rounded-xl bg-black/20 border border-white/10 text-white outline-none focus:ring-2 focus:ring-purple-500"
              >
                {categories.map((c) => (
                  <option key={c} value={c} className="bg-slate-900">
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Image upload */}
          <div className="mt-5 space-y-2">
            <label className="text-sm text-gray-200 font-medium">Issue Image</label>
            <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={handlePickImage}
                className="px-5 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold hover:shadow-lg hover:shadow-purple-500/40 transition-all"
                disabled={loading}
              >
                📸 Upload Photo
              </button>

              <div className="flex-1">
                {image ? (
                  <div className="rounded-xl overflow-hidden border border-white/10">
                    <img src={image} alt="Uploaded issue" className="w-full max-h-56 object-cover" />
                  </div>
                ) : (
                  <div className="h-14 flex items-center px-4 rounded-xl bg-black/20 border border-white/10 text-gray-400 text-sm">
                    No image selected
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="mt-5 space-y-2">
            <label className="text-sm text-gray-200 font-medium">Short Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Example: Road is damaged near the main entrance..."
              className="w-full min-h-28 px-3 py-3 rounded-xl bg-black/20 border border-white/10 text-white outline-none focus:ring-2 focus:ring-purple-500"
              disabled={loading}
            />
          </div>

          {/* GPS */}
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2 space-y-2">
              <label className="text-sm text-gray-200 font-medium">GPS Location</label>
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={useMyLocation}
                  className="px-5 py-3 rounded-xl bg-white/10 border border-white/20 text-white font-semibold hover:bg-white/15 transition-all"
                  disabled={loading}
                >
                  📍 Capture My Location
                </button>

                <div className="flex-1 rounded-xl bg-black/20 border border-white/10 px-4 py-3 text-sm text-gray-300">
                  {Number.isFinite(latitude) && Number.isFinite(longitude) ? (
                    <>
                      <div className="font-semibold text-white">
                        {latitude.toFixed(5)}, {longitude.toFixed(5)}
                      </div>
                      <div className="text-xs text-gray-400 mt-1">Ready to submit.</div>
                    </>
                  ) : (
                    <div className="text-gray-400">Location not captured yet.</div>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm text-gray-200 font-medium">Status</label>
              <div className="rounded-xl bg-black/20 border border-white/10 px-4 py-3 text-sm text-gray-300">
                <div className="text-white font-semibold">Pending</div>
                <div className="text-xs text-gray-400 mt-1">Assigned after submission.</div>
              </div>
            </div>
          </div>

          {/* Submit */}
          <div className="mt-6">
            <button
              type="submit"
              disabled={loading || !canSubmit}
              className={`w-full px-5 py-3 rounded-xl font-semibold transition-all ${
                loading || !canSubmit
                  ? "bg-white/10 border border-white/15 text-white/60 cursor-not-allowed"
                  : "bg-gradient-to-r from-purple-600 to-pink-600 text-white hover:shadow-lg hover:shadow-purple-500/40"
              }`}
            >
              {loading ? "Submitting..." : "Submit Report"}
            </button>

            <div className="mt-3 text-xs text-gray-400">
              By submitting, you help the city prioritize repairs based on real-world location and evidence.
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}