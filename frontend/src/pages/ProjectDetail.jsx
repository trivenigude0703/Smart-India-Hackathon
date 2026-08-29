import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../context/AuthContext";

const API = "http://localhost:8000";

const STAGE_ORDER = [
  "Challenge Submitted",
  "Validated",
  "AI Matching",
  "HEI Assigned",
  "Team Formed",
  "Industry Collaboration",
  "In Progress",
  "Community Feedback",
  "Impact Evaluation",
];

const STAGE_META = {
  "Challenge Submitted": { icon: "🧑‍🤝‍🧑", owner: "Citizen / Client" },
  Validated: { icon: "🏛️", owner: "Government / Admin" },
  "AI Matching": { icon: "🤖", owner: "System / AI" },
  "HEI Assigned": { icon: "🏛️", owner: "Government / Admin" },
  "Team Formed": { icon: "🎓", owner: "HEI / Faculty" },
  "Industry Collaboration": { icon: "🏭", owner: "HEI + Industry" },
  "In Progress": { icon: "📊", owner: "Government / Admin" },
  "Community Feedback": { icon: "💬", owner: "Citizen / Client" },
  "Impact Evaluation": { icon: "🏆", owner: "Government + HEI" },
};

const STATUS_COLORS = {
  Pending: "#94a3b8",
  "In Progress": "#38bdf8",
  Completed: "#34d399",
  Done: "#34d399",
};

function StatusBadge({ status }) {
  const color = STATUS_COLORS[status] || "#94a3b8";
  return (
    <span
      style={{
        padding: "2px 8px",
        borderRadius: 12,
        fontSize: 11,
        fontWeight: 600,
        background: color + "20",
        color,
        border: `1px solid ${color}40`,
      }}
    >
      {status}
    </span>
  );
}

function ProjectDetail() {
  const { project_id } = useParams();
  const { user } = useAuth();
  const userRole = user?.role || "";
  const isGovtUser = userRole === "Government" || userRole === "Admin";

  const [project, setProject] = useState(null);
  const [stageUpdating, setStageUpdating] = useState(false);
  const [newMember, setNewMember] = useState({ name: "", role: "" });
  const [newTask, setNewTask] = useState({});
  const [requestMessage, setRequestMessage] = useState("");
  const [industryRequestId, setIndustryRequestId] = useState("");
  const [requestingIndustry, setRequestingIndustry] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [teamJustAdded, setTeamJustAdded] = useState(false);

  const reload = async () => {
    try {
      const res = await axios.get(`${API}/api/projects/${project_id}`);
      setProject(res.data);
      return res.data;
    } catch {
      setError("Failed to load project");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    reload();
  }, [project_id]);

  const advanceStage = async () => {
    setStageUpdating(true);
    try {
      const fresh = await axios.get(`${API}/api/projects/${project_id}`);
      const currentStage = fresh.data.stage;
      const idx = STAGE_ORDER.indexOf(currentStage);
      if (idx < 0 || idx >= STAGE_ORDER.length - 1) return;
      await axios.patch(`${API}/api/projects/${project_id}/stage`, {
        stage: STAGE_ORDER[idx + 1],
      });
      const updated = await axios.get(`${API}/api/projects/${project_id}`);
      setProject(updated.data);
    } catch {
      setError("Failed to advance stage");
    } finally {
      setStageUpdating(false);
    }
  };

  const addMember = async () => {
    if (!newMember.name || !newMember.role) return;
    await axios.post(`${API}/api/projects/${project_id}/team`, newMember);
    setNewMember({ name: "", role: "" });
    const earlyStages = [
      "Challenge Submitted",
      "Validated",
      "AI Matching",
      "HEI Assigned",
    ];
    const freshRes = await axios.get(`${API}/api/projects/${project_id}`);
    if (earlyStages.includes(freshRes.data.stage)) {
      await axios.patch(`${API}/api/projects/${project_id}/stage`, {
        stage: "Team Formed",
      });
      setTeamJustAdded(true);
      setTimeout(() => setTeamJustAdded(false), 4000);
    }
    const updated = await axios.get(`${API}/api/projects/${project_id}`);
    setProject(updated.data);
  };

  const removeMember = async (member_id) => {
    await axios.delete(`${API}/api/projects/team/${member_id}`);
    reload();
  };

  const updateMilestone = async (ms_id, status) => {
    await axios.patch(`${API}/api/projects/milestones/${ms_id}/status`, {
      status,
    });
    reload();
  };

  const addTask = async (ms_id) => {
    const t = newTask[ms_id];
    if (!t?.title) return;
    await axios.post(`${API}/api/projects/milestones/${ms_id}/tasks`, t);
    setNewTask((prev) => ({
      ...prev,
      [ms_id]: { title: "", assigned_to: "" },
    }));
    reload();
  };

  const requestIndustryCollaboration = async () => {
    if (!industryRequestId.trim()) return;
    setRequestingIndustry(true);
    try {
      await axios.post(
        `${API}/api/projects/${project_id}/collaboration-request`,
        {
          hei_id: project.assigned_hei_id || "HEI-UNASSIGNED",
          industry_id: industryRequestId.trim(),
          message:
            requestMessage ||
            `HEI ${project.assigned_hei_id || "HEI"} requests collaboration for this challenge.`,
        },
      );
      setIndustryRequestId("");
      setRequestMessage("");
      reload();
    } catch {
      setError("Failed to send collaboration request");
    } finally {
      setRequestingIndustry(false);
    }
  };

  const updateTask = async (task_id, status) => {
    await axios.patch(`${API}/api/projects/tasks/${task_id}/status`, {
      status,
    });
    reload();
  };

  if (loading)
    return (
      <div className="loading">
        <div className="spinner" /> Loading project...
      </div>
    );
  if (error) return <div className="alert alert-error">⚠️ {error}</div>;
  if (!project) return null;

  const stageIdx = Math.max(0, STAGE_ORDER.indexOf(project.stage));
  const progress = Math.round((stageIdx / (STAGE_ORDER.length - 1)) * 100);
  const completedMilestones =
    project.milestones?.filter((m) => m.status === "Completed").length || 0;
  const lateStages = [
    "Industry Collaboration",
    "In Progress",
    "Community Feedback",
    "Impact Evaluation",
  ];

  return (
    <>
      {/* Page Header */}
      <div className="page-header">
        <Link
          to="/projects"
          style={{
            color: "var(--text-muted)",
            fontSize: 13,
            textDecoration: "none",
          }}
        >
          ← Back to Projects
        </Link>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            marginTop: 8,
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div>
            <div
              style={{
                display: "flex",
                gap: 8,
                marginBottom: 8,
                flexWrap: "wrap",
              }}
            >
              <span className="badge badge-status">{project.project_id}</span>
              <span className="badge badge-district">
                Challenge: {project.challenge_id}
              </span>
            </div>
            <h1 style={{ fontSize: 20, marginBottom: 4 }}>{project.title}</h1>
            <p style={{ color: "var(--text-secondary)", fontSize: 14 }}>
              {project.description}
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Link
              to={`/blueprint/${project.challenge_id}`}
              className="btn btn-ghost"
              style={{ fontSize: 13 }}
            >
              🔮 Blueprint
            </Link>
            <Link
              to={`/impact/${project.project_id}`}
              className="btn"
              style={{
                fontSize: 13,
                background: lateStages.includes(project.stage)
                  ? "linear-gradient(135deg,#10b981,#059669)"
                  : "var(--bg-glass)",
                color: lateStages.includes(project.stage)
                  ? "#fff"
                  : "var(--text-secondary)",
                border: lateStages.includes(project.stage)
                  ? "1px solid #10b981"
                  : "1px solid var(--border)",
                boxShadow: lateStages.includes(project.stage)
                  ? "0 0 12px rgba(16,185,129,0.4)"
                  : "none",
                textDecoration: "none",
                padding: "8px 16px",
                borderRadius: 8,
                fontWeight: 600,
                transition: "all 0.3s",
              }}
            >
              📊{" "}
              {lateStages.includes(project.stage)
                ? "Record Impact ✦"
                : "Impact"}
            </Link>
            <button
              className="btn btn-primary"
              onClick={advanceStage}
              disabled={stageUpdating || stageIdx >= STAGE_ORDER.length - 1}
              style={{ fontSize: 13 }}
            >
              {stageUpdating
                ? "⏳"
                : stageIdx >= STAGE_ORDER.length - 1
                  ? "✅ Deployed"
                  : "⏩ Advance Stage"}
            </button>
          </div>
        </div>
      </div>

      {/* Stage Progress Bar */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginBottom: 12,
          }}
        >
          <span style={{ fontWeight: 600, color: "var(--text-primary)" }}>
            Current Stage:{" "}
            <span style={{ color: "var(--accent)" }}>{project.stage}</span>
          </span>
          <span style={{ fontSize: 13, color: "var(--text-muted)" }}>
            {progress}% Complete
          </span>
        </div>

        <div
          style={{
            background: "var(--bg-glass)",
            borderRadius: 8,
            height: 8,
            marginBottom: 20,
          }}
        >
          <div
            style={{
              width: `${progress}%`,
              height: "100%",
              background: "var(--accent-gradient)",
              borderRadius: 8,
              transition: "width 0.6s ease",
            }}
          />
        </div>

        <div
          style={{ display: "flex", justifyContent: "space-between", gap: 4 }}
        >
          {STAGE_ORDER.map((s, i) => {
            const done = i < stageIdx;
            const active = i === stageIdx;
            const meta = STAGE_META[s];
            return (
              <div
                key={s}
                style={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <div
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: "50%",
                    fontSize: 13,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background: done
                      ? "#34d399"
                      : active
                        ? "var(--accent)"
                        : "var(--bg-glass)",
                    border: active
                      ? "2px solid var(--accent)"
                      : done
                        ? "2px solid #34d399"
                        : "2px solid var(--border)",
                    boxShadow: active ? "0 0 8px rgba(99,179,237,0.6)" : "none",
                    transition: "all 0.4s",
                  }}
                >
                  {done ? "✓" : meta.icon}
                </div>
                <div
                  style={{
                    fontSize: 9,
                    textAlign: "center",
                    fontWeight: active ? 700 : 400,
                    color: active
                      ? "var(--accent)"
                      : done
                        ? "#34d399"
                        : "var(--text-muted)",
                    lineHeight: 1.2,
                  }}
                >
                  {s}
                </div>
                <div
                  style={{
                    fontSize: 8,
                    textAlign: "center",
                    color: active ? "var(--text-secondary)" : "transparent",
                    fontStyle: "italic",
                    lineHeight: 1.2,
                    transition: "color 0.3s",
                  }}
                >
                  {meta.owner}
                </div>
              </div>
            );
          })}
        </div>

        <div
          style={{
            marginTop: 14,
            padding: "8px 14px",
            borderRadius: 8,
            background: "rgba(99,179,237,0.08)",
            border: "1px solid rgba(99,179,237,0.2)",
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          <span style={{ fontSize: 18 }}>
            {STAGE_META[project.stage]?.icon}
          </span>
          <div>
            <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>
              Responsible:{" "}
            </span>
            <span
              style={{ fontSize: 12, fontWeight: 700, color: "var(--accent)" }}
            >
              {STAGE_META[project.stage]?.owner}
            </span>
          </div>
        </div>
      </div>

      {/* ── GOVERNMENT VIEW: only Assign Resources ── */}
      {isGovtUser ? (
        <div style={{ maxWidth: 500 }}>
          <AssignResourcesPanel
            project={project}
            projectId={project_id}
            userRole={userRole}
            onSaved={reload}
          />
        </div>
      ) : (
        <>
          {/* Stats Row */}
          <div className="stats-grid" style={{ marginBottom: 24 }}>
            {[
              {
                label: "Milestones",
                value: project.milestones?.length || 0,
                icon: "🎯",
              },
              {
                label: "Completed",
                value: completedMilestones,
                icon: "✅",
                color: "#34d399",
              },
              {
                label: "Team Members",
                value: project.team_members?.length || 0,
                icon: "👥",
                color: "#a78bfa",
              },
              {
                label: "All Tasks",
                value:
                  project.milestones?.reduce(
                    (a, m) => a + (m.tasks?.length || 0),
                    0,
                  ) || 0,
                icon: "📋",
                color: "#38bdf8",
              },
            ].map((s) => (
              <div key={s.label} className="stat-card">
                <div className="stat-icon">{s.icon}</div>
                <div
                  className="stat-value"
                  style={{ color: s.color || "var(--accent)" }}
                >
                  {s.value}
                </div>
                <div className="stat-label">{s.label}</div>
              </div>
            ))}
          </div>

          {/* Milestones + Team Grid */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "2fr 1fr",
              gap: 20,
              marginBottom: 20,
            }}
          >
            {/* Milestones */}
            <div>
              <h3 style={{ color: "var(--text-primary)", marginBottom: 16 }}>
                🎯 Milestones
              </h3>
              {project.milestones?.map((ms) => (
                <div
                  key={ms.id}
                  className="card"
                  style={{
                    marginBottom: 12,
                    borderLeft: `3px solid ${STATUS_COLORS[ms.status] || "#94a3b8"}`,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: 8,
                      gap: 12,
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontWeight: 600,
                          color: "var(--text-primary)",
                          fontSize: 14,
                        }}
                      >
                        {ms.title}
                      </div>
                      {ms.description && (
                        <div
                          style={{ fontSize: 12, color: "var(--text-muted)" }}
                        >
                          {ms.description}
                        </div>
                      )}
                      {ms.due_date && (
                        <div
                          style={{ fontSize: 11, color: "var(--text-muted)" }}
                        >
                          📅 Due: {ms.due_date}
                        </div>
                      )}
                    </div>
                    <div style={{ display: "flex", gap: 6 }}>
                      <StatusBadge status={ms.status} />
                      {ms.status !== "Completed" && (
                        <button
                          className="btn btn-ghost"
                          style={{ padding: "4px 8px", fontSize: 11 }}
                          onClick={() =>
                            updateMilestone(
                              ms.id,
                              ms.status === "Pending"
                                ? "In Progress"
                                : "Completed",
                            )
                          }
                        >
                          {ms.status === "Pending" ? "▶" : "✓"}
                        </button>
                      )}
                    </div>
                  </div>

                  {ms.tasks?.map((task) => (
                    <div
                      key={task.id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "6px 10px",
                        background: "var(--bg-glass)",
                        borderRadius: 6,
                        marginBottom: 4,
                      }}
                    >
                      <div>
                        <span
                          style={{
                            fontSize: 13,
                            color:
                              task.status === "Done"
                                ? "#34d399"
                                : "var(--text-secondary)",
                            textDecoration:
                              task.status === "Done" ? "line-through" : "none",
                          }}
                        >
                          {task.status === "Done" ? "✓ " : "○ "}
                          {task.title}
                        </span>
                        {task.assigned_to && (
                          <span
                            style={{
                              fontSize: 11,
                              color: "var(--text-muted)",
                              marginLeft: 8,
                            }}
                          >
                            → {task.assigned_to}
                          </span>
                        )}
                      </div>
                      {task.status !== "Done" && (
                        <button
                          className="btn btn-ghost"
                          style={{ padding: "3px 8px", fontSize: 10 }}
                          onClick={() => updateTask(task.id, "Done")}
                        >
                          Done
                        </button>
                      )}
                    </div>
                  ))}

                  <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                    <input
                      placeholder="Add task..."
                      style={{ flex: 1, fontSize: 12, padding: "6px 10px" }}
                      className="form-input"
                      value={newTask[ms.id]?.title || ""}
                      onChange={(e) =>
                        setNewTask((prev) => ({
                          ...prev,
                          [ms.id]: { ...prev[ms.id], title: e.target.value },
                        }))
                      }
                      onKeyDown={(e) => e.key === "Enter" && addTask(ms.id)}
                    />
                    <input
                      placeholder="Assign to"
                      style={{ width: 120, fontSize: 12, padding: "6px 10px" }}
                      className="form-input"
                      value={newTask[ms.id]?.assigned_to || ""}
                      onChange={(e) =>
                        setNewTask((prev) => ({
                          ...prev,
                          [ms.id]: {
                            ...prev[ms.id],
                            assigned_to: e.target.value,
                          },
                        }))
                      }
                    />
                    <button
                      className="btn btn-primary"
                      style={{ padding: "6px 12px", fontSize: 12 }}
                      onClick={() => addTask(ms.id)}
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Team */}
            <div>
              <h3 style={{ color: "var(--text-primary)", marginBottom: 12 }}>
                👥 Team
              </h3>

              {STAGE_ORDER.indexOf(project.stage) >=
                STAGE_ORDER.indexOf("Team Formed") && (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "10px 14px",
                    borderRadius: 10,
                    marginBottom: 12,
                    background:
                      "linear-gradient(135deg, rgba(52,211,153,0.15), rgba(16,185,129,0.08))",
                    border: "1px solid rgba(52,211,153,0.4)",
                  }}
                >
                  <span style={{ fontSize: 20 }}>✅</span>
                  <div>
                    <div
                      style={{
                        fontWeight: 700,
                        color: "#34d399",
                        fontSize: 13,
                      }}
                    >
                      Team Assigned
                    </div>
                    <div style={{ fontSize: 11, color: "var(--text-muted)" }}>
                      {project.team_members?.length || 0} member
                      {(project.team_members?.length || 0) !== 1 ? "s" : ""} ·
                      Stage: <strong>{project.stage}</strong>
                    </div>
                  </div>
                </div>
              )}

              {teamJustAdded && (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "10px 14px",
                    borderRadius: 10,
                    marginBottom: 12,
                    background:
                      "linear-gradient(135deg, rgba(167,139,250,0.18), rgba(139,92,246,0.10))",
                    border: "1px solid rgba(167,139,250,0.5)",
                  }}
                >
                  <span style={{ fontSize: 20 }}>🎉</span>
                  <div
                    style={{ fontWeight: 600, color: "#a78bfa", fontSize: 13 }}
                  >
                    Stage advanced to <strong>Team Formed</strong>!
                  </div>
                </div>
              )}

              <div className="card">
                {project.team_members?.length === 0 && (
                  <div className="empty-state" style={{ padding: "20px 0" }}>
                    <div className="empty-icon">👤</div>
                    <p style={{ fontSize: 13 }}>No team members yet</p>
                  </div>
                )}
                {project.team_members?.map((m) => (
                  <div
                    key={m.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "8px 0",
                      borderBottom: "1px solid var(--border)",
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontWeight: 600,
                          color: "var(--text-primary)",
                          fontSize: 13,
                        }}
                      >
                        {m.name}
                      </div>
                      <div style={{ fontSize: 11, color: "var(--text-muted)" }}>
                        {m.role}
                      </div>
                    </div>
                    <button
                      className="btn btn-ghost"
                      style={{
                        padding: "4px 8px",
                        fontSize: 11,
                        color: "#f87171",
                      }}
                      onClick={() => removeMember(m.id)}
                    >
                      ✕
                    </button>
                  </div>
                ))}
                <div
                  style={{
                    marginTop: 12,
                    display: "flex",
                    flexDirection: "column",
                    gap: 6,
                  }}
                >
                  <input
                    placeholder="Name"
                    className="form-input"
                    style={{ fontSize: 12 }}
                    value={newMember.name}
                    onChange={(e) =>
                      setNewMember((p) => ({ ...p, name: e.target.value }))
                    }
                  />
                  <input
                    placeholder="Role (e.g. Developer)"
                    className="form-input"
                    style={{ fontSize: 12 }}
                    value={newMember.role}
                    onChange={(e) =>
                      setNewMember((p) => ({ ...p, role: e.target.value }))
                    }
                  />
                  <button
                    className="btn btn-primary"
                    style={{ fontSize: 12 }}
                    onClick={addMember}
                  >
                    Add Member
                  </button>
                </div>
              </div>

              {/* Assign Resources — non-Govt sees all */}
              <AssignResourcesPanel
                project={project}
                projectId={project_id}
                userRole={userRole}
                onSaved={reload}
              />

              {(userRole === "HEI" || userRole === "Faculty") &&
                project.assigned_hei_id && (
                  <div className="card" style={{ marginTop: 16 }}>
                    <h4
                      style={{
                        color: "var(--text-primary)",
                        marginBottom: 12,
                        fontSize: 14,
                      }}
                    >
                      🏭 Request Industry Collaboration
                    </h4>
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 8,
                      }}
                    >
                      <input
                        className="form-input"
                        value={industryRequestId}
                        onChange={(e) => setIndustryRequestId(e.target.value)}
                        placeholder="Industry ID e.g. IND005"
                        style={{ fontSize: 12 }}
                      />
                      <textarea
                        className="form-textarea"
                        value={requestMessage}
                        onChange={(e) => setRequestMessage(e.target.value)}
                        placeholder="Optional message to the industry partner"
                        rows={3}
                        style={{ fontSize: 12, minHeight: 80 }}
                      />
                      <button
                        className="btn btn-primary"
                        style={{ width: "100%", fontSize: 12 }}
                        onClick={requestIndustryCollaboration}
                        disabled={requestingIndustry}
                      >
                        {requestingIndustry
                          ? "⏳ Sending request..."
                          : "📩 Send collaboration request"}
                      </button>
                    </div>
                  </div>
                )}
            </div>
          </div>
        </>
      )}
    </>
  );
}

function AssignResourcesPanel({ project, projectId, userRole, onSaved }) {
  const isGovt = userRole === "Government" || userRole === "Admin";
  const [res, setRes] = useState({
    assigned_hei_id: project.assigned_hei_id || "",
    lead_faculty_id: project.lead_faculty_id || "",
    industry_partner_id: project.industry_partner_id || "",
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const save = async () => {
    setSaving(true);
    setSaved(false);
    try {
      await axios.patch(
        `http://localhost:8000/api/projects/${projectId}/resources`,
        {
          assigned_hei_id: res.assigned_hei_id || null,
          lead_faculty_id: res.lead_faculty_id || null,
          industry_partner_id: res.industry_partner_id || null,
        },
      );
      setSaved(true);
      onSaved();
      setTimeout(() => setSaved(false), 3000);
    } catch {
      /* ignore */
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card" style={{ marginTop: 16 }}>
      <h4
        style={{ color: "var(--text-primary)", marginBottom: 4, fontSize: 14 }}
      >
        🔗 Assign Resources
      </h4>

      {isGovt ? (
        <>
          <p
            style={{
              fontSize: 12,
              color: "var(--text-muted)",
              marginBottom: 12,
            }}
          >
            As <strong>Government / Admin</strong> you can assign the
            responsible HEI institution. Faculty &amp; industry are coordinated
            by HEI.
          </p>
          <div style={{ marginBottom: 12 }}>
            <div
              style={{
                fontSize: 11,
                color: "var(--text-muted)",
                marginBottom: 3,
              }}
            >
              🎓 HEI Institution ID
            </div>
            <input
              className="form-input"
              style={{ fontSize: 12 }}
              placeholder="e.g. HEI001"
              value={res.assigned_hei_id}
              onChange={(e) =>
                setRes((p) => ({ ...p, assigned_hei_id: e.target.value }))
              }
            />
          </div>
          <button
            className="btn btn-primary"
            style={{ width: "100%", fontSize: 12 }}
            onClick={save}
            disabled={saving}
          >
            {saving
              ? "⏳ Saving..."
              : saved
                ? "✅ HEI Assigned — Stage Advanced"
                : "🏛️ Assign HEI Institution"}
          </button>
          {project.stage === "HEI Assigned" && (
            <div
              style={{
                fontSize: 11,
                color: "#34d399",
                marginTop: 8,
                textAlign: "center",
              }}
            >
              ✓ Stage advanced to <strong>HEI Assigned</strong>
            </div>
          )}
          <div
            style={{
              marginTop: 10,
              padding: "8px 12px",
              borderRadius: 8,
              fontSize: 11,
              background: "rgba(251,191,36,0.08)",
              border: "1px solid rgba(251,191,36,0.25)",
              color: "#fbbf24",
            }}
          >
            ⚠️ Faculty &amp; Industry assignment is handled by HEI / Faculty
            Coordinator.
          </div>
        </>
      ) : (
        <>
          <p
            style={{
              fontSize: 12,
              color: "var(--text-muted)",
              marginBottom: 12,
            }}
          >
            Use IDs from the{" "}
            <a
              href={`/match/${project.challenge_id}`}
              style={{ color: "var(--accent)" }}
            >
              AI Matching page
            </a>{" "}
            (e.g. HEI001, FAC012, IND005)
          </p>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 8,
              marginBottom: 12,
            }}
          >
            <div>
              <div
                style={{
                  fontSize: 11,
                  color: "var(--text-muted)",
                  marginBottom: 3,
                }}
              >
                🎓 HEI Institution ID
              </div>
              <input
                className="form-input"
                style={{ fontSize: 12 }}
                placeholder="e.g. HEI001"
                value={res.assigned_hei_id}
                onChange={(e) =>
                  setRes((p) => ({ ...p, assigned_hei_id: e.target.value }))
                }
              />
            </div>
            <div>
              <div
                style={{
                  fontSize: 11,
                  color: "var(--text-muted)",
                  marginBottom: 3,
                }}
              >
                👨‍🏫 Lead Faculty ID
              </div>
              <input
                className="form-input"
                style={{ fontSize: 12 }}
                placeholder="e.g. FAC012"
                value={res.lead_faculty_id}
                onChange={(e) =>
                  setRes((p) => ({ ...p, lead_faculty_id: e.target.value }))
                }
              />
            </div>
            <div>
              <div
                style={{
                  fontSize: 11,
                  color: "var(--text-muted)",
                  marginBottom: 3,
                }}
              >
                🏭 Industry Partner ID
              </div>
              <input
                className="form-input"
                style={{ fontSize: 12 }}
                placeholder="e.g. IND005"
                value={res.industry_partner_id}
                onChange={(e) =>
                  setRes((p) => ({ ...p, industry_partner_id: e.target.value }))
                }
              />
            </div>
          </div>
          <button
            className="btn btn-primary"
            style={{ width: "100%", fontSize: 12 }}
            onClick={save}
            disabled={saving}
          >
            {saving
              ? "⏳ Saving..."
              : saved
                ? "✅ Saved! Stage auto-advanced"
                : "💾 Save Assignment"}
          </button>
          {project.stage === "HEI Assigned" && (
            <div
              style={{
                fontSize: 11,
                color: "#34d399",
                marginTop: 8,
                textAlign: "center",
              }}
            >
              ✓ Stage advanced to <strong>HEI Assigned</strong>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default ProjectDetail;
