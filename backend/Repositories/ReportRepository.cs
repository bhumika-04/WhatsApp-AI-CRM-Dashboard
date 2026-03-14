using Dapper;
using WhatsAppCRM.Models.DTOs;
using WhatsAppCRM.Utilities;

namespace WhatsAppCRM.Repositories;

public class ReportRepository
{
    private readonly DatabaseHelper _db;

    public ReportRepository(DatabaseHelper db)
    {
        _db = db;
    }

    public async Task<DashboardStatsDTO> GetDashboardStatsAsync()
    {
        using var conn = _db.CreateConnection();

        var stats = new DashboardStatsDTO();

        // Conversation stats
        var convStats = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
            SELECT
                COUNT(*) as TotalConversations,
                SUM(CASE WHEN Status = 'Open' THEN 1 ELSE 0 END) as OpenConversations,
                SUM(CASE WHEN Status = 'Closed' THEN 1 ELSE 0 END) as ClosedConversations,
                SUM(CASE WHEN Status = 'Escalated' THEN 1 ELSE 0 END) as EscalatedConversations
            FROM Conversations");

        stats.TotalConversations = convStats?.TotalConversations ?? 0;
        stats.OpenConversations = convStats?.OpenConversations ?? 0;
        stats.ClosedConversations = convStats?.ClosedConversations ?? 0;
        stats.EscalatedConversations = convStats?.EscalatedConversations ?? 0;

        // Today's message stats
        var msgStats = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
            SELECT
                COUNT(*) as TodayMessages,
                SUM(CASE WHEN Direction = 'inbound' THEN 1 ELSE 0 END) as TodayInbound,
                SUM(CASE WHEN Direction = 'outbound' THEN 1 ELSE 0 END) as TodayOutbound,
                SUM(CASE WHEN IsAiGenerated = 1 THEN 1 ELSE 0 END) as TodayAiReplies
            FROM Messages
            WHERE CAST(CreatedAt AS DATE) = CAST(GETUTCDATE() AS DATE)");

        stats.TodayMessages = msgStats?.TodayMessages ?? 0;
        stats.TodayInbound = msgStats?.TodayInbound ?? 0;
        stats.TodayOutbound = msgStats?.TodayOutbound ?? 0;
        stats.TodayAiReplies = msgStats?.TodayAiReplies ?? 0;

        // Session stats
        var sessionStats = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
            SELECT
                COUNT(*) as TotalSessions,
                SUM(CASE WHEN IsActive = 1 AND IsConnected = 1 THEN 1 ELSE 0 END) as ActiveSessions
            FROM WhatsAppSessions");

        stats.TotalSessions = sessionStats?.TotalSessions ?? 0;
        stats.ActiveSessions = sessionStats?.ActiveSessions ?? 0;

        // Escalation stats
        var escalStats = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
            SELECT
                SUM(CASE WHEN Status = 'Pending' THEN 1 ELSE 0 END) as PendingEscalations,
                SUM(CASE WHEN Status = 'Resolved' THEN 1 ELSE 0 END) as ResolvedEscalations
            FROM Escalations");

        stats.PendingEscalations = escalStats?.PendingEscalations ?? 0;
        stats.ResolvedEscalations = escalStats?.ResolvedEscalations ?? 0;

        // AI Handling Rate
        if (stats.TodayOutbound > 0)
        {
            stats.AiHandlingRate = ((decimal)stats.TodayAiReplies / stats.TodayOutbound) * 100;
        }

        return stats;
    }

    public async Task<List<ConversationTrendDTO>> GetConversationTrendsAsync(int days = 7)
    {
        using var conn = _db.CreateConnection();
        var sql = @"
            SELECT
                CAST(c.CreatedAt AS DATE) as Date,
                COUNT(*) as Total,
                COUNT(DISTINCT CASE WHEN m.IsAiGenerated = 1 THEN c.Id END) as AiHandled,
                COUNT(DISTINCT CASE WHEN m.IsAiGenerated = 0 AND m.Direction = 'outbound' THEN c.Id END) as HumanHandled
            FROM Conversations c
            LEFT JOIN Messages m ON c.Id = m.ConversationId
            WHERE c.CreatedAt >= DATEADD(day, -@Days, GETUTCDATE())
            GROUP BY CAST(c.CreatedAt AS DATE)
            ORDER BY Date DESC";

        var result = await conn.QueryAsync<ConversationTrendDTO>(sql, new { Days = days });
        return result.ToList();
    }

    public async Task<List<SessionActivityDTO>> GetSessionActivityAsync()
    {
        using var conn = _db.CreateConnection();
        var sql = @"
            SELECT
                ws.PhoneNumber,
                ws.DisplayName,
                ws.MessagesToday as MessageCount,
                COUNT(DISTINCT c.Id) as ConversationCount,
                ws.LastActiveAt as LastActive
            FROM WhatsAppSessions ws
            LEFT JOIN Conversations c ON ws.Id = c.SessionId
            WHERE ws.IsActive = 1
            GROUP BY ws.Id, ws.PhoneNumber, ws.DisplayName, ws.MessagesToday, ws.LastActiveAt
            ORDER BY ws.LastActiveAt DESC";

        var result = await conn.QueryAsync<SessionActivityDTO>(sql);
        return result.ToList();
    }
}
