import axios from 'axios';
import { LOCATIONS } from './lib/locations';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const SUPABASE_URL = (process.env.REACT_APP_SUPABASE_URL || '')
  .replace(/\/+$/, '')
  .replace(/\/rest\/v1$/, '');
const SUPABASE_ANON_KEY = process.env.REACT_APP_SUPABASE_ANON_KEY || '';

const fetchPublicRows = async (table, params) => {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    throw new Error('Configure REACT_APP_SUPABASE_URL and REACT_APP_SUPABASE_ANON_KEY in frontend/.env.');
  }

  const query = new URLSearchParams(params);
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${query}`, {
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    },
  });
  if (!response.ok) {
    throw new Error(`Supabase request failed (${response.status}).`);
  }
  return response.json();
};

// Session cookie is httpOnly and same-origin; withCredentials also covers a cross-origin API URL.
axios.defaults.withCredentials = true;

// Admin key: typed by staff on the admin screen, kept only for this browser tab (sessionStorage).
const ADMIN_KEY = 'cg_admin_key';
export const getAdminKey = () => { try { return sessionStorage.getItem(ADMIN_KEY) || ''; } catch { return ''; } };
export const setAdminKey = (k) => { try { if (k) sessionStorage.setItem(ADMIN_KEY, k); else sessionStorage.removeItem(ADMIN_KEY); } catch { /* ignore */ } };
const admin = () => ({ headers: { 'X-Admin-Key': getAdminKey() } });

export const fetchMenu = () => fetchPublicRows('menu_categories', {
  select: 'slug,name,description,image,sort_order,menu_items(slug,name,description,price,image,popular,sort_order)',
  order: 'sort_order.asc',
  'menu_items.order': 'sort_order.asc',
}).then((categories) => ({
  categories: categories.map((category) => ({
    id: category.slug,
    name: category.name,
    description: category.description,
    image: category.image,
    items: (category.menu_items || []).map((item) => ({
      id: item.slug,
      name: item.name,
      description: item.description,
      price: item.price,
      image: item.image,
      popular: item.popular,
    })),
  })),
}));
export const fetchPromos = () => fetchPublicRows('promos', {
  select: 'slug,title,description,image,tag',
}).then((promos) => ({
  promos: promos.map((promo) => ({
    id: promo.slug,
    title: promo.title,
    description: promo.description,
    image: promo.image,
    tag: promo.tag,
  })),
}));
export const fetchLocations = () => Promise.resolve({ locations: LOCATIONS });
export const placeOrder = (payload) => axios.post(`${API}/orders`, payload).then((r) => r.data);
export const fetchOrder = (orderNumber) => axios.get(`${API}/orders/${encodeURIComponent(orderNumber)}`).then((r) => r.data);
export const createCheckout = (order_number, origin_url) =>
  axios.post(`${API}/payments/checkout`, { order_number, origin_url }).then((r) => r.data);
export const demoCheckout = (order_number, card_number, origin_url) =>
  axios.post(`${API}/payments/demo-checkout`, { order_number, card_number, origin_url }).then((r) => r.data);
export const verifyAdminKey = (key) => axios.get(`${API}/admin/verify`, { headers: { 'X-Admin-Key': key } }).then((r) => r.data);
export const fetchAdminOrders = () => axios.get(`${API}/admin/orders`, admin()).then((r) => r.data);
export const fetchAdminReservations = () => axios.get(`${API}/admin/reservations`, admin()).then((r) => r.data);
export const updateOrderStatusApi = (order_number, status) =>
  axios.post(`${API}/admin/orders/${encodeURIComponent(order_number)}/status`, { status }, admin()).then((r) => r.data);
export const updateReservationStatusApi = (confirmation, status) =>
  axios.post(`${API}/admin/reservations/${encodeURIComponent(confirmation)}/status`, { status }, admin()).then((r) => r.data);
export const getPaymentStatus = (sessionId) => axios.get(`${API}/payments/status/${encodeURIComponent(sessionId)}`).then((r) => r.data);
export const placeReservation = (payload) => axios.post(`${API}/reservations`, payload).then((r) => r.data);
export const joinClub = (payload) => axios.post(`${API}/club`, payload).then((r) => r.data);
export const fetchGiftCards = () => axios.get(`${API}/giftcards`).then((r) => r.data);
export const fetchCatering = () => axios.get(`${API}/catering`).then((r) => r.data);
export const submitCateringRequest = (payload) => axios.post(`${API}/catering-requests`, payload).then((r) => r.data);
export const signup = (payload) => axios.post(`${API}/auth/signup`, payload).then((r) => r.data);
export const login = (payload) => axios.post(`${API}/auth/login`, payload).then((r) => r.data);
export const fetchAccountOrders = () => axios.get(`${API}/auth/orders`).then((r) => r.data);
export const cancelOrder = (orderNumber) =>
  axios.post(`${API}/auth/orders/${encodeURIComponent(orderNumber)}/cancel`).then((r) => r.data);
export const fetchMe = () => axios.get(`${API}/auth/me`).then((r) => r.data);
export const updateAccountProfile = (payload) => axios.patch(`${API}/auth/profile`, payload).then((r) => r.data);
export const deleteAccount = () => axios.delete(`${API}/auth/account`).then((r) => r.data);
export const logout = () => axios.post(`${API}/auth/logout`).then((r) => r.data);
export const googleSession = (tokens) =>
  axios.post(`${API}/auth/google/session`, tokens).then((r) => r.data);
