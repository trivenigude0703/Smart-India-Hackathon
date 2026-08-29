import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';

const API = 'http://localhost:8000';

function InputField({ label, type = 'number', name, value, onChange, min, max, step }) {
    return (
        <div className="form-group">
            <label className="form-label">{label}</label>
            <input className="form-input" type={type} name={name} value={value} onChange={onChange}
                min={min} max={max} step={step} />
        </div>
    );
}

function ImpactGauge({ score }) {
    const color = score >= 80 ? '#34d399' : score >= 60 ? '#38bdf8' : score >= 40 ? '#fbbf24' : score >= 20 ? '#fb923c' : '#f87171';
    const grade = score >= 80 ? 'Excellent' : score >= 60 ? 'High Impact' : score >= 40 ? 'Moderate' : score >= 20 ? 'Limited' : 'Minimal';

    return (
        <div style={{ textAlign: 'center', padding: '20px' }}>
            <div style={{
                width: 120, height: 120, borderRadius: '50%', margin: '0 auto 12px',
                background: `conic-gradient(${color} ${score * 3.6}deg, var(--bg-glass) 0deg)`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: `0 0 30px ${color}40`,
            }}>
                <div style={{
                    width: 90, height: 90, borderRadius: '50%',
                    background: 'var(--bg-card)', display: 'flex', flexDirection: 'column',
                    alignItems: 'center', justifyContent: 'center',
                }}>
                    <div style={{ fontSize: 26, fontWeight: 800, color }}>{score}</div>
                    <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>/100</div>
                </div>
            </div>
            <div style={{ fontSize: 18, fontWeight: 700, color }}>{grade}</div>
        </div>
    );
}

function Impact() {
    const { project_id } = useParams();
    const navigate = useNavigate();
    const [existing, setExisting] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [form, setForm] = useState({
        beneficiaries: 1000,
        cost_reduction_pct: 20,
        time_saved_hours: 500,
        adoption_rate_pct: 60,
        is_scalable: true,
        is_sustainable: true,
        notes: '',
    });

    useEffect(() => {
        axios.get(`${API}/api/impact/${project_id}`)
            .then(res => setExisting(res.data))
            .catch(() => { });
    }, [project_id]);

    const handleChange = e => {
        const { name, value, type, checked } = e.target;
        setForm(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : type === 'number' ? parseFloat(value) : value }));
    };

    const submit = async () => {
        setSubmitting(true);
        try {
            const res = await axios.post(`${API}/api/impact/`, { project_id, ...form });
            setExisting(res.data.impact);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <>
            <div className="page-header">
                <Link to={`/projects/${project_id}`} style={{ color: 'var(--text-muted)', fontSize: 13, textDecoration: 'none' }}>← Back to Project</Link>
                <h1 style={{ marginTop: 8 }}>📊 Impact Measurement</h1>
                <p style={{ color: 'var(--text-secondary)' }}>Record and score the real-world impact of project <strong style={{ color: 'var(--accent)' }}>{project_id}</strong></p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: existing ? '1fr 1fr' : '1fr', gap: 20 }}>
                {/* Form */}
                <div className="card">
                    <h3 style={{ color: 'var(--text-primary)', marginBottom: 20 }}>📋 Record Impact Data</h3>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                        <InputField label="Beneficiaries" name="beneficiaries" value={form.beneficiaries} onChange={handleChange} min={0} />
                        <InputField label="Cost Reduction (%)" name="cost_reduction_pct" value={form.cost_reduction_pct} onChange={handleChange} min={0} max={100} step={0.1} />
                        <InputField label="Time Saved (hrs)" name="time_saved_hours" value={form.time_saved_hours} onChange={handleChange} min={0} />
                        <InputField label="Adoption Rate (%)" name="adoption_rate_pct" value={form.adoption_rate_pct} onChange={handleChange} min={0} max={100} step={0.1} />
                    </div>

                    <div style={{ display: 'flex', gap: 24, margin: '16px 0' }}>
                        {[
                            { name: 'is_scalable', label: '📈 Scalable to larger area/population' },
                            { name: 'is_sustainable', label: '♻️ Sustainable long-term' },
                        ].map(({ name, label }) => (
                            <label key={name} style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 14, color: 'var(--text-secondary)' }}>
                                <input type="checkbox" name={name} checked={form[name]} onChange={handleChange}
                                    style={{ width: 16, height: 16, accentColor: 'var(--accent)' }} />
                                {label}
                            </label>
                        ))}
                    </div>

                    <div className="form-group">
                        <label className="form-label">Notes / Observations</label>
                        <textarea className="form-input" name="notes" rows={3} value={form.notes} onChange={handleChange}
                            placeholder="Any additional observations about the project's impact..." />
                    </div>

                    <button className="btn btn-primary" onClick={submit} disabled={submitting} style={{ width: '100%', marginTop: 8 }}>
                        {submitting ? '⏳ Computing...' : '💾 Save & Calculate Impact Score'}
                    </button>
                </div>

                {/* Results */}
                {existing && (
                    <div>
                        <div className="card" style={{ marginBottom: 20 }}>
                            <h3 style={{ color: 'var(--text-primary)', marginBottom: 4, textAlign: 'center' }}>🏆 Impact Score</h3>
                            <ImpactGauge score={existing.impact_score} />
                        </div>

                        <div className="card">
                            <h4 style={{ color: 'var(--text-primary)', marginBottom: 16 }}>📈 Impact Summary</h4>
                            {[
                                { label: 'Beneficiaries', value: existing.beneficiaries?.toLocaleString(), icon: '👥' },
                                { label: 'Cost Reduction', value: `${existing.cost_reduction_pct}%`, icon: '💰' },
                                { label: 'Time Saved', value: `${existing.time_saved_hours?.toLocaleString()} hrs`, icon: '⏱️' },
                                { label: 'Adoption Rate', value: `${existing.adoption_rate_pct}%`, icon: '📲' },
                                { label: 'Scalable', value: existing.is_scalable ? 'Yes' : 'No', icon: '📈' },
                                { label: 'Sustainable', value: existing.is_sustainable ? 'Yes' : 'No', icon: '♻️' },
                            ].map(({ label, value, icon }) => (
                                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                                    <span style={{ color: 'var(--text-secondary)', fontSize: 14 }}>{icon} {label}</span>
                                    <span style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: 14 }}>{value}</span>
                                </div>
                            ))}
                            {existing.notes && (
                                <p style={{ marginTop: 12, fontSize: 13, color: 'var(--text-muted)', fontStyle: 'italic' }}>{existing.notes}</p>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}

export default Impact;
