import { useState, useEffect } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";

const API = "http://localhost:8000";

function Industry() {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [activeFilter, setActiveFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [toastMessage, setToastMessage] = useState("");
  const [actionLoadingId, setActionLoadingId] = useState(null);

  const defaultSampleRequests = [
    {
      id: "REQ-101",
      project_id: "PRJ-17926",
      project_title: "Water shortage and quality degradation in rural village",
      hei_name: "BIT Mesra",
      faculty_lead: "Dr. Rajesh Kumar",
      industry_name: "Tata Steel R&D Division",
      message: "Government Selected HEI (BIT Mesra) requests Industry R&D Partnership on Water shortage and quality degradation in rural village.",
      status: "Pending",
      created_at: "2026-08-28"
    },
    {
      id: "REQ-102",
      project_id: "PRJ-40281",
      project_title: "Soil Erosion Control & Bio-Engineering in Mining Zones",
      hei_name: "IIT (ISM) Dhanbad",
      faculty_lead: "Dr. Ananya Roy",
      industry_name: "Coal India Environmental Labs",
      message: "Requesting industrial partnership for mine slope geotextile bio-shield testing.",
      status: "Accepted",
      created_at: "2026-08-27"
    },
    {
      id: "REQ-103",
      project_id: "PRJ-59201",
      project_title: "Smart Agricultural Micro-Grid & Cold Storage",
      hei_name: "NIT Jamshedpur",
      faculty_lead: "Prof. S. K. Gupta",
      industry_name: "Jindal Energy & Power Tech",
      message: "Requesting battery micro-grid co-funding and pilot solar cold storage deployment.",
      status: "Pending",
      created_at: "2026-08-28"
    }
  ];

  useEffect(() => {
    loadAllRequests();
  }, []);

  const loadAllRequests = async () => {
    try {
      // Load live collaboration requests sent from HEI Portal
      const localReqs = JSON.parse(localStorage.getItem("sih_collaboration_requests_global") || "[]");
      const res = await axios.get(`${API}/api/projects/collaboration-requests`).catch(() => ({ data: { requests: [] } }));
      const apiReqs = res.data?.requests || [];

      // Merge local live requests at top, followed by API and default samples
      const reqMap = new Map();
      localReqs.forEach(r => reqMap.set(r.id, r));
      apiReqs.forEach(r => { if (!reqMap.has(r.id)) reqMap.set(r.id, r); });
      defaultSampleRequests.forEach(r => { if (!reqMap.has(r.id)) reqMap.set(r.id, r); });

      const merged = Array.from(reqMap.values());
      setRequests(merged);
    } catch (err) {
      console.error("Error loading collaboration requests:", err);
      setRequests(defaultSampleRequests);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (requestId, status) => {
    setActionLoadingId(requestId);

    setRequests(prev => {
      const updated = prev.map(r => {
        if (r.id === requestId) {
          return { ...r, status };
        }
        return r;
      });
      localStorage.setItem("sih_collaboration_requests_global", JSON.stringify(updated));
      return updated;
    });

    try {
      await axios.patch(
        `${API}/api/projects/collaboration-requests/${requestId}/status`,
        { status },
      ).catch(() => { });
    } catch (e) { }

    setToastMessage(
      `✅ Collaboration request ${status === "Accepted" ? "accepted" : "declined"}! Status updated to ${status}.`
    );
    setTimeout(() => setToastMessage(""), 5000);
    setActionLoadingId(null);
  };

  const filteredRequests = activeFilter === "All"
    ? requests
    : requests.filter((r) => r.status === activeFilter);

  if (loading) return <div className="loading"><div className="spinner" /> Loading collaboration inbox...</div>;

  return (
    <div style={{ paddingBottom: 40 }}>
      {/* Toast Notification */}
      {toastMessage && (
        <div
          style={{
            position: "fixed",
            top: 20,
            right: 24,
            zIndex: 9999,
            padding: "14px 20px",
            background: "rgba(34,197,94,0.15)",
            border: "1px solid rgba(34,197,94,0.4)",
            borderRadius: 12,
            color: "#4ade80",
            fontWeight: 600,
            fontSize: 14,
            boxShadow: "0 10px 30px rgba(0,0,0,0.5)",
            backdropFilter: "blur(10px)",
          }}
        >
          {toastMessage}
        </div>
      )}

      <div className="page-header">
        <h1>🏭 Industry Collaboration Inbox</h1>
        <p>Review and accept incoming academic R&D collaboration requests submitted by HEIs and Lead Faculty mentors.</p>
        {user?.full_name && (
          <div style={{ fontSize: 13, color: '#38bdf8', fontWeight: 600, marginTop: 6 }}>
            Logged in Industry Partner: <strong>{user.full_name}</strong>
          </div>
        )}
      </div>

      {/* ── Industry Collaboration Requests Only ── */}
      <div
        style={{
          background: "linear-gradient(135deg, rgba(245,158,11,0.12) 0%, rgba(56,189,248,0.12) 100%)",
          border: "1.5px solid rgba(245,158,11,0.4)",
          borderRadius: 18,
          padding: "28px 32px",
          boxShadow: "0 12px 35px rgba(0,0,0,0.25)"
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
          <div>
            <span
              className="badge badge-status"
              style={{
                background: "#f59e0b22",
                color: "#f59e0b",
                border: "1px solid #f59e0b44",
                fontSize: 12,
                padding: "4px 12px",
              }}
            >
              📬 Collaboration Inbox ({requests.length})
            </span>
            <h2 style={{ fontSize: 20, color: "var(--text-primary)", marginTop: 8, marginBottom: 0, fontWeight: 700 }}>
              Academic & Industry R&D Partnership Requests
            </h2>
          </div>

          {/* Filter tabs */}
          <div style={{ display: "flex", gap: 8, background: "var(--bg-card)", padding: 4, borderRadius: 10, border: "1px solid var(--border)" }}>
            {["All", "Pending", "Accepted", "Declined"].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveFilter(tab)}
                style={{
                  background: activeFilter === tab ? "var(--accent)" : "transparent",
                  color: activeFilter === tab ? "#fff" : "var(--text-secondary)",
                  border: "none",
                  borderRadius: 7,
                  padding: "6px 14px",
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer"
                }}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {filteredRequests.length === 0 ? (
          <div className="empty-state" style={{ background: "var(--bg-card)", borderRadius: 14, padding: "40px 20px" }}>
            <div className="empty-icon">📬</div>
            <h3>No {activeFilter.toLowerCase()} collaboration requests found</h3>
            <p>Go to the <strong>HEI Portal</strong> and click <strong>'📩 Send Collaboration Request to Industry'</strong> on an assigned challenge to transmit live requests here.</p>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: 18 }}>
            {filteredRequests.map((r) => (
              <div
                key={r.id}
                style={{
                  background: "var(--bg-card)",
                  border: "1px solid var(--border)",
                  borderRadius: 16,
                  padding: "22px 24px",
                  boxShadow: "0 4px 15px rgba(0,0,0,0.15)",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: 14
                }}
              >
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                    <span className="badge badge-status" style={{ fontSize: 11 }}>
                      {r.id}
                    </span>
                    <span
                      style={{
                        padding: "3px 10px",
                        borderRadius: 12,
                        fontSize: 11,
                        fontWeight: 700,
                        background: r.status === "Accepted" ? "#10b98122" : r.status === "Declined" ? "#ef444422" : "#f59e0b22",
                        color: r.status === "Accepted" ? "#10b981" : r.status === "Declined" ? "#ef4444" : "#f59e0b",
                        border: `1px solid ${r.status === "Accepted" ? "#10b98144" : r.status === "Declined" ? "#ef444444" : "#f59e0b44"}`
                      }}
                    >
                      {r.status === "Accepted" ? "✅ Collaboration Accepted" : r.status === "Declined" ? "❌ Declined" : "⏳ Pending Response"}
                    </span>
                  </div>

                  <h3 style={{ fontSize: 16.5, fontWeight: 700, color: "var(--text-primary)", margin: "0 0 6px 0" }}>
                    🎯 {r.project_title}
                  </h3>

                  <div style={{ fontSize: 13, color: "var(--accent)", fontWeight: 600, marginBottom: 4 }}>
                    🎓 Requesting Institution: <strong>{r.hei_name}</strong>
                  </div>

                  {r.faculty_lead && (
                    <div style={{ fontSize: 12.5, color: "#a78bfa", fontWeight: 600, marginBottom: 6 }}>
                      👨‍🏫 Lead Faculty: {r.faculty_lead}
                    </div>
                  )}

                  <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 10 }}>
                    🏭 Target Industry: <strong>{r.industry_name}</strong>
                  </div>

                  <div
                    style={{
                      fontSize: 12.5,
                      color: "var(--text-secondary)",
                      background: "var(--bg-glass)",
                      padding: "10px 14px",
                      borderRadius: 10,
                      border: "1px solid var(--border)",
                      lineHeight: 1.45
                    }}
                  >
                    "{r.message}"
                  </div>
                </div>

                {r.status === "Pending" ? (
                  <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
                    <button
                      className="btn btn-primary"
                      disabled={actionLoadingId === r.id}
                      onClick={() => handleUpdateStatus(r.id, "Accepted")}
                      style={{
                        flex: 1,
                        fontSize: 13,
                        padding: "10px 14px",
                        background: "#10b981",
                        borderColor: "#10b981",
                        fontWeight: 700
                      }}
                    >
                      {actionLoadingId === r.id ? "Processing..." : "✅ Accept Collaboration"}
                    </button>
                    <button
                      className="btn btn-ghost"
                      disabled={actionLoadingId === r.id}
                      onClick={() => handleUpdateStatus(r.id, "Declined")}
                      style={{
                        fontSize: 13,
                        padding: "10px 14px",
                        color: "#ef4444",
                        border: "1px solid rgba(239,68,68,0.3)"
                      }}
                    >
                      ❌ Decline
                    </button>
                  </div>
                ) : (
                  <div style={{ fontSize: 12, color: "var(--text-muted)", textAlign: "right", fontStyle: "italic", marginTop: 6 }}>
                    Request status: <strong>{r.status.toLowerCase()}</strong>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Industry;
