import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getChallenges, searchChallenges, getDomains } from '../services/api';
import { useAuth } from '../context/AuthContext';

function Challenges() {
    const { user } = useAuth();
    const isHEI = ['HEI', 'Faculty', 'Student'].includes(user?.role);
    const [challenges, setChallenges] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [activeSeverity, setActiveSeverity] = useState('');
    const [activeDomain, setActiveDomain] = useState('');
    const [domains, setDomains] = useState([]);

    useEffect(() => {
        getDomains().then(res => setDomains(res.data)).catch(() => { });
        fetchChallenges();
    }, []);

    useEffect(() => {
        fetchChallenges();
    }, [activeSeverity, activeDomain]);

    const fetchChallenges = () => {
        setLoading(true);
        const params = {};
        if (activeSeverity) params.severity = activeSeverity;
        if (activeDomain) params.domain = activeDomain;
        getChallenges(params)
            .then(res => setChallenges(res.data))
            .catch(console.error)
            .finally(() => setLoading(false));
    };

    const handleSearch = (e) => {
        const q = e.target.value;
        setSearchQuery(q);
        if (q.length >= 2) {
            setLoading(true);
            searchChallenges(q)
                .then(res => setChallenges(res.data))
                .catch(console.error)
                .finally(() => setLoading(false));
        } else if (q.length === 0) {
            fetchChallenges();
        }
    };

    const getSeverityClass = (severity) => {
        switch (severity?.toLowerCase()) {
            case 'high': return 'badge-severity-high';
            case 'medium': return 'badge-severity-medium';
            case 'low': return 'badge-severity-low';
            default: return 'badge-domain';
        }
    };

    const displayedChallenges = isHEI
        ? challenges.filter(c => c.status && (c.status.includes('Assigned') || c.status === 'Validated'))
        : challenges;

    return (
        <>
            <div className="page-header">
                <h1>{isHEI ? '🎓 Assigned Government Challenges' : 'Societal Challenges'}</h1>
                <p>
                    {isHEI
                        ? `Showing ${displayedChallenges.length} challenges officially assigned by Government to HEI institutions.`
                        : `Browse and search ${displayedChallenges.length} challenges across Jharkhand districts`}
                </p>
            </div>

            <div className="search-bar">
                <div className="search-input-wrap">
                    <span className="search-icon">🔍</span>
                    <input
                        type="text"
                        className="search-input"
                        placeholder="Search challenges by title or description..."
                        value={searchQuery}
                        onChange={handleSearch}
                    />
                </div>
            </div>

            {/* Severity row */}
            <div style={{ marginBottom: '10px' }}>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 600, marginBottom: '8px' }}>Severity</div>
                <div className="filter-pills">
                    <button
                        className={`filter-pill ${activeSeverity === '' ? 'active' : ''}`}
                        onClick={() => setActiveSeverity('')}
                    >All</button>
                    {['High', 'Medium', 'Low'].map(s => (
                        <button
                            key={s}
                            className={`filter-pill ${activeSeverity === s ? 'active' : ''}`}
                            onClick={() => setActiveSeverity(activeSeverity === s ? '' : s)}
                        >{s}</button>
                    ))}
                </div>
            </div>

            {/* Domain row — horizontally scrollable */}
            <div style={{ marginBottom: '20px' }}>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 600, marginBottom: '8px' }}>Domain</div>
                <div className="filter-pills">
                    <button
                        className={`filter-pill ${activeDomain === '' ? 'active' : ''}`}
                        onClick={() => setActiveDomain('')}
                    >All</button>
                    {domains.map(d => (
                        <button
                            key={d}
                            className={`filter-pill ${activeDomain === d ? 'active' : ''}`}
                            onClick={() => setActiveDomain(activeDomain === d ? '' : d)}
                        >{d}</button>
                    ))}
                </div>
            </div>

            {loading ? (
                <div className="loading"><div className="spinner"></div> Loading challenges...</div>
            ) : displayedChallenges.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-icon">🔍</div>
                    <h3>No assigned challenges found</h3>
                    <p>{isHEI ? 'No challenges have been assigned to your institution yet.' : 'Try adjusting your search or filters'}</p>
                </div>
            ) : (
                <div className="cards-grid">
                    {displayedChallenges.map(c => (
                        <Link to={`/challenges/${c.challenge_id}`} key={c.challenge_id} className="card" style={{ textDecoration: 'none' }}>
                            <div className="card-header">
                                <span className="card-id">{c.challenge_id}</span>
                                <span className={`badge ${getSeverityClass(c.severity)}`}>{c.severity}</span>
                            </div>
                            <div className="card-title">{c.title}</div>
                            <div className="card-description">{c.description}</div>
                            {(c.assigned_hei_name || (c.status && c.status.includes('Assigned'))) && (
                                <div style={{
                                    marginTop: 10, marginBottom: 4,
                                    padding: '6px 10px',
                                    background: 'rgba(52,211,153,0.12)',
                                    border: '1px solid rgba(52,211,153,0.3)',
                                    borderRadius: 8,
                                    fontSize: 12,
                                    color: '#34d399',
                                    fontWeight: 600,
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 6
                                }}>
                                    <span>🎓</span> Assigned HEI: <strong>{c.assigned_hei_name || c.status.replace('Assigned to ', '').split(' (')[0]}</strong>
                                </div>
                            )}
                            {(c.lead_faculty_name || (c.status && c.status.includes('('))) && (
                                <div style={{
                                    marginBottom: 4,
                                    padding: '4px 10px',
                                    background: 'rgba(167,139,250,0.12)',
                                    border: '1px solid rgba(167,139,250,0.3)',
                                    borderRadius: 8,
                                    fontSize: 12,
                                    color: '#a78bfa',
                                    fontWeight: 600,
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 6
                                }}>
                                    <span>👨‍🏫</span> Lead Faculty: <strong>{c.lead_faculty_name || c.status.split('(')[1]?.split(')')[0]}</strong>
                                </div>
                            )}
                            <div className="card-footer">
                                <span className="badge badge-district">📍 {c.district}</span>
                                <span className="badge badge-domain">{c.domain}</span>
                                <span className="badge badge-status">👥 {c.affected_population?.toLocaleString()}</span>
                            </div>
                        </Link>
                    ))}
                </div>
            )}
        </>
    );
}

export default Challenges;
