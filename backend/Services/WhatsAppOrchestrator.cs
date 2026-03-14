using WhatsAppCRM.Models.Entities;
using WhatsAppCRM.Repositories;
using WhatsAppCRM.AI;
using Newtonsoft.Json;
using System.Net.Http;
using System.Text;

namespace WhatsAppCRM.Services;

public class WhatsAppOrchestrator
{
    private readonly WhatsAppSessionRepository _sessionRepo;
    private readonly ConversationService _conversationService;
    private readonly MessageService _messageService;
    private readonly EscalationService _escalationService;
    private readonly AiRouterService _aiRouter;
    private readonly WebhookLogRepository _webhookLogRepo;
    private readonly HttpClient _httpClient;

    public WhatsAppOrchestrator(
        WhatsAppSessionRepository sessionRepo,
        ConversationService conversationService,
        MessageService messageService,
        EscalationService escalationService,
        AiRouterService aiRouter,
        WebhookLogRepository webhookLogRepo,
        IHttpClientFactory httpClientFactory)
    {
        _sessionRepo = sessionRepo;
        _conversationService = conversationService;
        _messageService = messageService;
        _escalationService = escalationService;
        _aiRouter = aiRouter;
        _webhookLogRepo = webhookLogRepo;
        _httpClient = httpClientFactory.CreateClient();
    }

    public async Task<bool> ProcessIncomingMessageAsync(
        string provider,
        string businessPhone,
        string customerPhone,
        string messageContent,
        string? customerName = null,
        string messageType = "text",
        string? mediaUrl = null,
        string? providerMessageId = null)
    {
        try
        {
            Console.WriteLine($"[DEBUG] ProcessIncomingMessage - Provider: {provider}, BusinessPhone: {businessPhone}, CustomerPhone: {customerPhone}");

            // 1. Resolve session by business phone number (or get first active session for this provider)
            WhatsAppSession? session = null;

            if (!string.IsNullOrEmpty(businessPhone))
            {
                session = await _sessionRepo.GetByPhoneNumberAsync(businessPhone);
                Console.WriteLine($"[DEBUG] Session lookup by phone {businessPhone}: {(session == null ? "NULL" : $"Found ID={session.Id}")}");
            }

            // Fallback: For Interakt with single number, get the first active session
            if (session == null && provider.Equals("Interakt", StringComparison.OrdinalIgnoreCase))
            {
                session = await _sessionRepo.GetFirstActiveByProviderAsync("Interakt");
                Console.WriteLine($"[DEBUG] Fallback to first active Interakt session: {(session == null ? "NULL" : $"Found ID={session.Id}, Phone={session.PhoneNumber}")}");
            }

            if (session == null || !session.IsActive)
            {
                await LogWebhookAsync(provider, $"Session not found or inactive for provider {provider}", false);
                return false;
            }

            // 2. Get or create conversation
            var conversation = await _conversationService.GetOrCreateConversationAsync(
                session.Id, customerPhone, customerName);

            if (conversation == null)
            {
                await LogWebhookAsync(provider, "Failed to create conversation", false);
                return false;
            }

            // 3. Save incoming message
            await _messageService.SaveInboundMessageAsync(
                conversation.Id,
                messageContent,
                messageType,
                mediaUrl,
                providerMessageId);

            // 4. Check if AI auto-reply is enabled
            if (!session.AutoReplyEnabled)
            {
                // No AI reply, just notify assigned user
                await LogWebhookAsync(provider, "Message saved. Auto-reply disabled.", true);
                return true;
            }

            // 5. Get conversation context (recent messages)
            var recentMessages = await _messageService.GetRecentMessagesForContextAsync(conversation.Id, 10);

            // 6. Process through AI router
            var aiResponse = await _aiRouter.ProcessMessageAsync(messageContent, recentMessages);

            // 7. Check if escalation is needed
            if (aiResponse.ShouldEscalate || (aiResponse.Confidence.HasValue && aiResponse.Confidence < 0.5m))
            {
                // Escalate to CRR
                var nextUser = await _escalationService.GetNextEscalationUserAsync(conversation.AssignedUserId);
                if (nextUser != null)
                {
                    await _escalationService.CreateEscalationAsync(
                        conversation.Id,
                        nextUser.Id,
                        null,
                        aiResponse.Intent ?? "Low confidence or escalation requested",
                        "Normal");
                }
                return true;
            }

            // 8. Send AI response
            if (!string.IsNullOrEmpty(aiResponse.ResponseText))
            {
                // Save outbound AI message
                var outboundMessage = await _messageService.SaveOutboundMessageAsync(
                    conversation.Id,
                    aiResponse.ResponseText,
                    isAiGenerated: true,
                    intent: aiResponse.Intent,
                    confidence: aiResponse.Confidence);

                // Send via provider API
                await SendWhatsAppMessageAsync(session, customerPhone, aiResponse.ResponseText, provider);

                // Update message as delivered
                outboundMessage.DeliveredAt = DateTime.UtcNow;
                outboundMessage.ProviderMessageId = Guid.NewGuid().ToString(); // Will be updated by webhook
            }

            await LogWebhookAsync(provider, "Message processed successfully", true);
            return true;
        }
        catch (Exception ex)
        {
            await LogWebhookAsync(provider, $"Error: {ex.Message}", false);
            return false;
        }
    }

    public async Task<bool> SendManualMessageAsync(int conversationId, string content, string messageType = "text")
    {
        try
        {
            var conversation = await _conversationService.GetConversationDetailAsync(conversationId);
            if (conversation == null) return false;

            var session = await _sessionRepo.GetByIdAsync(conversation.SessionId);
            if (session == null) return false;

            // Save outbound message
            var message = await _messageService.SaveOutboundMessageAsync(
                conversationId,
                content,
                isAiGenerated: false,
                messageType: messageType);

            // Send via provider API
            await SendWhatsAppMessageAsync(session, conversation.CustomerPhone, content, session.Provider);

            message.DeliveredAt = DateTime.UtcNow;

            return true;
        }
        catch
        {
            return false;
        }
    }

    private async Task SendWhatsAppMessageAsync(WhatsAppSession session, string to, string message, string provider)
    {
        if (provider.Equals("Interakt", StringComparison.OrdinalIgnoreCase))
        {
            await SendViaInteraktAsync(session, to, message);
        }
        else if (provider.Equals("Meta", StringComparison.OrdinalIgnoreCase))
        {
            await SendViaMetaAsync(session, to, message);
        }
    }

    private async Task SendViaInteraktAsync(WhatsAppSession session, string to, string message)
    {
        var url = "https://api.interakt.ai/v1/public/message/";
        var payload = new
        {
            countryCode = "+91",
            phoneNumber = to.TrimStart('+').Substring(2), // Remove country code
            type = "Text",
            data = new
            {
                message = message
            }
        };

        var request = new HttpRequestMessage(HttpMethod.Post, url);
        request.Headers.Add("Authorization", $"Basic {session.InteraktApiKey}");
        request.Content = new StringContent(JsonConvert.SerializeObject(payload), Encoding.UTF8, "application/json");

        await _httpClient.SendAsync(request);
    }

    private async Task SendViaMetaAsync(WhatsAppSession session, string to, string message)
    {
        var url = $"https://graph.facebook.com/v21.0/{session.MetaPhoneNumberId}/messages";
        var payload = new
        {
            messaging_product = "whatsapp",
            to = to,
            type = "text",
            text = new
            {
                body = message
            }
        };

        var request = new HttpRequestMessage(HttpMethod.Post, url);
        request.Headers.Add("Authorization", $"Bearer {session.MetaAccessToken}");
        request.Content = new StringContent(JsonConvert.SerializeObject(payload), Encoding.UTF8, "application/json");

        await _httpClient.SendAsync(request);
    }

    private async Task LogWebhookAsync(string provider, string message, bool success)
    {
        await _webhookLogRepo.CreateAsync(new WebhookLog
        {
            Provider = provider,
            Payload = message,
            ProcessedSuccessfully = success,
            ReceivedAt = DateTime.UtcNow
        });
    }
}
