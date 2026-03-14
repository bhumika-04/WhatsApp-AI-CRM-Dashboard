'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, Settings, LogOut, ChevronDown, MessageSquare, AlertTriangle, CheckCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

// Mock notifications data
const mockNotifications = [
  {
    id: 1,
    type: 'escalation',
    title: 'New Escalation',
    message: 'Conversation #1234 has been escalated to you',
    time: '5 min ago',
    read: false,
    icon: AlertTriangle,
    iconColor: 'text-orange-600',
    iconBg: 'bg-orange-100',
  },
  {
    id: 2,
    type: 'message',
    title: 'New Message',
    message: 'Customer replied to conversation #1235',
    time: '15 min ago',
    read: false,
    icon: MessageSquare,
    iconColor: 'text-blue-600',
    iconBg: 'bg-blue-100',
  },
  {
    id: 3,
    type: 'resolved',
    title: 'Escalation Resolved',
    message: 'Your escalation #1230 has been resolved',
    time: '1 hour ago',
    read: true,
    icon: CheckCircle,
    iconColor: 'text-green-600',
    iconBg: 'bg-green-100',
  },
];

export default function Header() {
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notificationList, setNotificationList] = useState(mockNotifications);
  const menuRef = useRef<HTMLDivElement>(null);
  const notificationRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const unreadCount = notificationList.filter(n => !n.read).length;

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowProfileMenu(false);
      }
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSettingsClick = () => {
    setShowProfileMenu(false);
    router.push('/dashboard/settings');
  };

  const handleLogout = () => {
    setShowProfileMenu(false);
    // Add logout logic here
    router.push('/');
  };

  const handleNotificationClick = (notificationId: number) => {
    // Mark notification as read
    setNotificationList(prev =>
      prev.map(n => n.id === notificationId ? { ...n, read: true } : n)
    );
  };

  const handleMarkAllRead = () => {
    setNotificationList(prev => prev.map(n => ({ ...n, read: true })));
  };

  return (
    <header className="hidden lg:flex h-16 items-center justify-end px-6 bg-white border-b border-gray-200 shadow-sm">
      <div className="flex items-center gap-4">
        {/* Notification Bell */}
        <div className="relative" ref={notificationRef}>
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative p-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <Bell className="h-5 w-5 text-gray-600" />
            {unreadCount > 0 && (
              <Badge className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 bg-red-500 text-white text-xs border-2 border-white">
                {unreadCount}
              </Badge>
            )}
          </button>

          {/* Notifications Dropdown */}
          {showNotifications && (
            <div className="absolute right-0 mt-2 w-96 bg-white rounded-lg shadow-lg border border-gray-200 z-50 max-h-[500px] flex flex-col">
              {/* Header */}
              <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-gray-900">Notifications</h3>
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    className="text-xs text-blue-600 hover:text-blue-700 font-medium"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              {/* Notifications List */}
              <div className="overflow-y-auto max-h-96">
                {notificationList.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <Bell className="h-12 w-12 mx-auto mb-2 text-gray-300" />
                    <p className="text-sm">No notifications</p>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {notificationList.map((notification) => {
                      const Icon = notification.icon;
                      return (
                        <button
                          key={notification.id}
                          onClick={() => handleNotificationClick(notification.id)}
                          className={cn(
                            'w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors',
                            !notification.read && 'bg-blue-50/50'
                          )}
                        >
                          <div className="flex gap-3">
                            <div className={cn('flex-shrink-0 h-10 w-10 rounded-lg flex items-center justify-center', notification.iconBg)}>
                              <Icon className={cn('h-5 w-5', notification.iconColor)} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-2 mb-1">
                                <p className={cn(
                                  'text-sm font-medium text-gray-900',
                                  !notification.read && 'font-semibold'
                                )}>
                                  {notification.title}
                                </p>
                                {!notification.read && (
                                  <div className="flex-shrink-0 h-2 w-2 rounded-full bg-blue-600 mt-1"></div>
                                )}
                              </div>
                              <p className="text-sm text-gray-600 line-clamp-2">
                                {notification.message}
                              </p>
                              <p className="text-xs text-gray-400 mt-1">{notification.time}</p>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Footer */}
              {notificationList.length > 0 && (
                <div className="px-4 py-3 border-t border-gray-200">
                  <button
                    onClick={() => {
                      setShowNotifications(false);
                      router.push('/dashboard/notifications');
                    }}
                    className="text-sm text-blue-600 hover:text-blue-700 font-medium w-full text-center hover:underline transition-all"
                  >
                    View all notifications
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Profile Dropdown */}
        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <div className="h-9 w-9 rounded-full bg-blue-600 flex items-center justify-center">
              <span className="text-sm font-bold text-white">BH</span>
            </div>
            <div className="text-left">
              <p className="text-sm font-semibold text-gray-900">Bhumika</p>
              <p className="text-xs text-gray-500">HOD</p>
            </div>
            <ChevronDown
              className={cn(
                'h-4 w-4 text-gray-600 transition-transform duration-200',
                showProfileMenu && 'rotate-180'
              )}
            />
          </button>

          {/* Dropdown Menu */}
          {showProfileMenu && (
            <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
              {/* Profile Info */}
              <div className="px-4 py-3 border-b border-gray-100">
                <p className="text-sm font-semibold text-gray-900">Bhumika</p>
                <p className="text-xs text-gray-500">admin@example.com</p>
                <Badge className="mt-2 bg-blue-100 text-blue-700 text-xs">HOD</Badge>
              </div>

              {/* Menu Items */}
              <div className="py-1">
                <button
                  onClick={handleSettingsClick}
                  className="w-full flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <Settings className="h-4 w-4" />
                  Settings
                </button>
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
