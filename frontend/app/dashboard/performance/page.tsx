'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { usersApi, conversationsApi, escalationsApi } from '@/services/api';
import {
  Activity,
  Users,
  MessageSquare,
  Clock,
  TrendingUp,
  TrendingDown,
  CheckCircle,
  AlertTriangle,
  Award,
  Target,
  Zap,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { KPICard } from '@/components/ui/kpi-card';

interface AgentPerformance {
  id: number;
  name: string;
  role: string;
  conversationsHandled: number;
  messagesResponded: number;
  escalationsReceived: number;
  escalationsResolved: number;
  avgResponseTime: number; // in minutes
  resolutionRate: number; // percentage
  activeConversations: number;
  closedToday: number;
}

export default function PerformancePage() {
  const [agents, setAgents] = useState<AgentPerformance[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState('today');

  useEffect(() => {
    loadPerformanceData();
  }, [selectedPeriod]);

  const loadPerformanceData = async () => {
    setLoading(true);
    try {
      // Fetch users, conversations, and escalations
      const [usersRes, conversationsRes, escalationsRes] = await Promise.all([
        usersApi.getAll(true),
        conversationsApi.getAll(),
        escalationsApi.getAll(),
      ]);

      const users = usersRes.data;
      const conversations = conversationsRes.data;
      const escalations = escalationsRes.data;

      // Calculate performance metrics for each agent
      const performanceData: AgentPerformance[] = users
        .filter((user: any) => user.role === 'CRR' || user.role === 'Manager')
        .map((user: any) => {
          const userConversations = conversations.filter(
            (c: any) => c.assignedUserId === user.id
          );
          const userEscalationsReceived = escalations.filter(
            (e: any) => e.escalatedToUserId === user.id
          );
          const userEscalationsResolved = userEscalationsReceived.filter(
            (e: any) => e.status === 'Resolved'
          );

          const today = new Date();
          today.setHours(0, 0, 0, 0);

          const closedToday = userConversations.filter((c: any) => {
            if (c.status !== 'Closed' || !c.closedAt) return false;
            const closedDate = new Date(c.closedAt);
            return closedDate >= today;
          }).length;

          const activeConversations = userConversations.filter(
            (c: any) => c.status === 'Open' || c.status === 'Escalated'
          ).length;

          const resolutionRate =
            userEscalationsReceived.length > 0
              ? (userEscalationsResolved.length / userEscalationsReceived.length) * 100
              : 100;

          // Mock average response time (in real app, calculate from message timestamps)
          const avgResponseTime = Math.floor(Math.random() * 10) + 2;

          return {
            id: user.id,
            name: user.fullName,
            role: user.role,
            conversationsHandled: userConversations.length,
            messagesResponded: userConversations.reduce(
              (sum: number, c: any) => sum + (c.messageCount || 0),
              0
            ),
            escalationsReceived: userEscalationsReceived.length,
            escalationsResolved: userEscalationsResolved.length,
            avgResponseTime,
            resolutionRate,
            activeConversations,
            closedToday,
          };
        });

      setAgents(performanceData);
    } catch (error) {
      console.error('Failed to load performance data', error);
    } finally {
      setLoading(false);
    }
  };

  // Calculate team-wide stats
  const totalConversations = agents.reduce((sum, a) => sum + a.conversationsHandled, 0);
  const totalEscalations = agents.reduce((sum, a) => sum + a.escalationsReceived, 0);
  const totalResolved = agents.reduce((sum, a) => sum + a.escalationsResolved, 0);
  const avgTeamResponseTime =
    agents.length > 0
      ? (agents.reduce((sum, a) => sum + a.avgResponseTime, 0) / agents.length).toFixed(1)
      : 0;
  const teamResolutionRate =
    totalEscalations > 0 ? ((totalResolved / totalEscalations) * 100).toFixed(1) : 100;

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'CRR':
        return 'bg-green-100 text-green-700 border-green-300';
      case 'Manager':
        return 'bg-blue-100 text-blue-700 border-blue-300';
      case 'HOD':
        return 'bg-purple-100 text-purple-700 border-purple-300';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-300';
    }
  };

  const getPerformanceLevel = (resolutionRate: number) => {
    if (resolutionRate >= 90) return { label: 'Excellent', color: 'text-green-600', bg: 'bg-green-100' };
    if (resolutionRate >= 70) return { label: 'Good', color: 'text-blue-600', bg: 'bg-blue-100' };
    if (resolutionRate >= 50) return { label: 'Average', color: 'text-yellow-600', bg: 'bg-yellow-100' };
    return { label: 'Needs Improvement', color: 'text-red-600', bg: 'bg-red-100' };
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 bg-gradient-to-br from-gray-50 to-indigo-50 min-h-screen">
      <div className="mb-6 lg:mb-8">
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
          Agent Performance
        </h1>
        <p className="text-gray-600 mt-2 flex items-center gap-2 text-sm sm:text-base">
          <Activity className="h-4 w-4" />
          Monitor team performance and productivity metrics
        </p>
      </div>

      {/* Period Filter */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {['today', 'week', 'month'].map((period) => (
          <button
            key={period}
            onClick={() => setSelectedPeriod(period)}
            className={`px-4 py-2 rounded-lg font-medium transition-all whitespace-nowrap ${
              selectedPeriod === period
                ? 'bg-indigo-600 text-white shadow-md'
                : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200'
            }`}
          >
            {period.charAt(0).toUpperCase() + period.slice(1)}
          </button>
        ))}
      </div>

      {/* Team KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mb-6 lg:mb-8">
        <KPICard
          title="Total Agents"
          value={agents.length}
          icon={Users}
          iconColor="text-indigo-600"
          iconBgColor="bg-indigo-100"
          subtitle={<span className="text-xs text-gray-500">Active team members</span>}
          trend={{
            value: "All active",
            isPositive: true,
            icon: CheckCircle
          }}
        />

        <KPICard
          title="Conversations Handled"
          value={totalConversations}
          icon={MessageSquare}
          iconColor="text-blue-600"
          iconBgColor="bg-blue-100"
          subtitle={<span className="text-xs text-gray-500">Total across team</span>}
          trend={{
            value: "12% from last week",
            isPositive: true,
            icon: ArrowUp
          }}
        />

        <KPICard
          title="Escalations Resolved"
          value={totalResolved}
          icon={CheckCircle}
          iconColor="text-green-600"
          iconBgColor="bg-green-100"
          subtitle={<span className="text-xs text-gray-500">Out of {totalEscalations} total</span>}
          trend={{
            value: `${teamResolutionRate}% rate`,
            isPositive: Number(teamResolutionRate) >= 70,
            icon: Target
          }}
        />

        <KPICard
          title="Avg Response Time"
          value={`${avgTeamResponseTime} min`}
          icon={Clock}
          iconColor="text-amber-600"
          iconBgColor="bg-amber-100"
          subtitle={<span className="text-xs text-gray-500">Team average</span>}
          trend={{
            value: "8% faster",
            isPositive: true,
            icon: ArrowDown
          }}
        />

        <div className="col-span-2 lg:col-span-1">
          <KPICard
            title="Resolution Rate"
            value={`${teamResolutionRate}%`}
            icon={Target}
            iconColor="text-purple-600"
            iconBgColor="bg-purple-100"
            subtitle={<span className="text-xs text-gray-500">Team performance</span>}
            trend={{
              value: Number(teamResolutionRate) >= 70 ? "On target" : "Below target",
              isPositive: Number(teamResolutionRate) >= 70,
              icon: Number(teamResolutionRate) >= 70 ? TrendingUp : TrendingDown
            }}
          />
        </div>
      </div>

      {/* Leaderboard */}
      <Card className="mb-6 lg:mb-8 hover:shadow-lg transition-all duration-300">
        <CardHeader className="bg-gradient-to-r from-amber-50 to-orange-50">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-amber-600" />
            <CardTitle className="text-lg sm:text-xl">Top Performers</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="pt-4 sm:pt-6">
          <div className="flex gap-4 sm:gap-6 overflow-x-auto pb-4">
            {agents
              .sort((a, b) => b.resolutionRate - a.resolutionRate)
              .slice(0, 3)
              .map((agent, index) => (
                <div
                  key={agent.id}
                  className={`flex-shrink-0 w-56 sm:w-64 p-3 sm:p-4 rounded-xl border-2 ${
                    index === 0
                      ? 'bg-gradient-to-br from-amber-50 to-yellow-100 border-amber-300'
                      : index === 1
                      ? 'bg-gradient-to-br from-gray-50 to-slate-100 border-gray-300'
                      : 'bg-gradient-to-br from-orange-50 to-amber-100 border-orange-300'
                  }`}
                >
                  <div className="flex items-center gap-3 mb-3">
                    <div
                      className={`h-12 w-12 rounded-full flex items-center justify-center font-bold text-xl ${
                        index === 0
                          ? 'bg-amber-500 text-white'
                          : index === 1
                          ? 'bg-gray-400 text-white'
                          : 'bg-orange-400 text-white'
                      }`}
                    >
                      #{index + 1}
                    </div>
                    <div>
                      <p className="font-bold text-gray-900">{agent.name}</p>
                      <Badge className={`${getRoleBadgeColor(agent.role)} border text-xs`}>
                        {agent.role}
                      </Badge>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div className="bg-white/60 p-2 rounded">
                      <p className="text-gray-500">Resolution</p>
                      <p className="font-bold text-green-600">{agent.resolutionRate.toFixed(0)}%</p>
                    </div>
                    <div className="bg-white/60 p-2 rounded">
                      <p className="text-gray-500">Avg Time</p>
                      <p className="font-bold text-blue-600">{agent.avgResponseTime} min</p>
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </CardContent>
      </Card>

      {/* Agent Performance Table */}
      <Card className="hover:shadow-lg transition-all duration-300">
        <CardHeader className="bg-gradient-to-r from-indigo-50 to-purple-50">
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-indigo-600" />
            <CardTitle className="text-lg sm:text-xl">Individual Performance</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div>
            </div>
          ) : agents.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <Users className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>No agent data available</p>
            </div>
          ) : (
            <>
              {/* Desktop Table View */}
              <div className="hidden lg:block overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200">
                      <th className="text-left py-4 px-6 font-semibold text-gray-700">Agent</th>
                      <th className="text-center py-4 px-4 font-semibold text-gray-700">Role</th>
                      <th className="text-center py-4 px-4 font-semibold text-gray-700">Active</th>
                      <th className="text-center py-4 px-4 font-semibold text-gray-700">Handled</th>
                      <th className="text-center py-4 px-4 font-semibold text-gray-700">Closed Today</th>
                      <th className="text-center py-4 px-4 font-semibold text-gray-700">Escalations</th>
                      <th className="text-center py-4 px-4 font-semibold text-gray-700">Avg Response</th>
                      <th className="text-center py-4 px-4 font-semibold text-gray-700">Resolution Rate</th>
                      <th className="text-center py-4 px-4 font-semibold text-gray-700">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {agents.map((agent) => {
                      const performance = getPerformanceLevel(agent.resolutionRate);
                      return (
                        <tr
                          key={agent.id}
                          className="border-b border-gray-100 hover:bg-indigo-50 transition-colors"
                        >
                          <td className="py-4 px-6">
                            <div className="flex items-center gap-3">
                              <div className="h-10 w-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm">
                                {agent.name
                                  .split(' ')
                                  .map((n) => n[0])
                                  .join('')
                                  .toUpperCase()
                                  .slice(0, 2)}
                              </div>
                              <span className="font-medium text-gray-900">{agent.name}</span>
                            </div>
                          </td>
                          <td className="py-4 px-4 text-center">
                            <Badge className={`${getRoleBadgeColor(agent.role)} border`}>
                              {agent.role}
                            </Badge>
                          </td>
                          <td className="py-4 px-4 text-center">
                            <span className="font-semibold text-blue-600">{agent.activeConversations}</span>
                          </td>
                          <td className="py-4 px-4 text-center">
                            <span className="font-semibold">{agent.conversationsHandled}</span>
                          </td>
                          <td className="py-4 px-4 text-center">
                            <span className="font-semibold text-green-600">{agent.closedToday}</span>
                          </td>
                          <td className="py-4 px-4 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <span className="text-orange-600 font-medium">{agent.escalationsReceived}</span>
                              <span className="text-gray-400">/</span>
                              <span className="text-green-600 font-medium">{agent.escalationsResolved}</span>
                            </div>
                          </td>
                          <td className="py-4 px-4 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <Clock className="h-4 w-4 text-gray-400" />
                              <span className="font-medium">{agent.avgResponseTime} min</span>
                            </div>
                          </td>
                          <td className="py-4 px-4 text-center">
                            <div className="flex items-center justify-center gap-2">
                              <div className="w-20 h-2 bg-gray-200 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${
                                    agent.resolutionRate >= 90
                                      ? 'bg-green-500'
                                      : agent.resolutionRate >= 70
                                      ? 'bg-blue-500'
                                      : agent.resolutionRate >= 50
                                      ? 'bg-yellow-500'
                                      : 'bg-red-500'
                                  }`}
                                  style={{ width: `${agent.resolutionRate}%` }}
                                />
                              </div>
                              <span className="font-medium text-sm">{agent.resolutionRate.toFixed(0)}%</span>
                            </div>
                          </td>
                          <td className="py-4 px-4 text-center">
                            <Badge className={`${performance.bg} ${performance.color} border-0`}>
                              {performance.label}
                            </Badge>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card View */}
              <div className="lg:hidden divide-y divide-gray-200">
                {agents.map((agent) => {
                  const performance = getPerformanceLevel(agent.resolutionRate);
                  return (
                    <div key={agent.id} className="p-4 hover:bg-indigo-50 transition-colors">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm">
                            {agent.name
                              .split(' ')
                              .map((n) => n[0])
                              .join('')
                              .toUpperCase()
                              .slice(0, 2)}
                          </div>
                          <div>
                            <span className="font-medium text-gray-900">{agent.name}</span>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge className={`${getRoleBadgeColor(agent.role)} border text-xs`}>
                                {agent.role}
                              </Badge>
                            </div>
                          </div>
                        </div>
                        <Badge className={`${performance.bg} ${performance.color} border-0 text-xs`}>
                          {performance.label}
                        </Badge>
                      </div>

                      <div className="grid grid-cols-3 gap-3 text-sm">
                        <div className="bg-gray-50 rounded-lg p-2 text-center">
                          <p className="text-gray-500 text-xs">Active</p>
                          <p className="font-semibold text-blue-600">{agent.activeConversations}</p>
                        </div>
                        <div className="bg-gray-50 rounded-lg p-2 text-center">
                          <p className="text-gray-500 text-xs">Handled</p>
                          <p className="font-semibold">{agent.conversationsHandled}</p>
                        </div>
                        <div className="bg-gray-50 rounded-lg p-2 text-center">
                          <p className="text-gray-500 text-xs">Closed</p>
                          <p className="font-semibold text-green-600">{agent.closedToday}</p>
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div className="flex items-center gap-1 text-sm">
                          <Clock className="h-4 w-4 text-gray-400" />
                          <span className="font-medium">{agent.avgResponseTime} min</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-2 bg-gray-200 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                agent.resolutionRate >= 90
                                  ? 'bg-green-500'
                                  : agent.resolutionRate >= 70
                                  ? 'bg-blue-500'
                                  : agent.resolutionRate >= 50
                                  ? 'bg-yellow-500'
                                  : 'bg-red-500'
                              }`}
                              style={{ width: `${agent.resolutionRate}%` }}
                            />
                          </div>
                          <span className="font-medium text-sm">{agent.resolutionRate.toFixed(0)}%</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
