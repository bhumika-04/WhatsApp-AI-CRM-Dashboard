namespace WhatsAppCRM.Models.DTOs;

public class DashboardStatsDTO
{
    public int TotalConversations { get; set; }
    public int OpenConversations { get; set; }
    public int ClosedConversations { get; set; }
    public int EscalatedConversations { get; set; }

    public int TodayMessages { get; set; }
    public int TodayInbound { get; set; }
    public int TodayOutbound { get; set; }
    public int TodayAiReplies { get; set; }

    public int ActiveSessions { get; set; }
    public int TotalSessions { get; set; }

    public int PendingEscalations { get; set; }
    public int ResolvedEscalations { get; set; }

    public decimal AverageResponseTime { get; set; } // in minutes
    public decimal AiHandlingRate { get; set; } // percentage

    public List<ConversationTrendDTO> ConversationTrends { get; set; } = new();
    public List<SessionActivityDTO> SessionActivity { get; set; } = new();
}

public class ConversationTrendDTO
{
    public DateTime Date { get; set; }
    public int Total { get; set; }
    public int AiHandled { get; set; }
    public int HumanHandled { get; set; }
}

public class SessionActivityDTO
{
    public string PhoneNumber { get; set; } = string.Empty;
    public string? DisplayName { get; set; }
    public int MessageCount { get; set; }
    public int ConversationCount { get; set; }
    public DateTime? LastActive { get; set; }
}
