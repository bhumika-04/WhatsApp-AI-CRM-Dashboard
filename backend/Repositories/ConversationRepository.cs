using Dapper;
using WhatsAppCRM.Models.Entities;
using WhatsAppCRM.Utilities;

namespace WhatsAppCRM.Repositories;

public class ConversationRepository
{
    private readonly DatabaseHelper _db;

    public ConversationRepository(DatabaseHelper db)
    {
        _db = db;
    }

    public async Task<Conversation?> GetByIdAsync(int id)
    {
        using var conn = _db.CreateConnection();
        var sql = @"
            SELECT * FROM Conversations WHERE Id = @Id";
        return await conn.QueryFirstOrDefaultAsync<Conversation>(sql, new { Id = id });
    }

    public async Task<Conversation?> GetBySessionAndCustomerAsync(int sessionId, string customerPhone)
    {
        using var conn = _db.CreateConnection();
        var sql = @"
            SELECT * FROM Conversations
            WHERE SessionId = @SessionId AND CustomerPhone = @CustomerPhone
            ORDER BY CreatedAt DESC";
        return await conn.QueryFirstOrDefaultAsync<Conversation>(sql, new { SessionId = sessionId, CustomerPhone = customerPhone });
    }

    public async Task<List<Conversation>> GetAllAsync(string? status = null, int? assignedUserId = null)
    {
        using var conn = _db.CreateConnection();
        var sql = "SELECT * FROM Conversations WHERE 1=1";

        if (!string.IsNullOrEmpty(status))
            sql += " AND Status = @Status";

        if (assignedUserId.HasValue)
            sql += " AND AssignedUserId = @AssignedUserId";

        sql += " ORDER BY CASE WHEN LastMessageAt IS NULL THEN 1 ELSE 0 END, LastMessageAt DESC, CreatedAt DESC";

        var result = await conn.QueryAsync<Conversation>(sql, new { Status = status, AssignedUserId = assignedUserId });
        return result.ToList();
    }

    public async Task<int> CreateAsync(Conversation conversation)
    {
        using var conn = _db.CreateConnection();
        var sql = @"
            INSERT INTO Conversations
            (SessionId, AssignedUserId, CustomerPhone, CustomerName, BusinessPhone, Status, Priority, LastMessageAt, CreatedAt)
            VALUES
            (@SessionId, @AssignedUserId, @CustomerPhone, @CustomerName, @BusinessPhone, @Status, @Priority, @LastMessageAt, @CreatedAt);
            SELECT CAST(SCOPE_IDENTITY() as int);";

        return await conn.QuerySingleAsync<int>(sql, conversation);
    }

    public async Task<bool> UpdateAsync(Conversation conversation)
    {
        using var conn = _db.CreateConnection();
        var sql = @"
            UPDATE Conversations
            SET SessionId = @SessionId,
                AssignedUserId = @AssignedUserId,
                CustomerPhone = @CustomerPhone,
                CustomerName = @CustomerName,
                BusinessPhone = @BusinessPhone,
                Status = @Status,
                Priority = @Priority,
                LastMessageAt = @LastMessageAt,
                ClosedAt = @ClosedAt
            WHERE Id = @Id";

        var rows = await conn.ExecuteAsync(sql, conversation);
        return rows > 0;
    }

    public async Task<bool> UpdateStatusAsync(int id, string status)
    {
        using var conn = _db.CreateConnection();
        var sql = @"
            UPDATE Conversations
            SET Status = @Status,
                ClosedAt = CASE WHEN @Status = 'Closed' THEN GETUTCDATE() ELSE NULL END
            WHERE Id = @Id";

        var rows = await conn.ExecuteAsync(sql, new { Id = id, Status = status });
        return rows > 0;
    }

    public async Task<bool> DeleteAsync(int id)
    {
        using var conn = _db.CreateConnection();
        var sql = "DELETE FROM Conversations WHERE Id = @Id";
        var rows = await conn.ExecuteAsync(sql, new { Id = id });
        return rows > 0;
    }
}
