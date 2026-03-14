import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://localhost:5001/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('authToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle errors
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Redirect to login
      if (typeof window !== 'undefined') {
        localStorage.removeItem('authToken');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default apiClient;

// API Service Methods
export const authApi = {
  login: (email: string, password: string) =>
    apiClient.post('/users/login', { email, password }),

  getCurrentUser: () =>
    apiClient.get('/users/me'),
};

export const dashboardApi = {
  getStats: () =>
    apiClient.get('/reports/dashboard'),

  getConversationTrends: (days: number = 7) =>
    apiClient.get(`/reports/conversation-trends?days=${days}`),

  getSessionActivity: () =>
    apiClient.get('/reports/session-activity'),
};

export const conversationsApi = {
  getAll: (status?: string, assignedUserId?: number) => {
    const params = new URLSearchParams();
    if (status) params.append('status', status);
    if (assignedUserId) params.append('assignedUserId', assignedUserId.toString());
    return apiClient.get(`/conversations?${params}`);
  },

  getById: (id: number) =>
    apiClient.get(`/conversations/${id}`),

  sendMessage: (id: number, content: string, messageType: string = 'text') =>
    apiClient.post(`/conversations/${id}/send-message`, { content, messageType }),

  updateStatus: (id: number, status: string) =>
    apiClient.put(`/conversations/${id}/status`, { status }),

  close: (id: number) =>
    apiClient.post(`/conversations/${id}/close`),
};

export const messagesApi = {
  getByConversation: (conversationId: number, limit: number = 50) =>
    apiClient.get(`/messages/conversation/${conversationId}?limit=${limit}`),
};

export const escalationsApi = {
  getAll: (status?: string, escalatedToUserId?: number) => {
    const params = new URLSearchParams();
    if (status) params.append('status', status);
    if (escalatedToUserId) params.append('escalatedToUserId', escalatedToUserId.toString());
    return apiClient.get(`/escalations?${params}`);
  },

  create: (data: any) =>
    apiClient.post('/escalations', data),

  resolve: (id: number, resolutionNotes?: string) =>
    apiClient.post(`/escalations/${id}/resolve`, { resolutionNotes }),
};

export const escalationRulesApi = {
  getAll: () =>
    apiClient.get('/escalationrules'),

  getById: (id: number) =>
    apiClient.get(`/escalationrules/${id}`),

  create: (data: any) =>
    apiClient.post('/escalationrules', data),

  update: (id: number, data: any) =>
    apiClient.put(`/escalationrules/${id}`, data),

  delete: (id: number) =>
    apiClient.delete(`/escalationrules/${id}`),

  toggleActive: (id: number, isActive: boolean) =>
    apiClient.patch(`/escalationrules/${id}/toggle`, { isActive }),
};

export const sessionsApi = {
  getAll: (isActive?: boolean) => {
    const params = isActive !== undefined ? `?isActive=${isActive}` : '';
    return apiClient.get(`/whatsappsessions${params}`);
  },

  getById: (id: number) =>
    apiClient.get(`/whatsappsessions/${id}`),

  create: (data: any) =>
    apiClient.post('/whatsappsessions', data),

  update: (id: number, data: any) =>
    apiClient.put(`/whatsappsessions/${id}`, data),

  delete: (id: number) =>
    apiClient.delete(`/whatsappsessions/${id}`),
};

export const usersApi = {
  getAll: (isActive?: boolean, role?: string) => {
    const params = new URLSearchParams();
    if (isActive !== undefined) params.append('isActive', isActive.toString());
    if (role) params.append('role', role);
    return apiClient.get(`/users?${params}`);
  },

  getById: (id: number) =>
    apiClient.get(`/users/${id}`),

  create: (data: any) =>
    apiClient.post('/users', data),

  update: (id: number, data: any) =>
    apiClient.put(`/users/${id}`, data),

  delete: (id: number) =>
    apiClient.delete(`/users/${id}`),

  updateProfile: (id: number, data: { fullName: string; email: string; phone?: string }) =>
    apiClient.put(`/users/${id}`, data),

  changePassword: (id: number, data: { currentPassword: string; newPassword: string }) =>
    apiClient.post(`/users/${id}/change-password`, data),
};

export const teamsApi = {
  getAll: (isActive?: boolean) => {
    const params = isActive !== undefined ? `?isActive=${isActive}` : '';
    return apiClient.get(`/teams${params}`);
  },

  getById: (id: number) =>
    apiClient.get(`/teams/${id}`),

  create: (data: any) =>
    apiClient.post('/teams', data),

  update: (id: number, data: any) =>
    apiClient.put(`/teams/${id}`, data),

  delete: (id: number) =>
    apiClient.delete(`/teams/${id}`),

  // Team Members Management
  getMembers: (teamId: number) =>
    apiClient.get(`/teams/${teamId}/members`),

  getAvailableUsers: (teamId: number) =>
    apiClient.get(`/teams/${teamId}/available-users`),

  addMember: (teamId: number, data: { userId: number; roleInTeam: string; managerId?: number }) =>
    apiClient.post(`/teams/${teamId}/members`, data),

  updateMember: (teamId: number, memberId: number, data: { roleInTeam?: string; managerId?: number }) =>
    apiClient.put(`/teams/${teamId}/members/${memberId}`, data),

  removeMember: (teamId: number, userId: number) =>
    apiClient.delete(`/teams/${teamId}/members/${userId}`),

  getHierarchy: (teamId: number) =>
    apiClient.get(`/teams/${teamId}/tree`),
};

// Notifications API
export const notificationsApi = {
  // Get notifications for a user
  getUserNotifications: (userId: number, unreadOnly: boolean = false, limit: number = 50) =>
    apiClient.get(`/notifications/user/${userId}?unreadOnly=${unreadOnly}&limit=${limit}`),

  // Get unread count
  getUnreadCount: (userId: number) =>
    apiClient.get(`/notifications/user/${userId}/unread-count`),

  // Mark single notification as read
  markAsRead: (notificationId: number) =>
    apiClient.post(`/notifications/${notificationId}/read`),

  // Mark all as read
  markAllAsRead: (userId: number) =>
    apiClient.post(`/notifications/user/${userId}/read-all`),

  // Mark conversation as viewed (for unread tracking)
  markConversationViewed: (conversationId: number, userId: number) =>
    apiClient.post(`/notifications/conversation/${conversationId}/view?userId=${userId}`),

  // Get unread message count for a conversation
  getConversationUnreadCount: (conversationId: number, userId: number) =>
    apiClient.get(`/notifications/conversation/${conversationId}/unread?userId=${userId}`),

  // Get all unread conversations for a user
  getUnreadConversations: (userId: number) =>
    apiClient.get(`/notifications/user/${userId}/unread-conversations`),
};
