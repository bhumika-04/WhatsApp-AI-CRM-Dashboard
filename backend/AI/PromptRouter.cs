using WhatsAppCRM.Models.Entities;

namespace WhatsAppCRM.AI;

public class AiRouterService
{
    private readonly OpenAiClient _openAiClient;
    private readonly PromptLoader _promptLoader;

    public AiRouterService(OpenAiClient openAiClient, PromptLoader promptLoader)
    {
        _openAiClient = openAiClient;
        _promptLoader = promptLoader;
    }

    public async Task<AiProcessingResult> ProcessMessageAsync(string userMessage, List<Message> conversationHistory)
    {
        try
        {
            // Step 1: Use router prompt to determine intent
            var routerPrompt = await _promptLoader.GetRouterPromptAsync();
            if (routerPrompt == null)
            {
                return new AiProcessingResult
                {
                    Success = false,
                    ShouldEscalate = true,
                    ErrorMessage = "Router prompt not configured"
                };
            }

            // Build context from conversation history
            var contextMessages = conversationHistory
                .TakeLast(10)
                .Select(m => new ChatMessage
                {
                    Role = m.Direction == "inbound" ? "user" : "assistant",
                    Content = m.Content ?? ""
                })
                .ToList();

            // Get intent from router
            var intent = await _openAiClient.GetChatCompletionAsync(
                routerPrompt.SystemPrompt,
                userMessage,
                contextMessages);

            if (string.IsNullOrEmpty(intent))
            {
                return new AiProcessingResult
                {
                    Success = false,
                    ShouldEscalate = true,
                    ErrorMessage = "Failed to determine intent"
                };
            }

            intent = intent.Trim().ToLower();

            // Step 2: Get specialist prompt based on intent
            var specialistPrompt = await _promptLoader.GetSpecialistPromptAsync(intent);
            if (specialistPrompt == null)
            {
                return new AiProcessingResult
                {
                    Success = false,
                    ShouldEscalate = true,
                    ErrorMessage = $"Specialist prompt not found for intent: {intent}"
                };
            }

            // Step 3: Generate response using specialist prompt
            var response = await _openAiClient.GetChatCompletionAsync(
                specialistPrompt.SystemPrompt,
                userMessage,
                contextMessages);

            if (string.IsNullOrEmpty(response))
            {
                return new AiProcessingResult
                {
                    Success = false,
                    ShouldEscalate = true,
                    ErrorMessage = "Failed to generate AI response"
                };
            }

            // Step 4: Check if response indicates escalation
            var shouldEscalate = CheckIfEscalationNeeded(response);

            return new AiProcessingResult
            {
                Success = true,
                Intent = intent,
                ResponseText = response,
                Confidence = CalculateConfidence(intent, response),
                ShouldEscalate = shouldEscalate
            };
        }
        catch (Exception ex)
        {
            return new AiProcessingResult
            {
                Success = false,
                ShouldEscalate = true,
                ErrorMessage = $"AI processing error: {ex.Message}"
            };
        }
    }

    private bool CheckIfEscalationNeeded(string response)
    {
        // Check for escalation keywords in AI response
        var escalationKeywords = new[]
        {
            "connect you with",
            "transfer to",
            "speak with a team member",
            "contact our team",
            "human assistance"
        };

        return escalationKeywords.Any(keyword =>
            response.Contains(keyword, StringComparison.OrdinalIgnoreCase));
    }

    private decimal CalculateConfidence(string intent, string response)
    {
        // Simple confidence calculation
        // In production, this would be more sophisticated
        decimal confidence = 0.8m;

        // Lower confidence for general queries
        if (intent == "general")
        {
            confidence = 0.7m;
        }

        // Higher confidence for specific intents
        if (intent is "order_status" or "payment_query")
        {
            confidence = 0.9m;
        }

        // Check response quality indicators
        if (response.Length < 50)
        {
            confidence -= 0.2m;
        }

        if (response.Contains("I'm not sure", StringComparison.OrdinalIgnoreCase) ||
            response.Contains("I don't know", StringComparison.OrdinalIgnoreCase))
        {
            confidence -= 0.3m;
        }

        return Math.Max(0.1m, Math.Min(1.0m, confidence));
    }
}

public class AiProcessingResult
{
    public bool Success { get; set; }
    public string? Intent { get; set; }
    public string? ResponseText { get; set; }
    public decimal? Confidence { get; set; }
    public bool ShouldEscalate { get; set; }
    public string? ErrorMessage { get; set; }
}
