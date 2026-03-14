'use client';

import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { conversationsApi, messagesApi, sessionsApi } from '@/services/api';
import { Star, Clock, CheckCircle2, AlertTriangle, AlertCircle, Phone, Activity, MessageSquare } from 'lucide-react';
import { getRelativeTime } from '@/lib/utils';
import { useToast } from '@/components/ui/toast';

type FilterTab = 'all' | 'escalated' | 'done' | 'ai';

export default function ConversationsPage() {
  const [conversations, setConversations] = useState<any[]>([]);
  const [selectedConv, setSelectedConv] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<FilterTab>('all');
  const { showToast } = useToast();

  useEffect(() => {
    loadConversations();
    loadSessions();
  }, []);

  const loadConversations = async () => {
    try {
      const response = await conversationsApi.getAll();
      setConversations(response.data);
    } catch (error) {
      console.error('Failed to load conversations', error);
      showToast('Failed to load conversations', 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadSessions = async () => {
    try {
      const response = await sessionsApi.getAll();
      setSessions(response.data);
    } catch (error) {
      console.error('Failed to load sessions', error);
    }
  };

  const loadMessages = async (convId: number) => {
    try {
      const response = await messagesApi.getByConversation(convId);
      setMessages(response.data);
    } catch (error) {
      console.error('Failed to load messages', error);
      showToast('Failed to load messages', 'error');
    }
  };

  const handleSelectConversation = (conv: any) => {
    setSelectedConv(conv);
    loadMessages(conv.id);
  };

  const handleEscalate = async () => {
    if (!selectedConv) return;
    try {
      await conversationsApi.updateStatus(selectedConv.id, 'Escalated');
      showToast('Conversation escalated to manager successfully', 'success');
      loadConversations();
      setSelectedConv({ ...selectedConv, status: 'Escalated' });
    } catch (error) {
      console.error('Failed to escalate conversation', error);
      showToast('Failed to escalate conversation', 'error');
    }
  };

  const handleMarkResolved = async () => {
    if (!selectedConv) return;
    try {
      await conversationsApi.close(selectedConv.id);
      showToast('Conversation marked as resolved', 'success');
      loadConversations();
      setSelectedConv({ ...selectedConv, status: 'Closed' });
    } catch (error) {
      console.error('Failed to mark conversation as resolved', error);
      showToast('Failed to mark conversation as resolved', 'error');
    }
  };

  const getInitials = (name: string | undefined, phone: string) => {
    if (name) {
      return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    }
    return phone.slice(-2);
  };

  const getAvatarColor = (id: number) => {
    const colors = [
      'bg-blue-500',
      'bg-green-500',
      'bg-orange-500',
      'bg-purple-500',
      'bg-pink-500',
      'bg-indigo-500',
    ];
    return colors[id % colors.length];
  };

  const getFilteredConversations = () => {
    switch (activeFilter) {
      case 'escalated':
        return conversations.filter(c => c.status === 'Escalated');
      case 'done':
        return conversations.filter(c => c.status === 'Closed');
      case 'ai':
        return conversations.filter(c => c.isAiHandled);
      default:
        return conversations;
    }
  };

  const filteredConversations = getFilteredConversations();

  // Categorize conversations by priority/status
  const highPriorityConvs = filteredConversations.filter(c => c.status === 'Escalated');
  const activeConvs = filteredConversations.filter(c => c.status === 'Open' && c.status !== 'Escalated');
  const closedConvs = filteredConversations.filter(c => c.status === 'Closed');

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Top Navigation Bar */}
      <div className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <h1 className="text-xl font-bold text-gray-900">Conversations</h1>
          <div className="flex gap-2">
            <Button
              variant={activeFilter === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveFilter('all')}
              className={activeFilter === 'all' ? 'bg-purple-600 hover:bg-purple-700' : ''}
            >
              All
            </Button>
            <Button
              variant={activeFilter === 'escalated' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveFilter('escalated')}
              className={activeFilter === 'escalated' ? 'bg-orange-600 hover:bg-orange-700' : ''}
            >
              <AlertTriangle className="h-4 w-4 mr-1" />
              Escalated
            </Button>
            <Button
              variant={activeFilter === 'done' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveFilter('done')}
              className={activeFilter === 'done' ? 'bg-green-600 hover:bg-green-700' : ''}
            >
              <CheckCircle2 className="h-4 w-4 mr-1" />
              Done
            </Button>
            <Button
              variant={activeFilter === 'ai' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveFilter('ai')}
              className={activeFilter === 'ai' ? 'bg-blue-600 hover:bg-blue-700' : ''}
            >
              AI Turn
            </Button>
          </div>
        </div>
        <div className="flex items-center gap-4 text-sm text-gray-600">
          <span className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4" />
            {conversations.length} Total
          </span>
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-orange-500" />
            {highPriorityConvs.length} Escalated
          </span>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Left Side - Sessions List */}
        <div className="hidden xl:block w-64 border-r border-gray-200 bg-white overflow-y-auto">
          <div className="p-4 border-b border-gray-200 bg-gray-50">
            <h2 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
              <Phone className="h-4 w-4" />
              WhatsApp Sessions ({sessions.length})
            </h2>
          </div>
          <div className="divide-y divide-gray-100">
            {sessions.map((session) => (
              <div key={session.id} className="p-4 hover:bg-gray-50 transition">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-lg ${
                    session.isConnected ? 'bg-green-100' : 'bg-gray-100'
                  } flex items-center justify-center flex-shrink-0`}>
                    <Phone className={`h-5 w-5 ${
                      session.isConnected ? 'text-green-600' : 'text-gray-400'
                    }`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {session.phoneNumber}
                      </p>
                      {session.isConnected && (
                        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={`text-xs ${
                        session.isConnected ? 'bg-green-500' : 'bg-gray-400'
                      }`}>
                        {session.isConnected ? 'Online' : 'Offline'}
                      </Badge>
                      <span className="text-xs text-gray-500">
                        {session.assignedUserName || 'Unassigned'}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between text-xs">
                  <span className="text-gray-500 flex items-center gap-1">
                    <Activity className="h-3 w-3" />
                    {session.messagesYesterday || 0} msgs
                  </span>
                  {session.autoReplyEnabled && (
                    <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">
                      Auto Reply
                    </Badge>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Conversation List */}
        <div className="w-full sm:w-72 lg:w-80 border-r border-gray-200 bg-white overflow-y-auto flex-shrink-0">
          {loading ? (
            <div className="text-center py-12 text-gray-500">Loading conversations...</div>
          ) : (
            <div>
              {/* High Priority Section */}
              {highPriorityConvs.length > 0 && (
                <div>
                  <div className="px-4 py-2 bg-orange-50 border-b border-orange-100">
                    <h3 className="text-xs font-semibold text-orange-900 uppercase flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4" />
                      Escalated ({highPriorityConvs.length})
                    </h3>
                  </div>
                  {highPriorityConvs.map((conv) => (
                    <ConversationItem
                      key={conv.id}
                      conv={conv}
                      selectedConv={selectedConv}
                      onSelect={handleSelectConversation}
                      getInitials={getInitials}
                      getAvatarColor={getAvatarColor}
                      isHighPriority
                    />
                  ))}
                </div>
              )}

              {/* Active Conversations Section */}
              {activeConvs.length > 0 && (
                <div>
                  <div className="px-4 py-2 bg-blue-50 border-b border-blue-100">
                    <h3 className="text-xs font-semibold text-blue-900 uppercase">
                      Active ({activeConvs.length})
                    </h3>
                  </div>
                  {activeConvs.map((conv) => (
                    <ConversationItem
                      key={conv.id}
                      conv={conv}
                      selectedConv={selectedConv}
                      onSelect={handleSelectConversation}
                      getInitials={getInitials}
                      getAvatarColor={getAvatarColor}
                    />
                  ))}
                </div>
              )}

              {/* Closed Conversations Section */}
              {closedConvs.length > 0 && activeFilter === 'all' && (
                <div>
                  <div className="px-4 py-2 bg-gray-50 border-b border-gray-100">
                    <h3 className="text-xs font-semibold text-gray-600 uppercase">
                      Closed ({closedConvs.length})
                    </h3>
                  </div>
                  {closedConvs.map((conv) => (
                    <ConversationItem
                      key={conv.id}
                      conv={conv}
                      selectedConv={selectedConv}
                      onSelect={handleSelectConversation}
                      getInitials={getInitials}
                      getAvatarColor={getAvatarColor}
                    />
                  ))}
                </div>
              )}

              {filteredConversations.length === 0 && (
                <div className="text-center py-12 text-gray-500">
                  No conversations found
                </div>
              )}
            </div>
          )}
        </div>

        {/* Chat View */}
        <div className="hidden sm:flex flex-1 flex-col bg-white">
          {selectedConv ? (
            <>
              {/* Enhanced Chat Header */}
              <div className="bg-white border-b border-gray-200 p-4">
                <div className="flex items-center gap-3">
                  {/* Avatar */}
                  <div className={`w-12 h-12 rounded-full ${getAvatarColor(selectedConv.id)} flex items-center justify-center text-white font-medium flex-shrink-0`}>
                    {getInitials(selectedConv.customerName, selectedConv.customerPhone)}
                  </div>

                  {/* Info */}
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-base text-gray-900">
                        {selectedConv.customerName || 'Unknown Customer'}
                      </h3>
                      {selectedConv.category && (
                        <Badge variant="outline" className="text-xs">
                          {selectedConv.category}
                        </Badge>
                      )}
                      {selectedConv.status === 'Escalated' && (
                        <Badge className="text-xs bg-orange-500">
                          <AlertTriangle className="h-3 w-3 mr-1" />
                          Escalated
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-gray-500">
                      <span>{selectedConv.customerPhone}</span>
                      <span className="flex items-center gap-1">
                        <div className={`w-2 h-2 rounded-full ${selectedConv.status === 'Open' ? 'bg-green-500' : 'bg-gray-400'}`}></div>
                        {selectedConv.status === 'Open' ? 'Active' : selectedConv.status}
                      </span>
                      {selectedConv.assignedUserName && (
                        <span>Assigned to: {selectedConv.assignedUserName}</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Messages with Category Badges */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-gray-50">
                {messages.length === 0 ? (
                  <div className="text-center py-12 text-gray-500">
                    No messages in this conversation
                  </div>
                ) : (
                  messages.map((msg, idx) => (
                    <div key={msg.id}>
                      {/* Category Badge - Show on first message or when category changes */}
                      {(idx === 0 || messages[idx - 1]?.category !== msg.category) && msg.category && (
                        <div className="flex justify-center mb-4">
                          <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">
                            {msg.category}
                          </Badge>
                        </div>
                      )}

                      <div className="flex items-start gap-3">
                        {/* Avatar */}
                        <div className={`w-8 h-8 rounded-full ${
                          msg.direction === 'inbound'
                            ? getAvatarColor(selectedConv.id)
                            : 'bg-gray-400'
                        } flex items-center justify-center text-white font-medium text-xs flex-shrink-0`}>
                          {msg.direction === 'inbound'
                            ? getInitials(selectedConv.customerName, selectedConv.customerPhone)
                            : msg.isAiGenerated ? 'AI' : 'ME'
                          }
                        </div>

                        {/* Message Content */}
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-sm font-medium text-gray-900">
                              {msg.direction === 'inbound'
                                ? (selectedConv.customerName || 'Customer')
                                : msg.isAiGenerated ? 'AI Assistant' : 'You'
                              }
                            </span>
                            <span className="text-xs text-gray-400">{getRelativeTime(msg.createdAt)}</span>
                            {msg.isAiGenerated && (
                              <Badge variant="outline" className="text-xs bg-purple-50 text-purple-700 border-purple-200">
                                AI
                              </Badge>
                            )}
                          </div>
                          <div className={`rounded-lg px-4 py-3 shadow-sm border ${
                            msg.direction === 'inbound'
                              ? 'bg-white border-gray-200'
                              : 'bg-blue-50 border-blue-200'
                          }`}>
                            <p className="text-sm text-gray-700">{msg.content}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Action Buttons */}
              <div className="bg-white border-t border-gray-200 p-4">
                <div className="flex gap-3">
                  <Button
                    onClick={handleMarkResolved}
                    disabled={selectedConv.status === 'Closed'}
                    className="flex-1 bg-green-600 hover:bg-green-700 text-white font-medium py-6 rounded-lg"
                  >
                    <CheckCircle2 className="h-5 w-5 mr-2" />
                    Mark as Resolved
                  </Button>
                  <Button
                    onClick={handleEscalate}
                    disabled={selectedConv.status === 'Escalated' || selectedConv.status === 'Closed'}
                    className="flex-1 bg-orange-600 hover:bg-orange-700 text-white font-medium py-6 rounded-lg"
                  >
                    <AlertTriangle className="h-5 w-5 mr-2" />
                    Escalate to Manager
                  </Button>
                </div>
                {selectedConv.status === 'Closed' && (
                  <p className="text-xs text-gray-500 mt-3 text-center">This conversation is closed</p>
                )}
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-gray-500">
              <div className="text-center">
                <Clock className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                <p>Select a conversation to view messages</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Conversation Item Component
function ConversationItem({
  conv,
  selectedConv,
  onSelect,
  getInitials,
  getAvatarColor,
  isHighPriority = false
}: {
  conv: any;
  selectedConv: any;
  onSelect: (conv: any) => void;
  getInitials: (name: string | undefined, phone: string) => string;
  getAvatarColor: (id: number) => string;
  isHighPriority?: boolean;
}) {
  return (
    <div
      onClick={() => onSelect(conv)}
      className={`p-4 cursor-pointer hover:bg-gray-50 transition border-b border-gray-100 ${
        selectedConv?.id === conv.id ? 'bg-blue-50' : ''
      } ${isHighPriority ? 'bg-orange-50/30' : ''}`}
    >
      <div className="flex items-start gap-3">
        {/* Avatar */}
        <div className={`w-10 h-10 rounded-full ${getAvatarColor(conv.id)} flex items-center justify-center text-white font-medium text-sm flex-shrink-0 relative`}>
          {getInitials(conv.customerName, conv.customerPhone)}
          {isHighPriority && (
            <div className="absolute -top-1 -right-1 w-5 h-5 bg-orange-500 rounded-full flex items-center justify-center">
              <AlertCircle className="h-3 w-3 text-white" />
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-1">
            <h3 className="font-semibold text-sm text-gray-900 truncate">
              {conv.customerName || 'Unknown Customer'}
            </h3>
            <Star className="h-4 w-4 text-gray-400 hover:text-yellow-500 cursor-pointer flex-shrink-0" />
          </div>
          <p className="text-xs text-gray-500 mb-1">{conv.customerPhone}</p>
          <p className="text-sm text-gray-600 truncate mb-1">{conv.lastMessagePreview}</p>
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-400">
              {conv.lastMessageAt ? getRelativeTime(conv.lastMessageAt) : 'No messages'}
            </p>
            <Badge
              variant={
                conv.status === 'Open' ? 'success' :
                conv.status === 'Escalated' ? 'warning' : 'secondary'
              }
              className="text-xs"
            >
              {conv.status}
            </Badge>
          </div>
        </div>
      </div>
    </div>
  );
}
