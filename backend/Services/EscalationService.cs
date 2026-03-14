using WhatsAppCRM.Models.DTOs;
using WhatsAppCRM.Models.Entities;
using WhatsAppCRM.Repositories;
using Microsoft.Extensions.Logging;

namespace WhatsAppCRM.Services;

public class EscalationService
{
    private readonly EscalationRepository _escalationRepo;
    private readonly ConversationRepository _conversationRepo;
    private readonly UserRepository _userRepo;
    private readonly TeamMemberRepository _teamMemberRepo;
    private readonly ILogger<EscalationService> _logger;

    public EscalationService(
        EscalationRepository escalationRepo,
        ConversationRepository conversationRepo,
        UserRepository userRepo,
        TeamMemberRepository teamMemberRepo,
        ILogger<EscalationService> logger)
    {
        _escalationRepo = escalationRepo;
        _conversationRepo = conversationRepo;
        _userRepo = userRepo;
        _teamMemberRepo = teamMemberRepo;
        _logger = logger;
    }

    public async Task<Escalation> CreateEscalationAsync(
        int conversationId,
        int escalatedToUserId,
        int? escalatedFromUserId = null,
        string? reason = null,
        string priority = "Normal")
    {
        var escalation = new Escalation
        {
            ConversationId = conversationId,
            EscalatedFromUserId = escalatedFromUserId,
            EscalatedToUserId = escalatedToUserId,
            Reason = reason,
            Priority = priority,
            Status = "Pending",
            EscalatedAt = DateTime.UtcNow
        };

        escalation.Id = await _escalationRepo.CreateAsync(escalation);

        // Update conversation status
        var conversation = await _conversationRepo.GetByIdAsync(conversationId);
        if (conversation != null)
        {
            conversation.Status = "Escalated";
            conversation.AssignedUserId = escalatedToUserId;
            await _conversationRepo.UpdateAsync(conversation);
        }

        var escalatedToUser = await _userRepo.GetByIdAsync(escalatedToUserId);
        _logger.LogInformation("✓ Escalation created: Conversation #{ConversationId} escalated to {UserName} (Priority: {Priority})",
            conversationId, escalatedToUser?.FullName ?? "Unknown", priority);

        return escalation;
    }

    public async Task<bool> ResolveEscalationAsync(int escalationId, string? resolutionNotes = null)
    {
        var escalation = await _escalationRepo.GetByIdAsync(escalationId);
        var result = await _escalationRepo.ResolveAsync(escalationId, resolutionNotes);

        if (result)
        {
            if (escalation != null)
            {
                // Update conversation status back to Open
                await _conversationRepo.UpdateStatusAsync(escalation.ConversationId, "Open");

                _logger.LogInformation("✓ Escalation resolved: Escalation #{EscalationId} for Conversation #{ConversationId}",
                    escalationId, escalation.ConversationId);
            }
        }

        return result;
    }

    public async Task<List<EscalationDTO>> GetAllEscalationsAsync(string? status = null, int? escalatedToUserId = null)
    {
        var escalations = await _escalationRepo.GetAllAsync(status, escalatedToUserId);
        var result = new List<EscalationDTO>();

        foreach (var esc in escalations)
        {
            var conversation = await _conversationRepo.GetByIdAsync(esc.ConversationId);
            var escalatedToUser = await _userRepo.GetByIdAsync(esc.EscalatedToUserId);
            User? escalatedFromUser = null;

            if (esc.EscalatedFromUserId.HasValue)
            {
                escalatedFromUser = await _userRepo.GetByIdAsync(esc.EscalatedFromUserId.Value);
            }

            result.Add(new EscalationDTO
            {
                Id = esc.Id,
                ConversationId = esc.ConversationId,
                EscalatedFromUserName = escalatedFromUser?.FullName,
                EscalatedToUserName = escalatedToUser?.FullName ?? "",
                Reason = esc.Reason,
                Priority = esc.Priority,
                Status = esc.Status,
                EscalatedAt = esc.EscalatedAt,
                ResolvedAt = esc.ResolvedAt,
                ResolutionNotes = esc.ResolutionNotes,
                CustomerPhone = conversation?.CustomerPhone ?? "",
                CustomerName = conversation?.CustomerName,
                BusinessPhone = conversation?.BusinessPhone ?? ""
            });
        }

        return result;
    }

    public async Task<User?> GetNextEscalationUserAsync(int currentUserId, int? teamId = null)
    {
        var currentUser = await _userRepo.GetByIdAsync(currentUserId);
        if (currentUser == null) return null;

        // IMPORTANT: We need to find which team context this user is working in
        // If teamId is not provided, we cannot determine escalation path
        if (!teamId.HasValue)
        {
            return null;
        }

        // Get current user's TeamMember record for this team
        var currentMembership = await _teamMemberRepo.GetByTeamAndUserAsync(teamId.Value, currentUserId);
        if (currentMembership == null)
        {
            return null; // User not in this team
        }

        // Follow TeamMembers.ManagerId chain for escalation
        if (currentMembership.ManagerId.HasValue)
        {
            var manager = await _userRepo.GetByIdAsync(currentMembership.ManagerId.Value);
            if (manager != null && manager.IsActive)
            {
                return manager;
            }
        }

        // If no manager assigned, fallback to role-based escalation within team
        var teamMembers = await _teamMemberRepo.GetMembersByTeamAsync(teamId.Value);

        // Try to find next level up in same team
        var nextLevelMember = currentMembership.RoleInTeam switch
        {
            "CRR" => teamMembers.FirstOrDefault(tm => tm.RoleInTeam == "Manager" && tm.IsActive),
            "Manager" => teamMembers.FirstOrDefault(tm => tm.RoleInTeam == "HOD" && tm.IsActive),
            "HOD" => teamMembers.FirstOrDefault(tm => tm.RoleInTeam == "Admin" && tm.IsActive),
            _ => null
        };

        return nextLevelMember?.User;
    }
}
