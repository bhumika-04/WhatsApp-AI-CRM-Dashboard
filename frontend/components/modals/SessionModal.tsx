'use client';

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, XCircle, Wifi, Copy, ExternalLink } from 'lucide-react';
import axios from 'axios';
import { useToast } from '@/components/ui/toast';

interface SessionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: SessionFormData) => Promise<void>;
  session?: any;
  users?: any[];
}

export interface SessionFormData {
  phoneNumber: string;
  provider: 'Interakt' | 'Meta';
  apiKey: string;
  assignedUserId: number | null;
  autoReplyEnabled: boolean;
}

type ConnectionStatus = 'idle' | 'testing' | 'success' | 'error';

export function SessionModal({ open, onOpenChange, onSubmit, session, users = [] }: SessionModalProps) {
  const [loading, setLoading] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('idle');
  const [connectionMessage, setConnectionMessage] = useState('');
  const { showToast } = useToast();
  const [formData, setFormData] = useState<SessionFormData>({
    phoneNumber: '',
    provider: 'Interakt',
    apiKey: '',
    assignedUserId: null,
    autoReplyEnabled: true,
  });

  const webhookUrl = formData.provider === 'Interakt'
    ? 'https://6a514fbdd5f9.ngrok-free.app/api/webhook/interakt'
    : 'https://6a514fbdd5f9.ngrok-free.app/api/webhook/meta';

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    showToast(`${label} copied to clipboard`, 'success');
  };

  useEffect(() => {
    if (session) {
      setFormData({
        phoneNumber: session.phoneNumber || '',
        provider: session.provider || 'Interakt',
        apiKey: session.apiKey || '',
        assignedUserId: session.assignedUserId || null,
        autoReplyEnabled: session.autoReplyEnabled ?? true,
      });
    } else {
      setFormData({
        phoneNumber: '',
        provider: 'Interakt',
        apiKey: '',
        assignedUserId: null,
        autoReplyEnabled: true,
      });
    }
    setConnectionStatus('idle');
    setConnectionMessage('');
  }, [session, open]);

  const handleTestConnection = async () => {
    if (!formData.apiKey) {
      setConnectionStatus('error');
      setConnectionMessage('Please enter an API key');
      return;
    }

    setConnectionStatus('testing');
    setConnectionMessage('Testing connection...');

    try {
      const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

      // Build payload matching backend TestConnectionRequest DTO
      const payload: any = {
        Provider: formData.provider, // Capital P to match backend DTO
      };

      if (formData.provider === 'Interakt') {
        payload.ApiKey = formData.apiKey; // Capital A to match backend DTO
      } else if (formData.provider === 'Meta') {
        // For Meta, we need to split the apiKey or get separate fields
        // For now, assume apiKey contains all Meta credentials (you may need to adjust your form)
        payload.MetaPhoneNumberId = formData.apiKey; // Adjust as needed
        payload.MetaBusinessAccountId = ''; // Add if needed
        payload.MetaAccessToken = formData.apiKey; // Adjust as needed
      }

      const response = await axios.post(`${API_BASE_URL}/WhatsAppSessions/test-connection`, payload);

      if (response.data.success) {
        setConnectionStatus('success');
        setConnectionMessage(response.data.message || 'Connection successful! API credentials are valid.');
      } else {
        setConnectionStatus('error');
        setConnectionMessage(response.data.message || 'Connection failed');
      }
    } catch (error: any) {
      setConnectionStatus('error');
      setConnectionMessage(
        error.response?.data?.message ||
        'Failed to connect. Please check your API key and try again.'
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSubmit(formData);
      onOpenChange(false);
    } catch (error) {
      console.error('Failed to save session', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader onClose={() => onOpenChange(false)}>
          <DialogTitle>{session ? 'Edit Session' : 'Add New Session'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <DialogBody>
            <div className="space-y-4">
              {/* Phone Number */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Phone Number <span className="text-red-500">*</span>
                </label>
                <Input
                  type="text"
                  value={formData.phoneNumber}
                  onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                  placeholder="e.g., +919876543210"
                  required
                  disabled={loading}
                />
              </div>

              {/* Provider */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Provider <span className="text-red-500">*</span>
                </label>
                <div className="flex gap-4">
                  <label className="flex items-center cursor-pointer">
                    <input
                      type="radio"
                      name="provider"
                      value="Interakt"
                      checked={formData.provider === 'Interakt'}
                      onChange={(e) => {
                        setFormData({ ...formData, provider: e.target.value as 'Interakt' | 'Meta' });
                        setConnectionStatus('idle');
                      }}
                      className="w-4 h-4 text-blue-600 mr-2"
                      disabled={loading}
                    />
                    <Badge variant="outline">Interakt</Badge>
                  </label>
                  <label className="flex items-center cursor-pointer">
                    <input
                      type="radio"
                      name="provider"
                      value="Meta"
                      checked={formData.provider === 'Meta'}
                      onChange={(e) => {
                        setFormData({ ...formData, provider: e.target.value as 'Interakt' | 'Meta' });
                        setConnectionStatus('idle');
                      }}
                      className="w-4 h-4 text-blue-600 mr-2"
                      disabled={loading}
                    />
                    <Badge variant="outline">Meta</Badge>
                  </label>
                </div>
              </div>

              {/* Webhook URL Display */}
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-4 border-2 border-blue-200">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <p className="text-sm font-semibold text-gray-900">Webhook URL</p>
                    <p className="text-xs text-gray-600 mt-1">Configure this URL in your {formData.provider} dashboard</p>
                  </div>
                  <a
                    href={formData.provider === 'Interakt' ? 'https://app.interakt.ai/' : 'https://developers.facebook.com/'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-700"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <code className="flex-1 bg-white px-3 py-2 rounded-lg text-xs font-mono text-gray-700 border border-gray-300 break-all">
                    {webhookUrl}
                  </code>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => copyToClipboard(webhookUrl, 'Webhook URL')}
                    className="flex-shrink-0"
                  >
                    <Copy className="h-3 w-3" />
                  </Button>
                </div>
              </div>

              {/* API Key with Test Connection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  API Key <span className="text-red-500">*</span>
                </label>
                <div className="flex gap-2">
                  <Input
                    type="password"
                    value={formData.apiKey}
                    onChange={(e) => {
                      setFormData({ ...formData, apiKey: e.target.value });
                      setConnectionStatus('idle');
                    }}
                    placeholder="Enter API key"
                    required
                    disabled={loading}
                    className="flex-1"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleTestConnection}
                    disabled={loading || connectionStatus === 'testing' || !formData.apiKey}
                    className="flex items-center gap-2 whitespace-nowrap"
                  >
                    <Wifi className="h-4 w-4" />
                    {connectionStatus === 'testing' ? 'Testing...' : 'Test Connection'}
                  </Button>
                </div>

                {/* Connection Status Message */}
                {connectionStatus !== 'idle' && (
                  <div
                    className={`mt-2 p-3 rounded-lg flex items-start gap-2 animate-in slide-in-from-top ${
                      connectionStatus === 'success'
                        ? 'bg-green-50 border-2 border-green-200'
                        : connectionStatus === 'error'
                        ? 'bg-red-50 border-2 border-red-200'
                        : 'bg-blue-50 border-2 border-blue-200'
                    }`}
                  >
                    {connectionStatus === 'success' && (
                      <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                    )}
                    {connectionStatus === 'error' && (
                      <XCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                    )}
                    {connectionStatus === 'testing' && (
                      <Wifi className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5 animate-pulse" />
                    )}
                    <p
                      className={`text-sm font-medium ${
                        connectionStatus === 'success'
                          ? 'text-green-700'
                          : connectionStatus === 'error'
                          ? 'text-red-700'
                          : 'text-blue-700'
                      }`}
                    >
                      {connectionMessage}
                    </p>
                  </div>
                )}
              </div>

              {/* Assigned User */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Assign to User
                </label>
                <select
                  value={formData.assignedUserId || ''}
                  onChange={(e) => setFormData({ ...formData, assignedUserId: e.target.value ? Number(e.target.value) : null })}
                  className="w-full h-11 px-4 py-2.5 border-2 border-gray-200 rounded-lg text-sm transition-all duration-200 hover:border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:opacity-50 disabled:bg-gray-50"
                  disabled={loading}
                >
                  <option value="">-- Select User --</option>
                  {users.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.fullName} ({user.role})
                    </option>
                  ))}
                </select>
              </div>

              {/* Auto Reply Toggle */}
              <div className="flex items-center justify-between p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border-2 border-blue-100">
                <div>
                  <p className="font-semibold text-gray-900">Auto Reply</p>
                  <p className="text-sm text-gray-600">Enable AI-powered automatic responses</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.autoReplyEnabled}
                    onChange={(e) => setFormData({ ...formData, autoReplyEnabled: e.target.checked })}
                    className="sr-only peer"
                    disabled={loading}
                  />
                  <div className="w-14 h-7 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-gradient-to-r peer-checked:from-blue-600 peer-checked:to-indigo-600 shadow-inner"></div>
                </label>
              </div>
            </div>
          </DialogBody>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Saving...' : session ? 'Update Session' : 'Create Session'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
