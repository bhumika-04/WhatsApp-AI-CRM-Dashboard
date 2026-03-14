'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { sessionsApi, usersApi } from '@/services/api';
import { Plus, Phone, Edit, Trash2, CheckCircle, XCircle, Activity, MessageSquare, ArrowUp, Clock, ArrowDown } from 'lucide-react';
import { SessionModal, SessionFormData } from '@/components/modals/SessionModal';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useToast } from '@/components/ui/toast';
import { KPICard } from '@/components/ui/kpi-card';

export default function SessionsPage() {
  const [sessions, setSessions] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedSession, setSelectedSession] = useState<any>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [sessionToDelete, setSessionToDelete] = useState<any>(null);
  const { showToast } = useToast();

  useEffect(() => {
    loadSessions();
    loadUsers();
  }, []);

  const loadSessions = async () => {
    try {
      const response = await sessionsApi.getAll();
      setSessions(response.data);
    } catch (error) {
      console.error('Failed to load sessions', error);
      showToast('Failed to load sessions', 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadUsers = async () => {
    try {
      const response = await usersApi.getAll();
      setUsers(response.data);
    } catch (error) {
      console.error('Failed to load users', error);
    }
  };

  const handleAddSession = () => {
    setSelectedSession(null);
    setModalOpen(true);
  };

  const handleEditSession = (session: any) => {
    setSelectedSession(session);
    setModalOpen(true);
  };

  const handleSubmitSession = async (data: SessionFormData) => {
    try {
      // Map frontend data to backend format
      const payload = {
        provider: data.provider,
        phoneNumber: data.phoneNumber,
        assignedUserId: data.assignedUserId,
        interaktApiKey: data.provider === 'Interakt' ? data.apiKey : undefined,
        metaPhoneNumberId: data.provider === 'Meta' ? data.apiKey : undefined,
        metaAccessToken: data.provider === 'Meta' ? data.apiKey : undefined,
        autoReplyEnabled: data.autoReplyEnabled,
      };

      if (selectedSession) {
        await sessionsApi.update(selectedSession.id, payload);
        showToast('Session updated successfully', 'success');
      } else {
        await sessionsApi.create(payload);
        showToast('Session created successfully', 'success');
      }
      loadSessions();
    } catch (error: any) {
      console.error('Failed to save session', error);

      // Show specific error message from backend
      const errorMessage = error.response?.data?.error || 'Failed to save session';
      showToast(errorMessage, 'error');
      throw error;
    }
  };

  const handleDeleteClick = (session: any) => {
    setSessionToDelete(session);
    setDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!sessionToDelete) return;
    try {
      await sessionsApi.delete(sessionToDelete.id);
      showToast('Session deleted successfully', 'success');
      loadSessions();
      setDeleteDialogOpen(false);
      setSessionToDelete(null);
    } catch (error) {
      console.error('Failed to delete session', error);
      showToast('Failed to delete session', 'error');
    }
  };

  // Calculate KPI stats
  const totalSessions = sessions.length;
  const activeSessions = sessions.filter(s => s.isActive).length;
  const connectedSessions = sessions.filter(s => s.isConnected).length;
  const totalMessagesToday = sessions.reduce((sum, s) => sum + (s.messagesToday || 0), 0);
  const avgResponseTime = 2.5; // Mock data - would be calculated from actual response times

  return (
    <div className="p-4 sm:p-6 lg:p-8 bg-slate-50 min-h-screen">
      <div className="mb-6 lg:mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">WhatsApp Sessions</h1>
          <p className="text-slate-600 mt-1 sm:mt-2 flex items-center gap-2 text-sm sm:text-base">
            <Activity className="h-4 w-4" />
            Manage your WhatsApp business numbers
          </p>
        </div>
        <Button onClick={handleAddSession} className="bg-blue-600 hover:bg-blue-700 w-full sm:w-auto">
          <Plus className="mr-2 h-4 w-4" />
          Add Session
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mb-6">
        <KPICard
          title="Total Sessions"
          value={totalSessions}
          icon={Phone}
          iconColor="text-blue-600"
          iconBgColor="bg-blue-100"
          subtitle={<span className="text-xs text-slate-500">WhatsApp numbers configured</span>}
          trend={{
            value: "All time",
            isPositive: true,
            icon: ArrowUp
          }}
        />

        <KPICard
          title="Active Sessions"
          value={activeSessions}
          icon={CheckCircle}
          iconColor="text-green-600"
          iconBgColor="bg-green-100"
          subtitle={<span className="text-xs text-slate-500">Currently enabled</span>}
          trend={{
            value: `${((activeSessions / totalSessions) * 100 || 0).toFixed(0)}% of total`,
            isPositive: true,
            icon: ArrowUp
          }}
        />

        <KPICard
          title="Connected Sessions"
          value={connectedSessions}
          icon={Activity}
          iconColor="text-indigo-600"
          iconBgColor="bg-indigo-100"
          subtitle={<span className="text-xs text-slate-500">Online and ready</span>}
          trend={{
            value: `${totalSessions - connectedSessions} offline`,
            isPositive: false,
            icon: XCircle
          }}
        />

        <KPICard
          title="Messages Today"
          value={totalMessagesToday}
          icon={MessageSquare}
          iconColor="text-amber-600"
          iconBgColor="bg-amber-100"
          subtitle={<span className="text-xs text-slate-500">Across all sessions</span>}
          trend={{
            value: "Active messaging",
            isPositive: true,
            icon: ArrowUp
          }}
        />

        <div className="col-span-2 lg:col-span-1">
          <KPICard
            title="Avg Response Time"
            value={`${avgResponseTime}s`}
            icon={Clock}
            iconColor="text-purple-600"
            iconBgColor="bg-purple-100"
            subtitle={<span className="text-xs text-slate-500">Average reply speed</span>}
            trend={{
              value: "18% faster",
              isPositive: true,
              icon: ArrowDown
            }}
          />
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12">
          <div className="flex flex-col items-center gap-4">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
            <div className="text-lg font-medium text-slate-600">Loading sessions...</div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 lg:gap-6">
          {sessions.map((session) => (
            <Card key={session.id} className="overflow-hidden border border-gray-200 hover:shadow-xl transition-all duration-300 h-[240px] flex flex-col">
              <CardContent className="p-4 flex-1 flex flex-col">
                <div className="flex flex-col h-full">
                  {/* Logo and Header */}
                  <div className="flex gap-3 mb-3">
                    <div className="flex-shrink-0">
                      <div className="h-12 w-12 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-md">
                        <span className="text-white font-bold text-sm">{session.provider.substring(0, 2).toUpperCase()}</span>
                      </div>
                    </div>

                    {/* Header Info */}
                    <div className="flex-1 min-w-0 flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <h3 className="text-sm font-bold text-slate-900 truncate">{session.phoneNumber}</h3>
                      </div>
                      <div className="flex items-center gap-1 ml-2">
                        <Badge className={`text-xs ${session.isConnected ? 'bg-green-500' : 'bg-gray-400'}`}>
                          {session.isConnected ? 'Online' : 'Offline'}
                        </Badge>
                        {session.isConnected && (
                          <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse"></div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Assigned User */}
                  <div className="mb-3">
                    <p className="text-xs text-slate-500">Assigned to</p>
                    <p className="text-sm font-medium text-slate-700">{session.assignedUserName || 'Unassigned'}</p>
                  </div>

                  {/* Metrics */}
                  <div className="flex items-center justify-between mb-3 p-2 bg-slate-50 rounded-lg">
                    <div className="flex items-center gap-1.5">
                      <MessageSquare className="h-4 w-4 text-amber-600" />
                      <span className="text-xs text-slate-500">Today:</span>
                      <span className="font-semibold text-sm text-amber-600">{session.messagesToday || 0}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-slate-500">Auto:</span>
                      <Badge className={`text-xs ${session.autoReplyEnabled ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                        {session.autoReplyEnabled ? 'ON' : 'OFF'}
                      </Badge>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-2 mt-auto">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 hover:bg-blue-50 hover:border-blue-500 hover:text-blue-600"
                      onClick={() => handleEditSession(session)}
                    >
                      <Edit className="h-4 w-4 mr-1" />
                      Edit
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDeleteClick(session)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {!loading && sessions.length === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <Phone className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No sessions found</h3>
            <p className="text-gray-600 mb-4">Get started by adding your first WhatsApp session</p>
            <Button onClick={handleAddSession}>
              <Plus className="mr-2 h-4 w-4" />
              Add Session
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Session Modal */}
      <SessionModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        onSubmit={handleSubmitSession}
        session={selectedSession}
        users={users}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={handleConfirmDelete}
        title="Delete Session"
        message={`Are you sure you want to delete the session "${sessionToDelete?.phoneNumber}"? This action cannot be undone.`}
        confirmText="Delete"
        variant="danger"
      />
    </div>
  );
}
