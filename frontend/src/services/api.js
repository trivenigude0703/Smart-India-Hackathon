import axios from 'axios';

const API = axios.create({
  baseURL: 'http://localhost:8000',
  headers: { 'Content-Type': 'application/json' },
});

// Stats
export const getStats = () => API.get('/api/stats/overview');

// Challenges
export const getChallenges = (params) => API.get('/api/challenges/', { params });
export const getChallenge = (id) => API.get(`/api/challenges/${id}`);
export const searchChallenges = (q) => API.get('/api/challenges/search', { params: { q } });
export const getDomains = () => API.get('/api/challenges/domains');
export const getDistricts = () => API.get('/api/challenges/districts');
export const submitChallenge = (data) => API.post('/api/challenges/', data);

// HEIs
export const getHEIs = () => API.get('/api/heis/');
export const getHEI = (id) => API.get(`/api/heis/${id}`);
export const searchHEIs = (q) => API.get('/api/heis/search', { params: { q } });

// Faculty
export const getFaculty = (heiId) => API.get('/api/faculty/', { params: heiId ? { hei_id: heiId } : {} });
export const searchFaculty = (q) => API.get('/api/faculty/search', { params: { q } });

// Students
export const getStudents = (heiId) => API.get('/api/students/', { params: heiId ? { hei_id: heiId } : {} });
export const searchStudents = (q) => API.get('/api/students/search', { params: { q } });

// Industry
export const getIndustries = () => API.get('/api/industry/');
export const getIndustry = (id) => API.get(`/api/industry/${id}`);
export const searchIndustries = (q) => API.get('/api/industry/search', { params: { q } });

// Matching
export const getMatches = (challengeId, topN = 5) => API.get(`/api/matching/challenge/${challengeId}`, { params: { top_n: topN } });

// Health
export const getHealth = () => API.get('/health');

export default API;
