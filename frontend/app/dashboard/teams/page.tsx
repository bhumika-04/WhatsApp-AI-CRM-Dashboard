'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { teamsApi, usersApi } from '@/services/api';
import { Users, Plus, Edit, Trash2, Eye, UserPlus } from 'lucide-react';
import { TeamModal, TeamFormData } from '@/components/modals/TeamModal';
import { TeamMembersModal } from '@/components/modals/TeamMembersModal';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useToast } from '@/components/ui/toast';

export default function TeamsPage() {
  const router = useRouter();
  const [teams, setTeams] = useState<any[]>([]);
  const [teamMembers, setTeamMembers] = useState<Record<number, any[]>>({});
  const [managers, setManagers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [membersModalOpen, setMembersModalOpen] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState<any>(null);
  const [selectedTeamForMembers, setSelectedTeamForMembers] = useState<any>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [teamToDelete, setTeamToDelete] = useState<any>(null);
  const { showToast } = useToast();

  useEffect(() => {
    loadTeams();
    loadManagers();
  }, []);

  const loadTeams = async () => {
    try {
      const response = await teamsApi.getAll();
      setTeams(response.data);

      // Load members for each team
      const membersData: Record<number, any[]> = {};
      for (const team of response.data) {
        try {
          const membersResponse = await teamsApi.getMembers(team.id);
          membersData[team.id] = membersResponse.data;
        } catch (error) {
          console.error(`Failed to load members for team ${team.id}`, error);
          membersData[team.id] = [];
        }
      }
      setTeamMembers(membersData);
    } catch (error) {
      console.error('Failed to load teams', error);
      showToast('Failed to load teams', 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadManagers = async () => {
    try {
      const response = await usersApi.getAll();
      const managerUsers = response.data.filter(
        (user: any) => user.role === 'Manager' || user.role === 'HOD' || user.role === 'ADMIN'
      );
      setManagers(managerUsers);
    } catch (error) {
      console.error('Failed to load managers', error);
    }
  };

  const getTeamMembers = (teamId: number) => {
    return teamMembers[teamId] || [];
  };

  const handleCreateTeam = () => {
    setSelectedTeam(null);
    setModalOpen(true);
  };

  const handleEditTeam = (team: any) => {
    setSelectedTeam(team);
    setModalOpen(true);
  };

  const handleManageMembers = (team: any) => {
    setSelectedTeamForMembers(team);
    setMembersModalOpen(true);
  };

  const handleViewHierarchy = (teamId: number) => {
    router.push(`/dashboard/teams/${teamId}/hierarchy`);
  };

  const handleSubmitTeam = async (data: TeamFormData) => {
    try {
      if (selectedTeam) {
        await teamsApi.update(selectedTeam.id, data);
        showToast('Team updated successfully', 'success');
      } else {
        await teamsApi.create(data);
        showToast('Team created successfully', 'success');
      }
      loadTeams();
    } catch (error) {
      console.error('Failed to save team', error);
      showToast('Failed to save team', 'error');
      throw error;
    }
  };

  const handleDeleteClick = (team: any) => {
    setTeamToDelete(team);
    setDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!teamToDelete) return;
    try {
      await teamsApi.delete(teamToDelete.id);
      showToast('Team deleted successfully', 'success');
      loadTeams();
      setDeleteDialogOpen(false);
      setTeamToDelete(null);
    } catch (error) {
      console.error('Failed to delete team', error);
      showToast('Failed to delete team', 'error');
    }
  };

  const getStatusColor = (isActive: boolean) => {
    return isActive
      ? 'bg-green-100 text-green-700 border-green-200'
      : 'bg-gray-100 text-gray-700 border-gray-200';
  };

  return (
    <div className="p-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Teams</h1>
          <p className="text-gray-600 mt-2">Manage your teams and team members</p>
        </div>
        <Button onClick={handleCreateTeam}>
          <Plus className="mr-2 h-4 w-4" />
          Create Team
        </Button>
      </div>

      {/* Info Card - Team Management */}
      <Card className="mb-6 border-l-4 border-l-blue-500 bg-blue-50">
        <CardContent className="py-4">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0 h-8 w-8 rounded-full bg-blue-600 flex items-center justify-center">
              <Users className="h-5 w-5 text-white" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-blue-900 mb-1">Team-Centric Member Management</h3>
              <p className="text-sm text-blue-800">
                Click <strong>"Manage Members"</strong> on any team card to add users, assign roles (Admin/HOD/Manager/CRR),
                and set reporting managers within the team. You can assign multiple HODs, Managers, and CRRs to each team.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <div className="text-center py-12">Loading teams...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {teams.map((team) => {
            const members = getTeamMembers(team.id);

            return (
              <Card key={team.id} className="overflow-hidden">
                <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center flex-1">
                      <Users className="h-5 w-5 text-blue-600 mr-2" />
                      <CardTitle className="text-lg">{team.name}</CardTitle>
                    </div>
                    <Badge
                      className={`${getStatusColor(team.isActive)} border-2 font-bold`}
                    >
                      {team.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  {/* Team Info */}
                  <div className="p-4 space-y-3">
                    {team.description && (
                      <div>
                        <p className="text-sm text-gray-600">{team.description}</p>
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-500">Manager</p>
                        <p className="font-semibold text-gray-900">
                          {team.managerName || 'Not assigned'}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-gray-500 mb-1">Members</p>
                        <div className="flex items-center justify-end gap-2">
                          <p className="font-bold text-2xl text-blue-600">
                            {members.length}
                          </p>
                          {members.length > 0 && (
                            <button
                              onClick={() => handleViewHierarchy(team.id)}
                              className="p-1.5 rounded-lg bg-blue-100 hover:bg-blue-200 transition-all duration-200 group"
                              title="View team hierarchy"
                            >
                              <Eye className="h-5 w-5 text-blue-600 group-hover:text-blue-700" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="p-4 bg-gray-50 border-t-2 border-gray-100 flex gap-2">
                    <Button
                      variant="default"
                      size="sm"
                      className="flex-1 bg-blue-600 hover:bg-blue-700"
                      onClick={() => handleManageMembers(team)}
                    >
                      <UserPlus className="h-4 w-4 mr-1" />
                      Manage Members
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEditTeam(team)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDeleteClick(team)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {!loading && teams.length === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No teams found</h3>
            <p className="text-gray-600 mb-4">Get started by creating your first team</p>
            <Button onClick={handleCreateTeam}>
              <Plus className="mr-2 h-4 w-4" />
              Create Team
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Team Modal */}
      <TeamModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        onSubmit={handleSubmitTeam}
        team={selectedTeam}
        managers={managers}
      />

      {/* Team Members Modal */}
      {selectedTeamForMembers && (
        <TeamMembersModal
          open={membersModalOpen}
          onOpenChange={setMembersModalOpen}
          teamId={selectedTeamForMembers.id}
          teamName={selectedTeamForMembers.name}
          onMembersChanged={loadTeams}
        />
      )}

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={handleConfirmDelete}
        title="Delete Team"
        message={`Are you sure you want to delete "${teamToDelete?.name}"? This action cannot be undone.`}
        confirmText="Delete"
        variant="danger"
      />
    </div>
  );
}
