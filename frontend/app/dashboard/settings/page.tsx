'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Settings, User, Lock, Bell, Save } from 'lucide-react';
import { useToast } from '@/components/ui/toast';
import { usersApi } from '@/services/api';

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('profile');
  const { showToast } = useToast();
  const [userId, setUserId] = useState<number | null>(null);

  // Profile Settings State
  const [profileData, setProfileData] = useState({
    fullName: '',
    email: '',
    phone: '',
    role: ''
  });
  const [profileSaving, setProfileSaving] = useState(false);

  // Security Settings State
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [passwordSaving, setPasswordSaving] = useState(false);

  // Notification Settings State
  const [notificationSettings, setNotificationSettings] = useState({
    emailNotifications: true,
    newConversations: true,
    escalationAlerts: true,
    dailyDigest: false,
    weeklyReport: false
  });
  const [notificationSaving, setNotificationSaving] = useState(false);

  // System Settings State
  const [systemSettings, setSystemSettings] = useState({
    apiEndpoint: 'http://localhost:5000/api',
    aiConfidenceThreshold: 70,
    darkMode: false,
    autoRefresh: true,
    refreshInterval: 30
  });
  const [systemSaving, setSystemSaving] = useState(false);

  useEffect(() => {
    loadUserProfile();
    loadSettings();
  }, []);

  const loadUserProfile = async () => {
    // Get user from localStorage (stored after login)
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      const user = JSON.parse(storedUser);
      setUserId(user.id);

      // Fetch fresh data from backend
      try {
        const response = await usersApi.getById(user.id);
        const userData = response.data;
        setProfileData({
          fullName: userData.fullName || '',
          email: userData.email || '',
          phone: userData.phone || '',
          role: userData.role || ''
        });
      } catch (error) {
        console.error('Failed to load user profile from API', error);
        // Fallback to localStorage data
        setProfileData({
          fullName: user.fullName || '',
          email: user.email || '',
          phone: user.phone || '',
          role: user.role || ''
        });
      }
    }
  };

  const loadSettings = () => {
    // Load settings from localStorage
    const savedNotifications = localStorage.getItem('notificationSettings');
    if (savedNotifications) {
      setNotificationSettings(JSON.parse(savedNotifications));
    }

    const savedSystem = localStorage.getItem('systemSettings');
    if (savedSystem) {
      setSystemSettings(JSON.parse(savedSystem));
    }
  };

  const handleProfileSave = async () => {
    if (!userId) {
      showToast('User not found', 'error');
      return;
    }

    setProfileSaving(true);
    try {
      await usersApi.updateProfile(userId, {
        fullName: profileData.fullName,
        email: profileData.email,
        phone: profileData.phone
      });

      // Update localStorage with new data
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      localStorage.setItem('user', JSON.stringify({ ...user, ...profileData }));

      showToast('Profile updated successfully', 'success');
    } catch (error) {
      console.error('Failed to update profile', error);
      showToast('Failed to update profile', 'error');
    } finally {
      setProfileSaving(false);
    }
  };

  const handlePasswordSave = async () => {
    if (!userId) {
      showToast('User not found', 'error');
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      showToast('Passwords do not match', 'error');
      return;
    }

    if (passwordData.newPassword.length < 6) {
      showToast('Password must be at least 6 characters', 'error');
      return;
    }

    setPasswordSaving(true);
    try {
      await usersApi.changePassword(userId, {
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword
      });

      showToast('Password updated successfully', 'success');
      setPasswordData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });
    } catch (error: any) {
      console.error('Failed to update password', error);
      const errorMessage = error.response?.data?.error || 'Failed to update password';
      showToast(errorMessage, 'error');
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleNotificationSave = async () => {
    setNotificationSaving(true);
    try {
      // In real app, this would call API
      // await settingsApi.updateNotifications(notificationSettings);

      localStorage.setItem('notificationSettings', JSON.stringify(notificationSettings));
      showToast('Notification preferences saved', 'success');
    } catch (error) {
      console.error('Failed to save notification settings', error);
      showToast('Failed to save notification settings', 'error');
    } finally {
      setNotificationSaving(false);
    }
  };

  const handleSystemSave = async () => {
    setSystemSaving(true);
    try {
      // In real app, this would call API
      // await settingsApi.updateSystem(systemSettings);

      localStorage.setItem('systemSettings', JSON.stringify(systemSettings));
      showToast('System settings saved', 'success');
    } catch (error) {
      console.error('Failed to save system settings', error);
      showToast('Failed to save system settings', 'error');
    } finally {
      setSystemSaving(false);
    }
  };

  return (
    <div className="p-8 bg-gradient-to-br from-gray-50 to-blue-50 min-h-screen">
      <div className="mb-8">
        <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
          Settings
        </h1>
        <p className="text-gray-600 mt-2 flex items-center gap-2">
          <Settings className="h-4 w-4" />
          Manage your account settings and preferences
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Settings Tabs */}
        <div className="space-y-2">
          <Button
            variant={activeTab === 'profile' ? 'default' : 'ghost'}
            className="w-full justify-start"
            onClick={() => setActiveTab('profile')}
          >
            <User className="mr-2 h-4 w-4" />
            Profile
          </Button>
          <Button
            variant={activeTab === 'security' ? 'default' : 'ghost'}
            className="w-full justify-start"
            onClick={() => setActiveTab('security')}
          >
            <Lock className="mr-2 h-4 w-4" />
            Security
          </Button>
          <Button
            variant={activeTab === 'notifications' ? 'default' : 'ghost'}
            className="w-full justify-start"
            onClick={() => setActiveTab('notifications')}
          >
            <Bell className="mr-2 h-4 w-4" />
            Notifications
          </Button>
          <Button
            variant={activeTab === 'system' ? 'default' : 'ghost'}
            className="w-full justify-start"
            onClick={() => setActiveTab('system')}
          >
            <Settings className="mr-2 h-4 w-4" />
            System
          </Button>
        </div>

        {/* Settings Content */}
        <div className="lg:col-span-3">
          {activeTab === 'profile' && (
            <Card className="hover:shadow-lg transition-all duration-300">
              <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50">
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5 text-blue-600" />
                  Profile Settings
                </CardTitle>
                <CardDescription>Update your profile information</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 pt-6">
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <Input
                    placeholder="Your full name"
                    value={profileData.fullName}
                    onChange={(e) => setProfileData({ ...profileData, fullName: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    Email <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="email"
                    placeholder="your@email.com"
                    value={profileData.email}
                    onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">Phone</label>
                  <Input
                    type="tel"
                    placeholder="+91 9876543210"
                    value={profileData.phone}
                    onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">Role</label>
                  <Input disabled value={profileData.role} className="bg-gray-50" />
                  <p className="text-xs text-gray-500 mt-1">Contact admin to change your role</p>
                </div>
                <Button
                  onClick={handleProfileSave}
                  disabled={profileSaving}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  <Save className="h-4 w-4 mr-2" />
                  {profileSaving ? 'Saving...' : 'Save Changes'}
                </Button>
              </CardContent>
            </Card>
          )}

          {activeTab === 'security' && (
            <Card className="hover:shadow-lg transition-all duration-300">
              <CardHeader className="bg-gradient-to-r from-red-50 to-orange-50">
                <CardTitle className="flex items-center gap-2">
                  <Lock className="h-5 w-5 text-red-600" />
                  Security Settings
                </CardTitle>
                <CardDescription>Manage your password and security</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 pt-6">
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    Current Password <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="password"
                    placeholder="••••••••"
                    value={passwordData.currentPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    New Password <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="password"
                    placeholder="••••••••"
                    value={passwordData.newPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                  />
                  <p className="text-xs text-gray-500 mt-1">Minimum 6 characters</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    Confirm New Password <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="password"
                    placeholder="••••••••"
                    value={passwordData.confirmPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                  />
                </div>
                <Button
                  onClick={handlePasswordSave}
                  disabled={passwordSaving}
                  className="bg-red-600 hover:bg-red-700"
                >
                  <Lock className="h-4 w-4 mr-2" />
                  {passwordSaving ? 'Updating...' : 'Update Password'}
                </Button>
              </CardContent>
            </Card>
          )}

          {activeTab === 'notifications' && (
            <Card className="hover:shadow-lg transition-all duration-300">
              <CardHeader className="bg-gradient-to-r from-purple-50 to-pink-50">
                <CardTitle className="flex items-center gap-2">
                  <Bell className="h-5 w-5 text-purple-600" />
                  Notification Preferences
                </CardTitle>
                <CardDescription>Configure how you receive notifications</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6 pt-6">
                <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">Email Notifications</p>
                    <p className="text-sm text-gray-600">Receive email alerts for escalations</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      checked={notificationSettings.emailNotifications}
                      onChange={(e) => setNotificationSettings({ ...notificationSettings, emailNotifications: e.target.checked })}
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>

                <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">New Conversations</p>
                    <p className="text-sm text-gray-600">Get notified of new conversations</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      checked={notificationSettings.newConversations}
                      onChange={(e) => setNotificationSettings({ ...notificationSettings, newConversations: e.target.checked })}
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>

                <div className="flex items-center justify-between p-4 bg-orange-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">Escalation Alerts</p>
                    <p className="text-sm text-gray-600">Urgent escalation notifications</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      checked={notificationSettings.escalationAlerts}
                      onChange={(e) => setNotificationSettings({ ...notificationSettings, escalationAlerts: e.target.checked })}
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>

                <div className="flex items-center justify-between p-4 bg-purple-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">Daily Digest</p>
                    <p className="text-sm text-gray-600">Summary of daily activities</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      checked={notificationSettings.dailyDigest}
                      onChange={(e) => setNotificationSettings({ ...notificationSettings, dailyDigest: e.target.checked })}
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>

                <div className="flex items-center justify-between p-4 bg-indigo-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">Weekly Report</p>
                    <p className="text-sm text-gray-600">Weekly performance summary</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      checked={notificationSettings.weeklyReport}
                      onChange={(e) => setNotificationSettings({ ...notificationSettings, weeklyReport: e.target.checked })}
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>

                <Button
                  onClick={handleNotificationSave}
                  disabled={notificationSaving}
                  className="bg-purple-600 hover:bg-purple-700"
                >
                  <Save className="h-4 w-4 mr-2" />
                  {notificationSaving ? 'Saving...' : 'Save Preferences'}
                </Button>
              </CardContent>
            </Card>
          )}

          {activeTab === 'system' && (
            <Card className="hover:shadow-lg transition-all duration-300">
              <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50">
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5 text-green-600" />
                  System Settings
                </CardTitle>
                <CardDescription>Configure system-wide settings</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 pt-6">
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">API Endpoint</label>
                  <Input
                    placeholder="https://api.example.com"
                    value={systemSettings.apiEndpoint}
                    onChange={(e) => setSystemSettings({ ...systemSettings, apiEndpoint: e.target.value })}
                  />
                  <p className="text-xs text-gray-500 mt-1">Backend API base URL</p>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    Default AI Confidence Threshold (%)
                  </label>
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    placeholder="70"
                    value={systemSettings.aiConfidenceThreshold}
                    onChange={(e) => setSystemSettings({ ...systemSettings, aiConfidenceThreshold: parseInt(e.target.value) })}
                  />
                  <p className="text-xs text-gray-500 mt-1">Conversations below this threshold will be escalated</p>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    Auto Refresh Interval (seconds)
                  </label>
                  <Input
                    type="number"
                    min="10"
                    max="300"
                    placeholder="30"
                    value={systemSettings.refreshInterval}
                    onChange={(e) => setSystemSettings({ ...systemSettings, refreshInterval: parseInt(e.target.value) })}
                  />
                  <p className="text-xs text-gray-500 mt-1">How often to refresh dashboard data</p>
                </div>

                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">Dark Mode</p>
                    <p className="text-sm text-gray-600">Use dark theme (Coming soon)</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      checked={systemSettings.darkMode}
                      onChange={(e) => setSystemSettings({ ...systemSettings, darkMode: e.target.checked })}
                      disabled
                    />
                    <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600 opacity-50"></div>
                  </label>
                </div>

                <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">Auto Refresh</p>
                    <p className="text-sm text-gray-600">Automatically refresh dashboard data</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      checked={systemSettings.autoRefresh}
                      onChange={(e) => setSystemSettings({ ...systemSettings, autoRefresh: e.target.checked })}
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>

                <Button
                  onClick={handleSystemSave}
                  disabled={systemSaving}
                  className="bg-green-600 hover:bg-green-700"
                >
                  <Save className="h-4 w-4 mr-2" />
                  {systemSaving ? 'Saving...' : 'Save Settings'}
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
