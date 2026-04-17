import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";

const API_URL = "http://localhost:5000/api";

const CATEGORIES = ["All", "Pothole", "Garbage", "Streetlight", "Water Leak", "Other"];
const STATUSES = ["All", "Pending", "In Progress", "Resolved"];

export default function AdminDashboard() {
  const { user, authHeaders } = useAuth();
  const [issues, setIssues] = useState([]);
  const [filteredIssues, setFilteredIssues] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ statusStats: [], categoryStats: [] });

  useEffect(() => {
    if (!user) return;

    const load = async () => {
      try {
        const [issuesRes, statsRes] = await Promise.all([
          axios.get(`${API_URL}/issues`, { headers: authHeaders }),
          axios.get(`${API_URL}/stats`, { headers: authHeaders })
        ]);

        if (issuesRes.data.success) {
          setIssues(issuesRes.data.issues || []);
          setFilteredIssues(issuesRes.data.issues || []);
        }
        if (statsRes.data.success) setStats(statsRes.data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [user, authHeaders]);

  const filterIssues = useMemo(() => {
    let filtered = issues;
    if (selectedCategory !== "All") filtered = filtered.filter((i) => i.category === selectedCategory);
    if (selectedStatus !== "All") filtered = filtered.filter((i) => i.status === selectedStatus);
    return filtered;
  }, [issues, selectedCategory, selectedStatus]);

  useEffect(() => {
    setFilteredIssues(filterIssues);
  }, [filterIssues]);

  const updateStatus = async (id, newStatus) => {
    try {
      const r = await axios.patch(`${API_URL}/issues/${id}`, { status: newStatus }, { headers: authHeaders });
      if (r.data.success) {
        setIssues((prev) => prev.map((i) => (i._id === id ? { ...i, status: newStatus } : i)));
        // refresh stats quickly
        const s = await axios.get(`${API_URL}/stats`, { headers: authHeaders });
        if (s.data.success) setStats(s.data);
      }
    } catch (e) {
      console.error(e);
      alert(e?.response?.data?.message || "Failed to update status");
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "Resolved":
        return "bg-green-500";
      case "In Progress":
        return "bg-yellow-500";
      default:
        return "bg-red-500";
    }
  };

  if (loading) {
    return <div className="h-full flex items-center justify-center text-white">Loading dashboard...</div>;
  }

  if (user?.role !== "Admin") {
    return <div className="h-full flex items-center justify-center text-white">Not authorized.</div>;
  }

  return (
    <div className="h-full overflow-y-auto p-6 hide-scrollbar">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-gradient-to-br from-purple-600 to-purple-800 rounded-xl p-6 text-white">
            <h3 className="text-sm font-medium opacity-80">Total Issues</h3>
            <p className="text-4xl font-bold mt-2">{issues.length}</p>
          </div>

          <div className="bg-gradient-to-br from-yellow-600 to-yellow-800 rounded-xl p-6 text-white">
            <h3 className="text-sm font-medium opacity-80">In Progress</h3>
            <p className="text-4xl font-bold mt-2">
              {stats.statusStats.find((s) => s._id === "In Progress")?.count || 0}
            </p>
          </div>

          <div className="bg-gradient-to-br from-green-600 to-green-800 rounded-xl p-6 text-white">
            <h3 className="text-sm font-medium opacity-80">Resolved</h3>
            <p className="text-4xl font-bold mt-2">
              {stats.statusStats.find((s) => s._id === "Resolved")?.count || 0}
            </p>
          </div>
        </div>

        <div className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/20">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Filter by Category</label>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                      selectedCategory === cat ? "bg-purple-600 text-white" : "bg-white/10 text-gray-300 hover:bg-white/20"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Filter by Status</label>
              <div className="flex flex-wrap gap-2">
                {STATUSES.map((st) => (
                  <button
                    key={st}
                    onClick={() => setSelectedStatus(st)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                      selectedStatus === st ? "bg-purple-600 text-white" : "bg-white/10 text-gray-300 hover:bg-white/20"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white/10 backdrop-blur-md rounded-xl border border-white/20 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-black/30">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Image</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Category</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Description</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Department</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-white/10">
                {filteredIssues.map((issue) => (
                  <tr key={issue._id} className="hover:bg-white/5 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      {issue.image ? (
                        <img src={issue.image} alt={issue.category} className="w-16 h-16 object-cover rounded-lg" />
                      ) : (
                        <div className="w-16 h-16 bg-gray-200 rounded-lg" />
                      )}
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-white font-medium">{issue.category}</span>
                    </td>

                    <td className="px-6 py-4">
                      <p className="text-gray-300 text-sm max-w-xs truncate">{issue.description}</p>
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-gray-400 text-sm">{issue.department}</span>
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(
                          issue.status
                        )} text-white`}
                      >
                        {issue.status}
                      </span>
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap">
                      <select
                        value={issue.status}
                        onChange={(e) => updateStatus(issue._id, e.target.value)}
                        className="bg-white/10 border border-white/20 text-white text-sm rounded-lg px-3 py-1 focus:outline-none focus:ring-2 focus:ring-purple-500"
                      >
                        <option value="Pending">Pending</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Resolved">Resolved</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredIssues.length === 0 && (
            <div className="text-center py-12 text-gray-400">No issues found matching the filters.</div>
          )}
        </div>
      </div>
    </div>
  );
}