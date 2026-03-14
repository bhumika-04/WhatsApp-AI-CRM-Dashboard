using Microsoft.AspNetCore.SignalR;

namespace WhatsAppCRM.Services;

public class NotificationHub : Hub
{
    private readonly ILogger<NotificationHub> _logger;

    public NotificationHub(ILogger<NotificationHub> logger)
    {
        _logger = logger;
    }

    public override async Task OnConnectedAsync()
    {
        _logger.LogInformation("✓ Client connected: {ConnectionId}", Context.ConnectionId);
        await base.OnConnectedAsync();
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        _logger.LogInformation("✓ Client disconnected: {ConnectionId}", Context.ConnectionId);
        await base.OnDisconnectedAsync(exception);
    }

    // Join user-specific group for targeted notifications
    public async Task JoinUserGroup(int userId)
    {
        await Groups.AddToGroupAsync(Context.ConnectionId, $"user_{userId}");
        _logger.LogInformation("✓ User {UserId} joined notification group", userId);
    }

    // Join team group for team-wide notifications
    public async Task JoinTeamGroup(int teamId)
    {
        await Groups.AddToGroupAsync(Context.ConnectionId, $"team_{teamId}");
        _logger.LogInformation("✓ User joined team {TeamId} notification group", teamId);
    }

    // Leave groups on logout
    public async Task LeaveUserGroup(int userId)
    {
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"user_{userId}");
    }

    public async Task LeaveTeamGroup(int teamId)
    {
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"team_{teamId}");
    }
}

// Service to send notifications from anywhere in the application
public class NotificationService
{
    private readonly IHubContext<NotificationHub> _hubContext;
    private readonly ILogger<NotificationService> _logger;

    public NotificationService(IHubContext<NotificationHub> hubContext, ILogger<NotificationService> logger)
    {
        _hubContext = hubContext;
        _logger = logger;
    }

    // Send notification to a specific user
    public async Task SendToUserAsync(int userId, NotificationMessage notification)
    {
        await _hubContext.Clients.Group($"user_{userId}").SendAsync("ReceiveNotification", notification);
        _logger.LogInformation("✓ Notification sent to user {UserId}: {Type}", userId, notification.Type);
    }

    // Send notification to all users in a team
    public async Task SendToTeamAsync(int teamId, NotificationMessage notification)
    {
        await _hubContext.Clients.Group($"team_{teamId}").SendAsync("ReceiveNotification", notification);
        _logger.LogInformation("✓ Notification sent to team {TeamId}: {Type}", teamId, notification.Type);
    }

    // Send notification to all connected clients
    public async Task SendToAllAsync(NotificationMessage notification)
    {
        await _hubContext.Clients.All.SendAsync("ReceiveNotification", notification);
        _logger.LogInformation("✓ Notification sent to all: {Type}", notification.Type);
    }

    // Notify about new message
    public async Task NotifyNewMessageAsync(int userId, int conversationId, string customerPhone, string customerName, string messagePreview)
    {
        var notification = new NotificationMessage
        {
            Type = "new_message",
            Title = "New Message",
            Message = $"New message from {customerName ?? customerPhone}: {messagePreview}",
            ConversationId = conversationId,
            CustomerPhone = customerPhone,
            CustomerName = customerName
        };
        await SendToUserAsync(userId, notification);
    }

    // Notify about escalation
    public async Task NotifyEscalationAsync(int userId, int escalationId, int conversationId, string customerPhone, string reason, string priority)
    {
        var notification = new NotificationMessage
        {
            Type = "escalation",
            Title = $"{priority} Priority Escalation",
            Message = $"Conversation from {customerPhone} has been escalated: {reason}",
            EscalationId = escalationId,
            ConversationId = conversationId,
            CustomerPhone = customerPhone,
            Priority = priority
        };
        await SendToUserAsync(userId, notification);
    }

    // Notify about conversation assignment
    public async Task NotifyConversationAssignedAsync(int userId, int conversationId, string customerPhone, string customerName)
    {
        var notification = new NotificationMessage
        {
            Type = "conversation_assigned",
            Title = "New Conversation Assigned",
            Message = $"You have been assigned a conversation with {customerName ?? customerPhone}",
            ConversationId = conversationId,
            CustomerPhone = customerPhone,
            CustomerName = customerName
        };
        await SendToUserAsync(userId, notification);
    }

    // Notify about unread count update
    public async Task NotifyUnreadCountAsync(int userId, int unreadCount)
    {
        var notification = new NotificationMessage
        {
            Type = "unread_count",
            Title = "Unread Messages",
            Message = $"You have {unreadCount} unread messages"
        };
        await SendToUserAsync(userId, notification);
    }
}

// Notification message model
public class NotificationMessage
{
    public string Type { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public int? ConversationId { get; set; }
    public int? EscalationId { get; set; }
    public string? CustomerPhone { get; set; }
    public string? CustomerName { get; set; }
    public string Priority { get; set; } = "Normal";
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
}
