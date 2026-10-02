import axios from 'axios';

const api = axios.create({ baseURL: 'https://wanderly-api-3sbs.onrender.com/api' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('wanderly_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const errorMessage = (err) => err?.response?.data?.message || err?.message || 'Something went wrong';

export default api;
