import axios from "axios";

const API_BASE_URL = "http://localhost:5000/api";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth
export const register = (data) => api.post("/auth/register", data);
export const login = (data) => api.post("/auth/login", data);
export const getCurrentUser = () => api.get("/auth/me");

// Follow
export const getSuggestedUsers = () => api.get("/follow/suggestions");
export const searchUsers = (query) => api.get(`/follow/search?query=${query}`);
export const sendFollowRequest = (userId) => api.post(`/follow/request/${userId}`);
export const acceptFollowRequest = (userId) => api.post(`/follow/accept/${userId}`);
export const rejectFollowRequest = (userId) => api.post(`/follow/reject/${userId}`);
export const unfollowUser = (userId) => api.post(`/follow/unfollow/${userId}`);
export const cancelFollowRequest = (userId) => api.delete(`/follow/cancel/${userId}`);
export const getPendingRequests = () => api.get("/follow/pending");
export const getSentRequests = () => api.get("/follow/sent");
export const getFollowingUsers = () => api.get("/follow/following");
export const getFollowers = () => api.get("/follow/followers");

// Chat
export const getConversations = () => api.get("/chat/conversations");
export const getMessages = (userId) => api.get(`/chat/messages/${userId}`);
export const deleteConversation = (userId) => api.post(`/chat/delete/${userId}`);
export const recoverConversation = (userId) => api.post(`/chat/recover/${userId}`);

export default api;

