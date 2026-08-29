/* Server integration lives here. Set useMock to false when the backend is live. */
window.APP_CONFIG = { useMock: true, API_BASE_URL: 'http://localhost:3000/api' };

(function () {
  const config = window.APP_CONFIG;
  const KEYS = { token: 'citycare_access_token', user: 'citycare_user', complaints: 'citycare_complaints', notifications: 'citycare_notifications' };
  const seedComplaints = [
    { id: 1024, title: 'Garbage Overflow', description: 'Garbage has not been collected for three days and is overflowing near the market area.', location: 'Sector 62, Noida', latitude: 28.6139, longitude: 77.209, complaintPhoto: 'garbage.svg', resolutionPhoto: null, status: 'Pending', createdAt: '18 Aug 2026', userName: 'Citizen', userId: 'USER001', resolvedAt: null, resolvedBy: null },
    { id: 1025, title: 'Broken Street Light', description: 'A street light is not working near the residential lane, creating safety concerns.', location: 'Green Park, Delhi', latitude: 28.5511, longitude: 77.2049, complaintPhoto: 'street-light.svg', resolutionPhoto: null, status: 'In Progress', createdAt: '16 Aug 2026', userName: 'Ritika', userId: 'USER002', resolvedAt: null, resolvedBy: null },
    { id: 1026, title: 'Water Leakage', description: 'Pipeline leakage has caused water accumulation on the road and nearby houses.', location: 'Dwarka Sector 10, Delhi', latitude: 28.5951, longitude: 77.0513, complaintPhoto: 'water-leakage.svg', resolutionPhoto: null, status: 'Pending', createdAt: '14 Aug 2026', userName: 'Amit', userId: 'USER003', resolvedAt: null, resolvedBy: null },
    { id: 1027, title: 'Open Drain', description: 'An open drainage canal is exposed and needs urgent coverage for public safety.', location: 'Saket, New Delhi', latitude: 28.5245, longitude: 77.2044, complaintPhoto: 'open-drain.svg', resolutionPhoto: 'resolved-drain.svg', status: 'Resolved', createdAt: '11 Aug 2026', userName: 'Neha', userId: 'USER004', resolvedAt: '20 Aug 2026', resolvedBy: 'Authority Admin' },
    { id: 1028, title: 'Damaged Public Property', description: 'A public bench has been damaged and is unsafe for citizens in the park.', location: 'Lajpat Nagar, Delhi', latitude: 28.5668, longitude: 77.2423, complaintPhoto: 'property.svg', resolutionPhoto: null, status: 'In Progress', createdAt: '09 Aug 2026', userName: 'Karan', userId: 'USER005', resolvedAt: null, resolvedBy: null },
    { id: 1029, title: 'Road Damage', description: 'Large potholes on the road are creating traffic issues and safety hazards.', location: 'Patel Nagar, Delhi', latitude: 28.6466, longitude: 77.1763, complaintPhoto: 'road.svg', resolutionPhoto: 'resolved-road.svg', status: 'Resolved', createdAt: '06 Aug 2026', userName: 'Shivam', userId: 'USER006', resolvedAt: '22 Aug 2026', resolvedBy: 'Authority Admin' }
  ];
  const pause = value => new Promise(resolve => setTimeout(() => resolve(value), 160));
  const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch { return fallback; } };
  const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));
  const seed = () => { if (!localStorage.getItem(KEYS.complaints)) write(KEYS.complaints, seedComplaints); if (!localStorage.getItem(KEYS.notifications)) write(KEYS.notifications, []); };
  const request = async (path, options = {}) => {
    const headers = { ...(options.headers || {}) }; const token = localStorage.getItem(KEYS.token); if (token) headers.Authorization = `Bearer ${token}`;
    if (!(options.body instanceof FormData)) headers['Content-Type'] = 'application/json';
    const response = await fetch(`${config.API_BASE_URL}${path}`, { ...options, headers, body: options.body && !(options.body instanceof FormData) && typeof options.body !== 'string' ? JSON.stringify(options.body) : options.body });
    if (!response.ok) throw new Error((await response.json().catch(() => ({}))).message || 'Server request failed.');
    return response.status === 204 ? null : response.json();
  };
  const mock = {
    async login(email, password) { if (email.trim().toLowerCase() !== 'admin@gmail.com' || password !== '123456') throw new Error('Invalid email or password'); const user = { id: 'AUTH001', name: 'Authority Admin', email, role: 'Authority' }; localStorage.setItem(KEYS.token, 'mock-authority-token'); write(KEYS.user, user); return pause({ user, token: 'mock-authority-token' }); },
    async complaints() { seed(); return pause(read(KEYS.complaints, [])); }, async complaint(id) { seed(); return pause(read(KEYS.complaints, []).find(x => Number(x.id) === Number(id)) || null); },
    async updateComplaint(id, payload) { seed(); const all = read(KEYS.complaints, []); const i = all.findIndex(x => Number(x.id) === Number(id)); if (i < 0) throw new Error('Complaint not found.'); all[i] = { ...all[i], ...payload }; write(KEYS.complaints, all); return pause(all[i]); },
    async notifications() { seed(); return pause(read(KEYS.notifications, [])); }, async notify(payload) { seed(); const notices = read(KEYS.notifications, []); const notice = { id: Date.now(), createdAt: new Date().toISOString(), read: false, ...payload }; write(KEYS.notifications, [notice, ...notices]); return pause(notice); }
  };
  window.Auth = {
    login: (email, password) => config.useMock ? mock.login(email, password) : request('/auth/login', { method: 'POST', body: { email, password } }).then(data => { localStorage.setItem(KEYS.token, data.token); write(KEYS.user, data.user); return data; }),
    isAuthenticated: () => Boolean(localStorage.getItem(KEYS.token)), user: () => read(KEYS.user, null), logout: () => { localStorage.removeItem(KEYS.token); localStorage.removeItem(KEYS.user); }, requireAuth: () => { if (!localStorage.getItem(KEYS.token)) window.location.replace('index.html'); }
  };
  window.CityCareAPI = {
    getComplaints: () => config.useMock ? mock.complaints() : request('/complaints'), getComplaint: id => config.useMock ? mock.complaint(id) : request(`/complaints/${id}`),
    updateComplaint: (id, data) => config.useMock ? mock.updateComplaint(id, data) : request(`/complaints/${id}`, { method: 'PATCH', body: data }),
    uploadResolution: (id, file) => config.useMock ? mock.updateComplaint(id, { resolutionPhoto: URL.createObjectURL(file) }) : (() => { const form = new FormData(); form.append('photo', file); return request(`/complaints/${id}/resolution-photo`, { method: 'POST', body: form }); })(),
    getNotifications: () => config.useMock ? mock.notifications() : request('/notifications'), createNotification: data => config.useMock ? mock.notify(data) : request('/notifications', { method: 'POST', body: data })
  };
})();
