'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { escalationsApi, escalationRulesApi } from '@/services/api';
import { AlertTriangle, CheckCircle, Clock, ArrowUp, ArrowDown, TrendingUp, Activity, Settings, Plus, Edit, Trash2, Bell, Mail, Smartphone, Zap } from 'lucide-react';
import { formatDate } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody, DialogFooter } from '@/components/ui/dialog';
import { useToast } from '@/components/ui/toast';
import EscalationRuleModal from '@/components/EscalationRuleModal';
import { KPICard } from '@/components/ui/kpi-card';

export default function EscalationsPage() {
  const [escalations, setEscalations] = useState<any[]>([]);
  const [rules, setRules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [rulesLoading, setRulesLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [resolveDialogOpen, setResolveDialogOpen] = useState(false);
  const [selectedEscalation, setSelectedEscalation] = useState<any>(null);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [escalationMode, setEscalationMode] = useState('auto');
  const [confidenceThreshold, setConfidenceThreshold] = useState(70);
  const [ruleModalOpen, setRuleModalOpen] = useState(false);
  const [selectedRule, setSelectedRule] = useState<any>(null);
  const { showToast } = useToast();

  // Calculate stats
  const totalEscalations = escalations.length;
  const pendingEscalations = escalations.filter(e => e.status === 'Pending').length;
  const inProgressEscalations = escalations.filter(e => e.status === 'InProgress').length;
  const resolvedToday = escalations.filter(e => {
    if (e.status !== 'Resolved' || !e.resolvedAt) return false;
    const today = new Date();
    const resolvedDate = new Date(e.resolvedAt);
    return resolvedDate.toDateString() === today.toDateString();
  }).length;
  const avgResolutionTime = 45; // Mock data - would be calculated from actual data
  const highPriorityEscalations = escalations.filter(e => e.priority === 'High' && e.status !== 'Resolved').length;

  useEffect(() => {
    loadEscalations();
    loadRules();
  }, []);

  const loadEscalations = async () => {
    try {
      const response = await escalationsApi.getAll();
      setEscalations(response.data);
    } catch (error) {
      console.error('Failed to load escalations', error);
      showToast('Failed to load escalations', 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadRules = async () => {
    try {
      const response = await escalationRulesApi.getAll();
      setRules(response.data);
    } catch (error) {
      console.error('Failed to load rules', error);
      showToast('Failed to load escalation rules', 'error');
    } finally {
      setRulesLoading(false);
    }
  };

  const handleResolveClick = (escalation: any) => {
    setSelectedEscalation(escalation);
    setResolutionNotes('');
    setResolveDialogOpen(true);
  };

  const handleResolveSubmit = async () => {
    if (!selectedEscalation) return;
    setSubmitting(true);
    try {
      await escalationsApi.resolve(selectedEscalation.id, resolutionNotes);
      showToast('Escalation resolved successfully', 'success');
      loadEscalations();
      setResolveDialogOpen(false);
      setSelectedEscalation(null);
      setResolutionNotes('');
    } catch (error) {
      console.error('Failed to resolve escalation', error);
      showToast('Failed to resolve escalation', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddRule = () => {
    setSelectedRule(null);
    setRuleModalOpen(true);
  };

  const handleEditRule = (rule: any) => {
    setSelectedRule(rule);
    setRuleModalOpen(true);
  };

  const handleDeleteRule = async (id: number) => {
    if (!confirm('Are you sure you want to delete this rule?')) return;

    try {
      await escalationRulesApi.delete(id);
      showToast('Rule deleted successfully', 'success');
      loadRules();
    } catch (error) {
      console.error('Failed to delete rule', error);
      showToast('Failed to delete rule', 'error');
    }
  };

  const handleToggleRule = async (id: number, isActive: boolean) => {
    try {
      await escalationRulesApi.toggleActive(id, isActive);
      showToast(`Rule ${isActive ? 'activated' : 'deactivated'} successfully`, 'success');
      loadRules();
    } catch (error) {
      console.error('Failed to toggle rule', error);
      showToast('Failed to toggle rule', 'error');
    }
  };

  const handleRuleSubmit = async (data: any) => {
    try {
      if (selectedRule) {
        await escalationRulesApi.update(selectedRule.id, data);
        showToast('Rule updated successfully', 'success');
      } else {
        await escalationRulesApi.create(data);
        showToast('Rule created successfully', 'success');
      }
      loadRules();
    } catch (error) {
      console.error('Failed to save rule', error);
      showToast('Failed to save rule', 'error');
      throw error;
    }
  };

  const handleNotificationToggle = async (rule: any, field: 'notifyDashboard' | 'notifyEmail' | 'notifySMS', value: boolean) => {
    try {
      const updateData = {
        name: rule.name,
        description: rule.description,
        priority: rule.priority,
        isActive: rule.isActive,
        conditionThreshold: rule.conditionThreshold,
        conditionKeywords: rule.conditionKeywords,
        assigneeTeam: rule.assigneeTeam,
        assigneeUserId: rule.assigneeUserId,
        notifyDashboard: field === 'notifyDashboard' ? value : rule.notifyDashboard,
        notifyEmail: field === 'notifyEmail' ? value : rule.notifyEmail,
        notifySMS: field === 'notifySMS' ? value : rule.notifySMS,
      };
      await escalationRulesApi.update(rule.id, updateData);
      loadRules();
    } catch (error) {
      console.error('Failed to update notification settings', error);
      showToast('Failed to update notification settings', 'error');
    }
  };

  const filteredEscalations = escalations.filter((esc) => {
    if (filter === 'all') return true;
    return esc.status.toLowerCase() === filter;
  });

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'High':
        return 'bg-red-100 text-red-700 border-red-200 border-2';
      case 'Normal':
        return 'bg-orange-100 text-orange-700 border-orange-200 border-2';
      case 'Low':
        return 'bg-gray-100 text-gray-700 border-gray-200 border-2';
      default:
        return 'bg-blue-100 text-blue-700 border-blue-200 border-2';
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 bg-gradient-to-br from-gray-50 to-orange-50 min-h-screen">
      <div className="mb-6 lg:mb-8">
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent">
          Escalations
        </h1>
        <p className="text-gray-600 mt-2 flex items-center gap-2 text-sm sm:text-base">
          <Activity className="h-4 w-4" />
          Manage conversation escalations and policies
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6 lg:mb-8">
        <KPICard
          title="Total Escalations"
          value={totalEscalations}
          icon={AlertTriangle}
          iconColor="text-orange-600"
          iconBgColor="bg-orange-100"
          subtitle={
            <div className="flex items-center gap-2">
              <Badge className="bg-yellow-100 text-yellow-700 border-yellow-200 border text-xs">
                {pendingEscalations} Pending
              </Badge>
              <Badge className="bg-blue-100 text-blue-700 border-blue-200 border text-xs">
                {inProgressEscalations} Active
              </Badge>
            </div>
          }
          trend={{
            value: "15% from last week",
            isPositive: true,
            icon: ArrowDown
          }}
        />

        <KPICard
          title="Pending Escalations"
          value={pendingEscalations}
          icon={Clock}
          iconColor="text-yellow-600"
          iconBgColor="bg-yellow-100"
          subtitle={<span className="text-xs text-gray-500">Awaiting assignment</span>}
          trend={{
            value: "3 new today",
            isPositive: false,
            icon: ArrowUp
          }}
        />

        <KPICard
          title="Resolved Today"
          value={resolvedToday}
          icon={CheckCircle}
          iconColor="text-green-600"
          iconBgColor="bg-green-100"
          subtitle={<span className="text-xs text-gray-500">Successfully resolved</span>}
          trend={{
            value: "8% from yesterday",
            isPositive: true,
            icon: ArrowUp
          }}
        />

        <KPICard
          title="Avg Resolution Time"
          value={`${avgResolutionTime} min`}
          icon={TrendingUp}
          iconColor="text-blue-600"
          iconBgColor="bg-blue-100"
          subtitle={<span className="text-xs text-gray-500">Average response time</span>}
          trend={{
            value: "12% faster",
            isPositive: true,
            icon: ArrowDown
          }}
        />

        <div className="col-span-2 lg:col-span-1">
          <KPICard
            title="High Priority"
            value={highPriorityEscalations}
            icon={Zap}
            iconColor="text-red-600"
            iconBgColor="bg-red-100"
            subtitle={<span className="text-xs text-gray-500">Urgent escalations</span>}
            trend={{
              value: "Needs attention",
              isPositive: false,
              icon: AlertTriangle
            }}
          />
        </div>
      </div>

      {/* Escalation Policy Section */}
      <Card className="mb-6 lg:mb-8 hover:shadow-lg transition-all duration-300">
        <CardHeader className="bg-gradient-to-r from-orange-50 to-red-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Settings className="h-5 w-5 text-orange-600" />
              <CardTitle>Escalation Policy</CardTitle>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="space-y-6">
            {/* Escalation Mode */}
            <div>
              <label className="text-sm font-semibold text-gray-700 mb-3 block">
                Escalation Mode
              </label>
              <div className="flex gap-3">
                <Button
                  variant={escalationMode === 'auto' ? 'default' : 'outline'}
                  onClick={() => setEscalationMode('auto')}
                  className={escalationMode === 'auto' ? 'bg-blue-600 hover:bg-blue-700' : ''}
                >
                  Auto
                </Button>
                <Button
                  variant={escalationMode === 'manual' ? 'default' : 'outline'}
                  onClick={() => setEscalationMode('manual')}
                  className={escalationMode === 'manual' ? 'bg-blue-600 hover:bg-blue-700' : ''}
                >
                  Manual
                </Button>
                <Button
                  variant={escalationMode === 'hybrid' ? 'default' : 'outline'}
                  onClick={() => setEscalationMode('hybrid')}
                  className={escalationMode === 'hybrid' ? 'bg-blue-600 hover:bg-blue-700' : ''}
                >
                  Hybrid
                </Button>
              </div>
              <p className="text-xs text-gray-500 mt-2">
                {escalationMode === 'auto' && 'AI automatically escalates conversations based on confidence threshold and rules'}
                {escalationMode === 'manual' && 'Human agents manually trigger escalations when needed'}
                {escalationMode === 'hybrid' && 'Combines automatic escalation with manual override capability'}
              </p>
            </div>

            {/* AI Confidence Threshold */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="text-sm font-semibold text-gray-700">
                  Global AI Confidence Threshold
                </label>
                <span className="text-2xl font-bold text-blue-600">{confidenceThreshold}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={confidenceThreshold}
                onChange={(e) => setConfidenceThreshold(parseInt(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
              />
              <div className="flex justify-between text-xs text-gray-500 mt-2">
                <span>0%</span>
                <span>50%</span>
                <span>100%</span>
              </div>
              <p className="text-xs text-gray-500 mt-2">
                Conversations with AI confidence below {confidenceThreshold}% will be escalated to human agents
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Escalation Rules Section */}
      <Card className="mb-6 lg:mb-8 hover:shadow-lg transition-all duration-300">
        <CardHeader className="bg-gradient-to-r from-purple-50 to-pink-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-purple-600" />
              <CardTitle>Escalation Rules</CardTitle>
            </div>
            <Button size="sm" className="bg-purple-600 hover:bg-purple-700" onClick={handleAddRule}>
              <Plus className="h-4 w-4 mr-1" />
              Add Rule
            </Button>
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          {rulesLoading ? (
            <div className="text-center py-8">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-purple-600 border-t-transparent mx-auto"></div>
              <p className="text-sm text-gray-600 mt-2">Loading rules...</p>
            </div>
          ) : (
            <div className="space-y-4">
              {rules.map((rule) => (
                <div key={rule.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-all duration-300">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h4 className="font-semibold text-gray-900">{rule.name}</h4>
                        <Badge className={getPriorityBadge(rule.priority)}>
                          {rule.priority} Priority
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-600">
                        {rule.description}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          className="sr-only peer"
                          checked={rule.isActive}
                          onChange={(e) => handleToggleRule(rule.id, e.target.checked)}
                        />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                      </label>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 mb-3">
                    <div className="bg-blue-50 p-3 rounded-lg">
                      <p className="text-xs text-gray-600 mb-1">Assignee</p>
                      <p className="font-semibold text-sm text-gray-900">{rule.assigneeTeam}</p>
                    </div>
                    <div className="bg-orange-50 p-3 rounded-lg">
                      <p className="text-xs text-gray-600 mb-1">Conditions</p>
                      <p className="font-semibold text-sm text-orange-600">
                        {rule.conditionThreshold && `Threshold: ${rule.conditionThreshold}`}
                        {rule.conditionKeywords && `Keywords: ${rule.conditionKeywords.split(',').slice(0, 3).join(', ')}`}
                        {!rule.conditionThreshold && !rule.conditionKeywords && 'No conditions'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <label className="flex items-center gap-2 text-sm text-gray-700">
                        <input
                          type="checkbox"
                          checked={rule.notifyDashboard}
                          onChange={(e) => handleNotificationToggle(rule, 'notifyDashboard', e.target.checked)}
                          className="rounded"
                        />
                        <Bell className="h-4 w-4" />
                        Dashboard
                      </label>
                      <label className="flex items-center gap-2 text-sm text-gray-700">
                        <input
                          type="checkbox"
                          checked={rule.notifyEmail}
                          onChange={(e) => handleNotificationToggle(rule, 'notifyEmail', e.target.checked)}
                          className="rounded"
                        />
                        <Mail className="h-4 w-4" />
                        Email
                      </label>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => handleEditRule(rule)}>
                        <Edit className="h-4 w-4 mr-1" />
                        Edit
                      </Button>
                      <Button variant="destructive" size="sm" onClick={() => handleDeleteRule(rule.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}

              {rules.length === 0 && (
                <div className="text-center py-8">
                  <AlertTriangle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    No escalation rules configured
                  </h3>
                  <p className="text-gray-600 mb-4">Create rules to automatically escalate conversations based on conditions</p>
                  <Button size="sm" className="bg-purple-600 hover:bg-purple-700" onClick={handleAddRule}>
                    <Plus className="h-4 w-4 mr-1" />
                    Create Your First Rule
                  </Button>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Active Escalations Section */}
      <Card className="hover:shadow-lg transition-all duration-300">
        <CardHeader className="bg-gradient-to-r from-yellow-50 to-orange-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-yellow-600" />
              <CardTitle>Active Escalations</CardTitle>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {/* Filter Tabs */}
          <div className="p-4 pb-0 flex gap-2">
            <Button
              variant={filter === 'all' ? 'default' : 'outline'}
              onClick={() => setFilter('all')}
              size="sm"
            >
              All ({escalations.length})
            </Button>
            <Button
              variant={filter === 'pending' ? 'default' : 'outline'}
              onClick={() => setFilter('pending')}
              size="sm"
            >
              Pending ({escalations.filter(e => e.status === 'Pending').length})
            </Button>
            <Button
              variant={filter === 'inprogress' ? 'default' : 'outline'}
              onClick={() => setFilter('inprogress')}
              size="sm"
            >
              In Progress ({escalations.filter(e => e.status === 'InProgress').length})
            </Button>
            <Button
              variant={filter === 'resolved' ? 'default' : 'outline'}
              onClick={() => setFilter('resolved')}
              size="sm"
            >
              Resolved ({escalations.filter(e => e.status === 'Resolved').length})
            </Button>
          </div>

          {loading ? (
            <div className="text-center py-12">
              <div className="flex flex-col items-center gap-4">
                <div className="h-12 w-12 animate-spin rounded-full border-4 border-orange-600 border-t-transparent"></div>
                <div className="text-lg font-medium text-gray-600">Loading escalations...</div>
              </div>
            </div>
          ) : (
            <div className="p-4 space-y-4">
              {filteredEscalations.map((esc) => (
                <div key={esc.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-all duration-300 bg-white">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3 flex-1">
                      <div className="h-10 w-10 rounded-full bg-gradient-to-br from-yellow-500 to-orange-600 flex items-center justify-center text-white font-bold shadow-md">
                        <AlertTriangle className="h-5 w-5" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-900">
                          {esc.customerPhone}
                          {esc.customerName && (
                            <span className="text-sm font-normal text-gray-600 ml-2">
                              ({esc.customerName})
                            </span>
                          )}
                        </h4>
                        <p className="text-sm text-gray-600">
                          Conversation #{esc.conversationId}
                        </p>
                      </div>
                    </div>
                    <Badge
                      className={
                        esc.status === 'Pending'
                          ? 'bg-yellow-100 text-yellow-700 border-yellow-200 border-2'
                          : esc.status === 'InProgress'
                          ? 'bg-blue-100 text-blue-700 border-blue-200 border-2'
                          : 'bg-green-100 text-green-700 border-green-200 border-2'
                      }
                    >
                      {esc.status}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-3">
                    <div className="bg-blue-50 p-3 rounded-lg">
                      <p className="text-xs text-gray-600 mb-1">Escalated From</p>
                      <p className="font-semibold text-sm text-gray-900">{esc.escalatedFromUserName || 'AI System'}</p>
                    </div>
                    <div className="bg-purple-50 p-3 rounded-lg">
                      <p className="text-xs text-gray-600 mb-1">Escalated To</p>
                      <p className="font-semibold text-sm text-gray-900">{esc.escalatedToUserName}</p>
                    </div>
                    <div className="bg-orange-50 p-3 rounded-lg">
                      <p className="text-xs text-gray-600 mb-1">Priority</p>
                      <Badge
                        className={
                          esc.priority === 'High'
                            ? 'bg-red-100 text-red-700 border-red-200 border-2'
                            : esc.priority === 'Normal'
                            ? 'bg-blue-100 text-blue-700 border-blue-200 border-2'
                            : 'bg-gray-100 text-gray-700 border-gray-200 border-2'
                        }
                      >
                        {esc.priority}
                      </Badge>
                    </div>
                  </div>

                  {esc.reason && (
                    <div className="mb-3 p-3 bg-gray-50 rounded-lg">
                      <p className="text-xs text-gray-600 mb-1">Reason</p>
                      <p className="text-sm text-gray-900">{esc.reason}</p>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-3 border-t-2 border-gray-100">
                    <div className="flex items-center text-sm text-gray-600">
                      <Clock className="h-4 w-4 mr-1" />
                      {formatDate(esc.escalatedAt)}
                    </div>

                    {esc.status !== 'Resolved' && (
                      <Button
                        size="sm"
                        className="bg-green-600 hover:bg-green-700"
                        onClick={() => handleResolveClick(esc)}
                      >
                        <CheckCircle className="h-4 w-4 mr-1" />
                        Mark Resolved
                      </Button>
                    )}
                  </div>

                  {esc.resolutionNotes && (
                    <div className="mt-3 p-3 bg-green-50 border-2 border-green-200 rounded-lg">
                      <p className="text-sm font-semibold text-green-900">Resolution Notes</p>
                      <p className="text-sm text-green-700 mt-1">{esc.resolutionNotes}</p>
                      <p className="text-xs text-green-600 mt-2 flex items-center gap-1">
                        <CheckCircle className="h-3 w-3" />
                        Resolved at {formatDate(esc.resolvedAt)}
                      </p>
                    </div>
                  )}
                </div>
              ))}

              {filteredEscalations.length === 0 && (
                <div className="text-center py-12">
                  <AlertTriangle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    No {filter !== 'all' && filter} escalations found
                  </h3>
                  <p className="text-gray-600">All conversations are running smoothly</p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Resolve Dialog */}
      <Dialog open={resolveDialogOpen} onOpenChange={setResolveDialogOpen}>
        <DialogContent>
          <DialogHeader onClose={() => setResolveDialogOpen(false)}>
            <DialogTitle>Resolve Escalation</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <div className="space-y-4">
              <div>
                <p className="text-sm text-gray-600 mb-4">
                  You are about to mark this escalation as resolved. Please provide resolution notes.
                </p>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Resolution Notes <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  placeholder="Describe how the issue was resolved..."
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  disabled={submitting}
                  required
                />
              </div>
            </div>
          </DialogBody>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setResolveDialogOpen(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleResolveSubmit}
              disabled={submitting || !resolutionNotes.trim()}
            >
              {submitting ? 'Resolving...' : 'Mark as Resolved'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Rule Modal */}
      <EscalationRuleModal
        open={ruleModalOpen}
        onOpenChange={setRuleModalOpen}
        rule={selectedRule}
        onSubmit={handleRuleSubmit}
      />
    </div>
  );
}
