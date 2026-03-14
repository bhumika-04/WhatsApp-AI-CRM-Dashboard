namespace WhatsAppCRM.Models.Entities;

public class ApiConfiguration
{
    public int Id { get; set; }
    public string Provider { get; set; } = string.Empty; // OpenAI | Meta | Interakt
    public string ConfigKey { get; set; } = string.Empty;
    public string ConfigValue { get; set; } = string.Empty;
    public bool IsEncrypted { get; set; } = false;
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
