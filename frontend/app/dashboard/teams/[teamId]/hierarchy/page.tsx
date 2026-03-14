'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { teamsApi } from '@/services/api';
import { ArrowLeft, Users, User, ZoomIn, ZoomOut, Maximize2, Trash2 } from 'lucide-react';
import { useToast } from '@/components/ui/toast';

interface TeamMember {
  userId: number;
  fullName: string;
  email: string;
  roleInTeam: string;
  isActive: boolean;
  managerId: number | null;
}

interface TreeNode {
  member: TeamMember;
  children: TreeNode[];
}

export default function TeamHierarchyPage() {
  const params = useParams();
  const router = useRouter();
  const teamId = parseInt(params.teamId as string);
  const [team, setTeam] = useState<any>(null);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [zoomLevel, setZoomLevel] = useState(100);
  const { showToast } = useToast();

  useEffect(() => {
    loadTeamAndMembers();
  }, [teamId]);

  const loadTeamAndMembers = async () => {
    try {
      // Load team details
      const teamResponse = await teamsApi.getAll();
      const currentTeam = teamResponse.data.find((t: any) => t.id === teamId);
      setTeam(currentTeam);

      // Load team members
      const membersResponse = await teamsApi.getMembers(teamId);
      setMembers(membersResponse.data);
    } catch (error) {
      console.error('Failed to load team hierarchy', error);
      showToast('Failed to load team hierarchy', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Build hierarchical tree structure
  const buildTree = (): TreeNode[] => {
    const memberMap = new Map<number, TeamMember>();
    members.forEach(m => memberMap.set(m.userId, m));

    const roots: TreeNode[] = [];
    const childrenMap = new Map<number, TreeNode[]>();

    // Initialize children map
    members.forEach(member => {
      childrenMap.set(member.userId, []);
    });

    // Build parent-child relationships
    members.forEach(member => {
      if (member.managerId === null) {
        // This is a root node
        roots.push({
          member,
          children: []
        });
      } else if (childrenMap.has(member.managerId)) {
        // Add as child to manager
        childrenMap.get(member.managerId)!.push({
          member,
          children: []
        });
      }
    });

    // Recursively attach children
    const attachChildren = (node: TreeNode) => {
      const children = childrenMap.get(node.member.userId) || [];
      node.children = children;
      children.forEach(child => attachChildren(child));
    };

    roots.forEach(root => attachChildren(root));

    return roots;
  };

  const getRoleBadgeColor = (roleInTeam: string) => {
    switch (roleInTeam) {
      case 'Admin':
        return 'bg-gradient-to-r from-purple-100 to-purple-200 text-purple-700 border-purple-300';
      case 'HOD':
        return 'bg-gradient-to-r from-blue-100 to-blue-200 text-blue-700 border-blue-300';
      case 'Manager':
        return 'bg-gradient-to-r from-blue-100 to-indigo-200 text-blue-700 border-blue-300';
      case 'CRR':
        return 'bg-gradient-to-r from-green-100 to-green-200 text-green-700 border-green-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getRoleAvatarColor = (roleInTeam: string) => {
    switch (roleInTeam) {
      case 'Admin':
        return 'from-purple-500 to-purple-700';
      case 'HOD':
        return 'from-blue-500 to-blue-700';
      case 'Manager':
        return 'from-blue-400 to-indigo-600';
      case 'CRR':
        return 'from-green-500 to-green-700';
      default:
        return 'from-gray-500 to-gray-700';
    }
  };

  const getStatusColor = (isActive: boolean) => {
    return isActive ? 'text-green-600' : 'text-orange-600';
  };

  const getStatusText = (isActive: boolean) => {
    return isActive ? 'Online' : 'Away';
  };

  const handleZoomIn = () => {
    setZoomLevel((prev) => Math.min(prev + 10, 150));
  };

  const handleZoomOut = () => {
    setZoomLevel((prev) => Math.max(prev - 10, 50));
  };

  const handleResetZoom = () => {
    setZoomLevel(100);
  };

  const handleRemoveMember = async (userId: number, fullName: string) => {
    if (!confirm(`Are you sure you want to remove ${fullName} from this team?`)) return;

    try {
      await teamsApi.removeMember(teamId, userId);
      showToast('Team member removed successfully', 'success');
      loadTeamAndMembers();
    } catch (error) {
      console.error('Failed to remove team member', error);
      showToast('Failed to remove team member', 'error');
    }
  };

  const renderMemberCard = (node: TreeNode) => {
    return (
      <div className="flex flex-col items-center group">
        {/* Member Card */}
        <div className="bg-white rounded-lg border-2 border-gray-200 shadow-md hover:shadow-lg transition-all duration-200 w-44 sm:w-52 lg:w-56 relative hover:border-blue-400">
          {/* Online Status Indicator */}
          <div className="absolute top-2 right-2">
            <div className={`w-2.5 h-2.5 rounded-full ${node.member.isActive ? 'bg-green-500' : 'bg-orange-500'}`}></div>
          </div>

          {/* Remove Button - Shows on hover */}
          <button
            onClick={() => handleRemoveMember(node.member.userId, node.member.fullName)}
            className="absolute top-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 p-1 rounded-md bg-red-500 hover:bg-red-600 text-white"
            title={`Remove ${node.member.fullName}`}
          >
            <Trash2 className="h-3 w-3" />
          </button>

          <div className="p-2 sm:p-3">
            {/* Avatar and Basic Info */}
            <div className="flex flex-col items-center gap-1 sm:gap-2 mb-2 sm:mb-3">
              <div className={`h-10 w-10 sm:h-12 sm:w-12 rounded-lg bg-gradient-to-br ${getRoleAvatarColor(node.member.roleInTeam)} flex items-center justify-center text-white font-bold text-sm sm:text-base shadow-md`}>
                {node.member.fullName
                  ?.split(' ')
                  .map((n: string) => n[0])
                  .join('')
                  .toUpperCase()
                  .slice(0, 2) || 'U'}
              </div>
              <div className="text-center w-full">
                <h3 className="font-bold text-gray-900 text-xs sm:text-sm truncate">
                  {node.member.fullName}
                </h3>
                <p className="text-[10px] sm:text-xs text-gray-600 truncate">{node.member.email}</p>
              </div>
            </div>

            {/* Role Badge */}
            <div className="flex justify-center mb-1 sm:mb-2">
              <Badge className={`text-[10px] sm:text-xs border font-semibold px-1.5 sm:px-2 py-0.5 ${getRoleBadgeColor(node.member.roleInTeam)}`}>
                {node.member.roleInTeam}
              </Badge>
            </div>

            {/* Status and Team Count */}
            <div className="flex items-center justify-center gap-1 sm:gap-2 text-[10px] sm:text-xs">
              <div className="flex items-center gap-1">
                <div className={`w-1.5 h-1.5 rounded-full ${node.member.isActive ? 'bg-green-500' : 'bg-orange-500'}`}></div>
                <span className={`font-medium ${getStatusColor(node.member.isActive)}`}>
                  {getStatusText(node.member.isActive)}
                </span>
              </div>
              {node.children.length > 0 && (
                <>
                  <span className="text-gray-400">•</span>
                  <span className="text-gray-600">
                    {node.children.length} {node.children.length !== 1 ? 'Reports' : 'Report'}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderTreeNode = (node: TreeNode, isRoot: boolean = false): JSX.Element => {
    const hasChildren = node.children.length > 0;

    return (
      <div key={node.member.userId} className="flex flex-col items-center">
        {/* Render current node */}
        {renderMemberCard(node)}

        {/* Render children if any */}
        {hasChildren && (
          <div className="flex flex-col items-center mt-4 sm:mt-6">
            {/* Vertical line from parent */}
            <div className="w-px h-6 sm:h-8 bg-gradient-to-b from-blue-400 to-blue-300"></div>

            {/* Horizontal line connecting children */}
            {node.children.length > 1 && (
              <div className="relative w-full flex justify-center">
                <div
                  className="h-px bg-gradient-to-r from-blue-300 via-blue-400 to-blue-300 absolute"
                  style={{
                    width: `${(node.children.length - 1) * (typeof window !== 'undefined' && window.innerWidth < 640 ? 180 : 250)}px`,
                    top: '0',
                  }}
                ></div>
              </div>
            )}

            {/* Children nodes */}
            <div className="flex gap-4 sm:gap-6 lg:gap-8 mt-0">
              {node.children.map((child, index) => (
                <div key={child.member.userId} className="flex flex-col items-center">
                  {/* Vertical line to child */}
                  <div className="w-px h-6 sm:h-8 bg-gradient-to-b from-blue-400 to-blue-300"></div>
                  {/* Child node */}
                  {renderTreeNode(child, false)}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const tree = buildTree();

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading team hierarchy...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 p-4 sm:p-6 lg:p-8">
      <div className="max-w-[95%] mx-auto">
        {/* Header */}
        <div className="mb-4 sm:mb-6">
          <Button
            variant="outline"
            onClick={() => router.push('/dashboard/teams')}
            className="mb-4 hover:bg-white"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Teams
          </Button>

          <div className="bg-white rounded-xl shadow-lg p-4 sm:p-6 border border-gray-200">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 mb-2 flex items-center gap-3">
                  <div className="h-8 w-8 sm:h-10 sm:w-10 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center">
                    <Users className="h-4 w-4 sm:h-6 sm:w-6 text-white" />
                  </div>
                  <span className="truncate">{team?.name} - Hierarchy</span>
                </h1>
                <p className="text-sm sm:text-base text-gray-600">
                  {members.length} member{members.length !== 1 ? 's' : ''}
                </p>
              </div>

              {/* Zoom Controls */}
              <div className="flex items-center gap-2 sm:gap-3">
                <div className="flex items-center gap-1 sm:gap-2 bg-gray-50 rounded-lg p-1 border border-gray-200">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleZoomOut}
                    disabled={zoomLevel <= 50}
                    className="h-7 w-7 sm:h-8 sm:w-8 p-0"
                    title="Zoom Out"
                  >
                    <ZoomOut className="h-3 w-3 sm:h-4 sm:w-4" />
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleResetZoom}
                    className="h-7 sm:h-8 px-2 sm:px-3 text-xs font-semibold min-w-[50px] sm:min-w-[60px]"
                    title="Reset Zoom"
                  >
                    {zoomLevel}%
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleZoomIn}
                    disabled={zoomLevel >= 150}
                    className="h-7 w-7 sm:h-8 sm:w-8 p-0"
                    title="Zoom In"
                  >
                    <ZoomIn className="h-3 w-3 sm:h-4 sm:w-4" />
                  </Button>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setZoomLevel(60)}
                  className="hidden sm:flex items-center gap-2"
                  title="Fit to screen"
                >
                  <Maximize2 className="h-4 w-4" />
                  Fit View
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Hierarchy Tree */}
        <Card className="shadow-xl border-2 border-gray-200 bg-white overflow-x-auto">
          <CardContent className="p-4 sm:p-8 lg:p-12">
            {members.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <User className="h-16 w-16 mx-auto mb-4 opacity-50" />
                <p className="text-lg font-semibold mb-2">No members in this team yet</p>
                <p className="text-sm">Add members to see the team hierarchy</p>
              </div>
            ) : (
              <div className="flex justify-center">
                <div
                  className="inline-block transition-transform duration-300"
                  style={{
                    transform: `scale(${zoomLevel / 100})`,
                    transformOrigin: 'top center'
                  }}
                >
                  {tree.map(node => (
                    <div key={node.member.userId} className="mb-8">
                      {renderTreeNode(node, true)}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
