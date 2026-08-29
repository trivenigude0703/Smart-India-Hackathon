import { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { submitChallenge } from '../services/api';
import axios from 'axios';

const API = 'http://localhost:8000';

const DISTRICTS = [
    'Ranchi', 'Dumka', 'Palamu', 'Gumla', 'Jamshedpur', 'Sahebganj', 'Hazaribagh',
    'Simdega', 'Lohardaga', 'Latehar', 'Deoghar', 'Godda', 'Khunti', 'Pakur',
    'Chatra', 'West Singhbhum', 'Giridih', 'Dhanbad', 'Garhwa', 'Jamtara',
    'Bokaro', 'Koderma', 'Seraikela-Kharsawan', 'East Singhbhum', 'Ramgarh',
];

const DOMAINS = [
    'Agriculture', 'Healthcare', 'Education', 'Environment', 'Water Quality',
    'Urban Infrastructure', 'Rural Infrastructure', 'Employment', 'Digital Infrastructure',
    'Disaster Management', 'Social Welfare', 'Energy', 'Sanitation', 'Wildlife',
    'Security', 'Culture',
];

// ─── AI Analysis Panel ────────────────────────────────────────────────────────
function AnalysisPanel({ analysis, onAccept, applied }) {
    if (!analysis) return null;
    const conf = Math.round((analysis.domain_confidence || 0) * 100);
    return (
        <div style={{
            background: applied
                ? 'linear-gradient(135deg, rgba(16,185,129,0.12), rgba(5,150,105,0.08))'
                : 'linear-gradient(135deg, rgba(99,102,241,0.12), rgba(139,92,246,0.08))',
            border: applied ? '1px solid rgba(16,185,129,0.4)' : '1px solid rgba(99,102,241,0.3)',
            borderRadius: '12px', padding: '20px', marginBottom: '20px',
            transition: 'all 0.4s ease',
        }}>
            <h3 style={{ color: applied ? '#10b981' : 'var(--accent)', marginBottom: '12px', fontSize: '15px' }}>
                {applied ? '✅ AI Suggestions Applied!' : '🤖 AI Analysis Result'}
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '16px', fontStyle: 'italic' }}>
                "{analysis.summary}"
            </p>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '16px' }}>
                <div style={{ flex: 1, minWidth: '120px' }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>SUGGESTED DOMAIN</div>
                    <span className="badge badge-domain" style={{ fontSize: '13px' }}>{analysis.suggested_domain}</span>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)', marginLeft: '6px' }}>({conf}% confident)</span>
                </div>
                <div style={{ flex: 1, minWidth: '100px' }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>SEVERITY</div>
                    <span className={`badge badge-severity-${analysis.suggested_severity?.toLowerCase()}`}>{analysis.suggested_severity}</span>
                </div>
                <div style={{ flex: 1, minWidth: '100px' }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>URGENCY</div>
                    <span className={`badge badge-severity-${analysis.suggested_urgency?.toLowerCase()}`}>{analysis.suggested_urgency}</span>
                </div>
            </div>
            {analysis.keywords?.length > 0 && (
                <div style={{ marginBottom: '16px' }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '6px' }}>KEY TOPICS</div>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        {analysis.keywords.map(k => (
                            <span key={k} style={{ background: 'rgba(99,102,241,0.15)', color: 'var(--text-secondary)', borderRadius: '4px', padding: '2px 8px', fontSize: '12px' }}>{k}</span>
                        ))}
                    </div>
                </div>
            )}
            {applied ? (
                <div style={{ fontSize: '13px', color: '#10b981', fontWeight: 600 }}>
                    ✓ Domain, Severity &amp; Urgency updated in the form below
                </div>
            ) : (
                <button type="button" className="btn btn-primary" style={{ padding: '6px 16px', fontSize: '13px' }} onClick={onAccept}>
                    ✅ Apply AI Suggestions
                </button>
            )}
        </div>
    );
}

// ─── Duplicate Warning Panel ──────────────────────────────────────────────────
function DuplicatePanel({ result }) {
    if (!result) return null;
    const color = result.is_duplicate ? '#ef4444' : '#f97316';
    const icon = result.is_duplicate ? '🔴' : '🟡';
    return (
        <div style={{
            background: `rgba(${result.is_duplicate ? '239,68,68' : '249,115,22'},0.08)`,
            border: `1px solid ${color}44`, borderRadius: '12px', padding: '16px', marginBottom: '20px',
        }}>
            <h3 style={{ color, fontSize: '14px', marginBottom: '8px' }}>{icon} {result.is_duplicate ? 'Possible Duplicate Detected' : 'Similar Challenges Found'}</h3>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '12px' }}>{result.message}</p>
            {result.similar_challenges?.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {result.similar_challenges.slice(0, 3).map(sc => (
                        <div key={sc.challenge_id} style={{ background: 'rgba(0,0,0,0.2)', borderRadius: '6px', padding: '8px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                                <span className="badge badge-status" style={{ marginRight: '8px' }}>{sc.challenge_id}</span>
                                <span style={{ fontSize: '13px', color: 'var(--text-primary)' }}>{sc.title}</span>
                            </div>
                            <span style={{ fontSize: '11px', color, fontWeight: 700 }}>{Math.round(sc.similarity_score * 100)}% match</span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

// ─── File Upload ──────────────────────────────────────────────────────────────
function FileUpload({ onUploaded }) {
    const [uploading, setUploading] = useState(false);
    const [uploaded, setUploaded] = useState([]);
    const [dragOver, setDragOver] = useState(false);
    const inputRef = useRef();

    const handleFiles = async (files) => {
        if (!files || files.length === 0) return;
        setUploading(true);
        const urls = [];
        for (const file of files) {
            const fd = new FormData();
            fd.append('file', file);
            try {
                const res = await axios.post(`${API}/api/challenges/upload`, fd);
                urls.push(res.data.url || res.data.filename);
            } catch (e) { /* skip */ }
        }
        const newUploaded = [...uploaded, ...urls];
        setUploaded(newUploaded);
        onUploaded(newUploaded.join(','));
        setUploading(false);
    };

    return (
        <div
            style={{
                border: `2px dashed ${dragOver ? 'var(--accent)' : 'rgba(255,255,255,0.1)'}`,
                borderRadius: '10px', padding: '20px', textAlign: 'center', cursor: 'pointer',
                background: dragOver ? 'rgba(99,102,241,0.08)' : 'rgba(255,255,255,0.02)',
                transition: 'all 0.2s',
            }}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFiles(e.dataTransfer.files); }}
            onClick={() => inputRef.current?.click()}
        >
            <input ref={inputRef} type="file" multiple accept="image/*,.pdf,.doc,.docx" style={{ display: 'none' }} onChange={e => handleFiles(e.target.files)} />
            {uploading ? (
                <div><div className="spinner" style={{ margin: '0 auto 8px' }}></div><p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Uploading...</p></div>
            ) : uploaded.length > 0 ? (
                <div>
                    <div style={{ fontSize: '24px', marginBottom: '6px' }}>📎</div>
                    <p style={{ color: 'var(--success)', fontSize: '13px' }}>{uploaded.length} file(s) attached. Click to add more.</p>
                </div>
            ) : (
                <div>
                    <div style={{ fontSize: '32px', marginBottom: '8px' }}>☁️</div>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>Drag & drop files or click to browse</p>
                    <p style={{ color: 'var(--text-muted)', fontSize: '11px' }}>Images, PDF, Word documents accepted</p>
                </div>
            )}
        </div>
    );
}

// ─── Main Component ────────────────────────────────────────────────────────────
function SubmitChallenge() {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        title: '', description: '', district: '', domain: '',
        severity: 'Medium', urgency: 'Medium', affected_population: '', attachments: '',
    });
    const [submitting, setSubmitting] = useState(false);
    const [submittedId, setSubmittedId] = useState(null);
    const [error, setError] = useState('');
    const [analysis, setAnalysis] = useState(null);
    const [analyzing, setAnalyzing] = useState(false);
    const [dupResult, setDupResult] = useState(null);
    const [checkingDup, setCheckingDup] = useState(false);
    const [aiDone, setAiDone] = useState(false);
    const [aiApplied, setAiApplied] = useState(false);
    const formRef = useRef(null);

    const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

    const runAnalysis = async () => {
        if (!formData.title || !formData.description) {
            setError('Please fill in Title and Description before analyzing.');
            return;
        }
        setError('');
        setAnalyzing(true);
        setCheckingDup(true);
        try {
            const [aRes, dRes] = await Promise.all([
                axios.post(`${API}/api/analysis/analyze`, { title: formData.title, description: formData.description }),
                axios.post(`${API}/api/duplicates/check`, {
                    title: formData.title, description: formData.description,
                    district: formData.district, domain: formData.domain,
                }),
            ]);
            setAnalysis(aRes.data);
            setDupResult(dRes.data);
            setAiDone(true);
        } catch (e) {
            setError('AI analysis failed. You can still submit manually.');
        } finally {
            setAnalyzing(false);
            setCheckingDup(false);
        }
    };

    const applyAnalysis = useCallback(() => {
        if (!analysis) return;
        setFormData(prev => ({
            ...prev,
            domain: analysis.suggested_domain || prev.domain,
            severity: analysis.suggested_severity || prev.severity,
            urgency: analysis.suggested_urgency || prev.urgency,
        }));
        setAiApplied(true);
        // Scroll to the form so user can see the updated dropdowns
        setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    }, [analysis]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        if (!formData.title || !formData.description || !formData.district || !formData.domain) {
            setError('Please fill in all required fields.');
            return;
        }
        setSubmitting(true);
        try {
            const payload = { ...formData, affected_population: parseInt(formData.affected_population) || 0 };
            const res = await submitChallenge(payload);
            setSubmittedId(res.data.challenge_id);
            setTimeout(() => navigate(`/challenges/${res.data.challenge_id}`), 1500);
        } catch (err) {
            setError(err.response?.data?.detail || 'Failed to submit challenge. Is the backend running?');
        } finally {
            setSubmitting(false);
        }
    };

    if (submittedId) {
        return (
            <div style={{ textAlign: 'center', padding: '80px 20px' }}>
                <div style={{ fontSize: '64px', marginBottom: '20px' }}>✅</div>
                <h2 style={{ color: 'var(--success)', fontSize: '24px', marginBottom: '8px' }}>Challenge Submitted!</h2>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '8px' }}>
                    Your challenge <strong style={{ color: 'var(--accent)' }}>{submittedId}</strong> has been registered.
                </p>
                <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Redirecting to your challenge...</p>
            </div>
        );
    }

    return (
        <>
            <div className="page-header">
                <h1>Submit a Challenge</h1>
                <p>Report a societal challenge in your district for AI analysis and solution matching</p>
            </div>

            {error && <div className="alert alert-error">⚠️ {error}</div>}

            {/* AI Analysis Results */}
            {analysis && <AnalysisPanel analysis={analysis} onAccept={applyAnalysis} applied={aiApplied} />}
            {dupResult && (dupResult.is_duplicate || dupResult.similar_challenges?.length > 0) && (
                <DuplicatePanel result={dupResult} />
            )}

            <form className="form-card" onSubmit={handleSubmit} ref={formRef}>
                <div className="form-group">
                    <label className="form-label">Problem Title *</label>
                    <input type="text" name="title" className="form-input"
                        placeholder="e.g., Water shortage in village..." value={formData.title} onChange={handleChange} />
                </div>

                <div className="form-group">
                    <label className="form-label">Detailed Description *</label>
                    <textarea name="description" className="form-textarea"
                        placeholder="Describe the problem in detail — who is affected, what is the current situation, what has been tried..."
                        value={formData.description} onChange={handleChange} />
                </div>

                {/* AI Analyze Button */}
                <div style={{ marginBottom: '20px' }}>
                    <button type="button" className="btn btn-secondary" onClick={runAnalysis}
                        disabled={analyzing || checkingDup}
                        style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {analyzing ? <><div className="spinner" style={{ width: '14px', height: '14px', borderWidth: '2px' }}></div> Analyzing...</> : '🤖 Analyze with AI'}
                    </button>
                    <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '6px' }}>
                        Auto-suggest domain, severity & check for duplicates
                    </p>
                </div>

                <div className="form-row">
                    <div className="form-group">
                        <label className="form-label">District *</label>
                        <select name="district" className="form-select" value={formData.district} onChange={handleChange}>
                            <option value="">Select District</option>
                            {DISTRICTS.sort().map(d => <option key={d} value={d}>{d}</option>)}
                        </select>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Domain *</label>
                        <select name="domain" className="form-select" value={formData.domain} onChange={handleChange}>
                            <option value="">Select Domain</option>
                            {DOMAINS.sort().map(d => <option key={d} value={d}>{d}</option>)}
                        </select>
                    </div>
                </div>

                <div className="form-row">
                    <div className="form-group">
                        <label className="form-label">Severity</label>
                        <select name="severity" className="form-select" value={formData.severity} onChange={handleChange}>
                            <option value="Low">Low</option>
                            <option value="Medium">Medium</option>
                            <option value="High">High</option>
                        </select>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Urgency</label>
                        <select name="urgency" className="form-select" value={formData.urgency} onChange={handleChange}>
                            <option value="Low">Low</option>
                            <option value="Medium">Medium</option>
                            <option value="High">High</option>
                        </select>
                    </div>
                </div>

                <div className="form-group">
                    <label className="form-label">Estimated Affected Population</label>
                    <input type="number" name="affected_population" className="form-input"
                        placeholder="e.g., 5000" value={formData.affected_population} onChange={handleChange} />
                </div>

                <div className="form-group">
                    <label className="form-label">Supporting Documents / Photos (Optional)</label>
                    <FileUpload onUploaded={(urls) => setFormData(prev => ({ ...prev, attachments: urls }))} />
                </div>

                <button type="submit" className="btn btn-primary" disabled={submitting} style={{ width: '100%', marginTop: '8px' }}>
                    {submitting ? '⏳ Submitting...' : '🚀 Submit Challenge'}
                </button>
            </form>
        </>
    );
}

export default SubmitChallenge;
