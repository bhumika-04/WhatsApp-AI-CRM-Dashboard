using WhatsAppCRM.Models.DTOs;
using WhatsAppCRM.Models.Entities;
using WhatsAppCRM.Repositories;

namespace WhatsAppCRM.Services;

public class ConversationService
{
    private readonly ConversationRepository _conversationRepo;
    private readonly MessageRepository _messageRepo;
    private readonly WhatsAppSessionRepository _sessionRepo;
    private readonly UserRepository _userRepo;

    public ConversationService(
        ConversationRepository conversationRepo,
        MessageRepository messageRepo,
        WhatsAppSessionRepository sessionRepo,
        UserRepository userRepo)
    {
        _conversationRepo = conversationRepo;
        _messageRepo = messageRepo;
        _sessionRepo = sessionRepo;
        _userRepo = userRepo;
    }

    public async Task<ConversationDetailDTO?> GetConversationDetailAsync(int id)
    {
        var conversation = await _conversationRepo.GetByIdAsync(id);
        if (conversation == null) return null;

        var messages = await _messageRepo.GetByConversationIdAsync(id);
        var session = await _sessionRepo.GetByIdAsync(conversation.SessionId);
        var assignedUser = await _userRepo.GetByIdAsync(conversation.AssignedUserId);

        return new ConversationDetailDTO
        {
            Id = conversation.Id,
            SessionId = conversation.SessionId,
            CustomerPhone = conversation.CustomerPhone,
            CustomerName = conversation.CustomerName,
            BusinessPhone = conversation.BusinessPhone,
            Status = conversation.Status,
            Priority = conversation.Priority,
            AssignedUser = assignedUser != null ? MapToUserDTO(assignedUser) : null!,
            Session = session != null ? MapToSessionDTO(session, assignedUser?.FullName ?? "") : null!,
            Messages = messages.Select(MapToMessageDTO).ToList(),
            LastMessageAt = conversation.LastMessageAt,
            CreatedAt = conversation.CreatedAt,
            ClosedAt = conversation.ClosedAt
        };
    }

    public async Task<List<ConversationListDTO>> GetAllConversationsAsync(string? status = null, int? assignedUserId = null)
    {
        var conversations = await _conversationRepo.GetAllAsync(status, assignedUserId);
        var result = new List<ConversationListDTO>();

        foreach (var conv in conversations)
        {
            var session = await _sessionRepo.GetByIdAsync(conv.SessionId);
            var user = await _userRepo.GetByIdAsync(conv.AssignedUserId);
            var recentMessages = await _messageRepo.GetRecentMessagesAsync(conv.Id, 1);

            result.Add(new ConversationListDTO
            {
                Id = conv.Id,
                CustomerPhone = conv.CustomerPhone,
                CustomerName = conv.CustomerName,
                BusinessPhone = conv.BusinessPhone,
                Status = conv.Status,
                Priority = conv.Priority,
                AssignedUserName = user?.FullName ?? "",
                SessionDisplayName = session?.DisplayName ?? session?.PhoneNumber ?? "",
                LastMessageAt = conv.LastMessageAt,
                LastMessagePreview = recentMessages.FirstOrDefault()?.Content,
                UnreadCount = 0, // TODO: Implement unread tracking
                CreatedAt = conv.CreatedAt
            });
        }

        return result;
    }

    public async Task<Conversation?> GetOrCreateConversationAsync(int sessionId, string customerPhone, string? customerName = null)
    {
        // Try to get existing conversation
        var existing = await _conversationRepo.GetBySessionAndCustomerAsync(sessionId, customerPhone);
        if (existing != null) return existing;

        // Get session to get business phone and assigned user
        var session = await _sessionRepo.GetByIdAsync(sessionId);
        if (session == null) throw new Exception("Session not found");

        // Create new conversation
        var conversation = new Conversation
        {
            SessionId = sessionId,
            CustomerPhone = customerPhone,
            CustomerName = customerName,
            BusinessPhone = session.PhoneNumber,
            AssignedUserId = session.AssignedUserId,
            Status = "Open",
            Priority = "Normal",
            CreatedAt = DateTime.UtcNow
        };

        conversation.Id = await _conversationRepo.CreateAsync(conversation);
        return conversation;
    }

    public async Task<bool> UpdateConversationStatusAsync(int id, string status)
    {
        return await _conversationRepo.UpdateStatusAsync(id, status);
    }

    public async Task<bool> UpdateLastMessageTimeAsync(int conversationId)
    {
        var conversation = await _conversationRepo.GetByIdAsync(conversationId);
        if (conversation == null) return false;

        conversation.LastMessageAt = DateTime.UtcNow;
        return await _conversationRepo.UpdateAsync(conversation);
    }

    private UserDTO MapToUserDTO(User user) => new()
    {
        Id = user.Id,
        FullName = user.FullName,
        Email = user.Email,
        Role = user.Role,
        IsActive = user.IsActive,
        CreatedAt = user.CreatedAt
    };

    private WhatsAppSessionDTO MapToSessionDTO(WhatsAppSession session, string assignedUserName) => new()
    {
        Id = session.Id,
        Provider = session.Provider,
        PhoneNumber = session.PhoneNumber,
        DisplayName = session.DisplayName,
        AssignedUserName = assignedUserName,
        IsConnected = session.IsConnected,
        IsActive = session.IsActive,
        AutoReplyEnabled = session.AutoReplyEnabled,
        MessagesToday = session.MessagesToday,
        LastActiveAt = session.LastActiveAt,
        CreatedAt = session.CreatedAt
    };

    private MessageDTO MapToMessageDTO(Message message) => new()
    {
        Id = message.Id,
        ConversationId = message.ConversationId,
        Direction = message.Direction,
        MessageType = message.MessageType,
        Content = message.Content,
        MediaUrl = message.MediaUrl,
        IsAiGenerated = message.IsAiGenerated,
        Intent = message.Intent,
        Confidence = message.Confidence,
        CreatedAt = message.CreatedAt,
        DeliveredAt = message.DeliveredAt,
        ReadAt = message.ReadAt
    };
}
