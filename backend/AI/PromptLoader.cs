using WhatsAppCRM.Models.Entities;
using WhatsAppCRM.Repositories;

namespace WhatsAppCRM.AI;

public class PromptLoader
{
    private readonly AiPromptRepository _promptRepo;
    private readonly Dictionary<string, AiPrompt> _promptCache = new();
    private DateTime _lastCacheUpdate = DateTime.MinValue;
    private readonly TimeSpan _cacheExpiry = TimeSpan.FromMinutes(10);

    public PromptLoader(AiPromptRepository promptRepo)
    {
        _promptRepo = promptRepo;
    }

    public async Task<AiPrompt?> GetPromptAsync(string promptKey)
    {
        // Refresh cache if expired
        if (DateTime.UtcNow - _lastCacheUpdate > _cacheExpiry)
        {
            await RefreshCacheAsync();
        }

        _promptCache.TryGetValue(promptKey, out var prompt);
        return prompt;
    }

    public async Task<AiPrompt?> GetRouterPromptAsync()
    {
        return await GetPromptAsync("router");
    }

    public async Task<AiPrompt?> GetSpecialistPromptAsync(string intent)
    {
        var promptKey = intent switch
        {
            "general" => "general_query",
            "followup" => "followup_query",
            "order_status" => "order_status",
            "payment_query" => "payment_query",
            "product_inquiry" => "product_inquiry",
            _ => "general_query" // Default fallback
        };

        return await GetPromptAsync(promptKey);
    }

    private async Task RefreshCacheAsync()
    {
        var prompts = await _promptRepo.GetAllActiveAsync();
        _promptCache.Clear();

        foreach (var prompt in prompts)
        {
            _promptCache[prompt.PromptKey] = prompt;
        }

        _lastCacheUpdate = DateTime.UtcNow;
    }
}
