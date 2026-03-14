'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { dashboardApi } from '@/services/api';
import { MessageSquare, Phone, AlertTriangle, ArrowUp, ArrowDown, Activity, Users, Zap } from 'lucide-react';
import { LineChart, Line, AreaChart, Area, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid } from 'recharts';
import { KPICard } from '@/components/ui/kpi-card';

export default function DashboardPage() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const response = await dashboardApi.getStats();
      setStats(response.data);
    } catch (error) {
      console.error('Failed to load stats', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
          <div className="text-lg font-medium text-gray-600">Loading dashboard...</div>
        </div>
      </div>
    );
  }

  // Chart data
  const conversationData = [
    { name: 'Open', value: stats?.openConversations || 0, color: '#3b82f6' },
    { name: 'Escalated', value: stats?.escalatedConversations || 0, color: '#f59e0b' },
    { name: 'Closed', value: stats?.closedConversations || 0, color: '#10b981' },
  ];

  const messageData = [
    { name: 'Inbound', value: stats?.todayInbound || 0, color: '#8b5cf6' },
    { name: 'Outbound', value: stats?.todayOutbound || 0, color: '#06b6d4' },
    { name: 'AI Replies', value: stats?.todayAiReplies || 0, color: '#10b981' },
  ];

  const aiPerformanceData = [
    { name: 'AI Handled', value: stats?.todayAiReplies || 0 },
    { name: 'Human Handled', value: (stats?.todayMessages || 0) - (stats?.todayAiReplies || 0) },
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 bg-gradient-to-br from-gray-50 to-blue-50 min-h-screen">
      <div className="mb-6 lg:mb-8">
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
          Dashboard
        </h1>
        <p className="text-gray-600 mt-2 flex items-center gap-2 text-sm sm:text-base">
          <Activity className="h-4 w-4" />
          Welcome to WhatsApp AI CRM
        </p>
      </div>

      {/* KPI Cards - 5 Square Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 lg:gap-6 mb-6 lg:mb-8">
        <KPICard
          title="Total Conversations"
          value={stats?.totalConversations || 0}
          icon={MessageSquare}
          iconColor="text-blue-600"
          iconBgColor="bg-blue-100"
          subtitle={
            <>
              <Badge className="text-xs bg-green-100 text-green-700 border-green-200">
                {stats?.openConversations || 0} Open
              </Badge>
              <Badge className="text-xs bg-slate-100 text-slate-700 border-slate-200">
                {stats?.closedConversations || 0} Closed
              </Badge>
            </>
          }
          trend={{
            value: "12% from last week",
            isPositive: true,
            icon: ArrowUp
          }}
        />

        <KPICard
          title="Active Sessions"
          value={stats?.activeSessions || 0}
          icon={Phone}
          iconColor="text-indigo-600"
          iconBgColor="bg-indigo-100"
          subtitle={<span className="text-xs text-slate-500">of {stats?.totalSessions || 0} total sessions</span>}
          trend={{
            value: "5% from yesterday",
            isPositive: true,
            icon: ArrowUp
          }}
        />

        <KPICard
          title="Pending Escalations"
          value={stats?.pendingEscalations || 0}
          icon={AlertTriangle}
          iconColor="text-amber-600"
          iconBgColor="bg-amber-100"
          subtitle={<span className="text-xs text-slate-500">{stats?.resolvedEscalations || 0} Resolved today</span>}
          trend={{
            value: "3% from yesterday",
            isPositive: false,
            icon: ArrowDown
          }}
        />

        <KPICard
          title="AI Handling Rate"
          value={`${stats?.aiHandlingRate?.toFixed(1) || 0}%`}
          icon={Zap}
          iconColor="text-green-600"
          iconBgColor="bg-green-100"
          subtitle={<span className="text-xs text-slate-500">{stats?.todayAiReplies || 0} AI replies today</span>}
          trend={{
            value: "8% from last week",
            isPositive: true,
            icon: ArrowUp
          }}
        />

        <div className="col-span-2 lg:col-span-1">
          <KPICard
            title="Active Users"
            value={stats?.activeUsers || 0}
            icon={Users}
            iconColor="text-purple-600"
            iconBgColor="bg-purple-100"
            subtitle={<span className="text-xs text-slate-500">Online team members</span>}
            trend={{
              value: "2 more than yesterday",
              isPositive: true,
              icon: ArrowUp
            }}
          />
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6 mb-6 lg:mb-8">
        {/* Conversation Distribution Area Chart */}
        <Card className="hover:shadow-lg transition-all duration-300 border-blue-100">
          <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-blue-100">
            <CardTitle className="flex items-center gap-2 text-blue-900">
              <MessageSquare className="h-5 w-5 text-blue-600" />
              Conversation Distribution
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={conversationData}>
                <defs>
                  <linearGradient id="colorOpen" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.1}/>
                  </linearGradient>
                  <linearGradient id="colorEscalated" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.1}/>
                  </linearGradient>
                  <linearGradient id="colorClosed" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.1}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="name" stroke="#6b7280" style={{ fontSize: '12px' }} />
                <YAxis stroke="#6b7280" style={{ fontSize: '12px' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="#3b82f6"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#colorOpen)"
                />
              </AreaChart>
            </ResponsiveContainer>
            <div className="flex justify-center gap-6 mt-4">
              {conversationData.map((item) => (
                <div key={item.name} className="flex items-center gap-2">
                  <div
                    className="h-3 w-3 rounded-full shadow-sm"
                    style={{ backgroundColor: item.color }}
                  ></div>
                  <span className="text-sm font-medium text-gray-700">{item.name}</span>
                  <span className="text-sm font-bold text-gray-900">{item.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Today's Messages Line Chart */}
        <Card className="hover:shadow-lg transition-all duration-300 border-purple-100">
          <CardHeader className="bg-gradient-to-r from-purple-50 to-pink-50 border-b border-purple-100">
            <CardTitle className="flex items-center gap-2 text-purple-900">
              <Activity className="h-5 w-5 text-purple-600" />
              Today&apos;s Message Activity
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={messageData} barSize={60}>
                <defs>
                  <linearGradient id="inboundGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8b5cf6" stopOpacity={1}/>
                    <stop offset="100%" stopColor="#a78bfa" stopOpacity={0.8}/>
                  </linearGradient>
                  <linearGradient id="outboundGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#06b6d4" stopOpacity={1}/>
                    <stop offset="100%" stopColor="#22d3ee" stopOpacity={0.8}/>
                  </linearGradient>
                  <linearGradient id="aiGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={1}/>
                    <stop offset="100%" stopColor="#34d399" stopOpacity={0.8}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                <XAxis
                  dataKey="name"
                  stroke="#6b7280"
                  style={{ fontSize: '12px', fontWeight: 500 }}
                  tickLine={false}
                />
                <YAxis
                  stroke="#6b7280"
                  style={{ fontSize: '12px' }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                    padding: '12px'
                  }}
                  cursor={{ fill: 'rgba(139, 92, 246, 0.1)' }}
                />
                <Bar dataKey="value" radius={[12, 12, 0, 0]}>
                  {messageData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={
                        entry.name === 'Inbound' ? 'url(#inboundGradient)' :
                        entry.name === 'Outbound' ? 'url(#outboundGradient)' :
                        'url(#aiGradient)'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            <div className="flex justify-center gap-6 mt-4">
              {messageData.map((item) => (
                <div key={item.name} className="flex items-center gap-2">
                  <div
                    className="h-3 w-3 rounded-full shadow-sm"
                    style={{ backgroundColor: item.color }}
                  ></div>
                  <span className="text-sm font-medium text-gray-700">{item.name}</span>
                  <span className="text-sm font-bold text-gray-900">{item.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
        <Card className="hover:shadow-lg transition-all duration-300">
          <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50">
            <CardTitle>AI Performance</CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="space-y-4">
              {aiPerformanceData.map((item) => (
                <div key={item.name}>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="font-medium text-gray-700">{item.name}</span>
                    <span className="font-bold text-gray-900">{item.value}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2.5">
                    <div
                      className={`h-2.5 rounded-full ${
                        item.name === 'AI Handled' ? 'bg-green-600' : 'bg-blue-600'
                      }`}
                      style={{
                        width: `${(item.value / (stats?.todayMessages || 1)) * 100}%`,
                      }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-all duration-300">
          <CardHeader className="bg-gradient-to-r from-blue-50 to-cyan-50">
            <CardTitle>Quick Stats</CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="space-y-4">
              <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                <span className="text-sm font-medium text-gray-700">Open Conversations</span>
                <Badge className="bg-blue-600 text-white">
                  {stats?.openConversations || 0}
                </Badge>
              </div>
              <div className="flex justify-between items-center p-3 bg-yellow-50 rounded-lg">
                <span className="text-sm font-medium text-gray-700">Escalated</span>
                <Badge className="bg-yellow-600 text-white">
                  {stats?.escalatedConversations || 0}
                </Badge>
              </div>
              <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                <span className="text-sm font-medium text-gray-700">Closed Today</span>
                <Badge className="bg-green-600 text-white">
                  {stats?.closedConversations || 0}
                </Badge>
              </div>
              <div className="flex justify-between items-center p-3 bg-purple-50 rounded-lg">
                <span className="text-sm font-medium text-gray-700">Avg Response Time</span>
                <span className="font-bold text-purple-600">
                  {stats?.averageResponseTime?.toFixed(1) || 0} min
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-all duration-300">
          <CardHeader className="bg-gradient-to-r from-orange-50 to-red-50">
            <CardTitle>Message Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="space-y-4">
              <div className="flex justify-between items-center p-3 bg-purple-50 rounded-lg">
                <span className="text-sm font-medium text-gray-700">Total Messages</span>
                <span className="font-bold text-xl text-purple-600">
                  {stats?.todayMessages || 0}
                </span>
              </div>
              <div className="flex justify-between items-center p-3 bg-cyan-50 rounded-lg">
                <span className="text-sm font-medium text-gray-700">Inbound</span>
                <span className="font-bold text-cyan-600">{stats?.todayInbound || 0}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-indigo-50 rounded-lg">
                <span className="text-sm font-medium text-gray-700">Outbound</span>
                <span className="font-bold text-indigo-600">{stats?.todayOutbound || 0}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                <span className="text-sm font-medium text-gray-700">AI Replies</span>
                <Badge className="bg-green-600 text-white">
                  {stats?.todayAiReplies || 0}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
