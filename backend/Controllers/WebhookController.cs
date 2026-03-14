
using Microsoft.AspNetCore.Mvc;
using WhatsAppCRM.Models.DTOs;
using WhatsAppCRM.Services;
using WhatsAppCRM.Repositories;
using Newtonsoft.Json;

namespace WhatsAppCRM.Controllers;

[ApiController]
[Route("api/[controller]")]
public class WebhookController : ControllerBase
{
    private readonly WhatsAppOrchestrator _orchestrator;
    private readonly WebhookLogRepository _webhookLogRepo;
    private readonly IConfiguration _configuration;
    private readonly ILogger<WebhookController> _logger;

    public WebhookController(
        WhatsAppOrchestrator orchestrator,
        WebhookLogRepository webhookLogRepo,
        IConfiguration configuration,
        ILogger<WebhookController> logger)
    {
        _orchestrator = orchestrator;
        _webhookLogRepo = webhookLogRepo;
        _configuration = configuration;
        _logger = logger;
    }

    [HttpPost("interakt")]
    public async Task<IActionResult> InteraktWebhook([FromBody] object payload, [FromHeader(Name = "X-Webhook-Secret")] string? webhookSecret = null)
    {
        try
        {
            // Validate provider-level webhook secret if configured
            var configuredSecret = _configuration["Webhook:InteraktSecret"];
            if (!string.IsNullOrEmpty(configuredSecret))
            {
                if (string.IsNullOrEmpty(webhookSecret) || webhookSecret != configuredSecret)
                {
                    _logger.LogWarning("Interakt webhook secret validation failed");
                    return Unauthorized(new { error = "Invalid webhook secret" });
                }
                _logger.LogInformation("Interakt webhook secret validated successfully");
            }

            var json = JsonConvert.SerializeObject(payload);
            _logger.LogInformation("Interakt webhook payload: {Payload}", json);

            // Log all headers to find business phone
            _logger.LogInformation("Webhook Headers: {Headers}",
                string.Join(", ", Request.Headers.Select(h => $"{h.Key}={h.Value}")));

            var data = JsonConvert.DeserializeObject<InteraktIncomingMessage>(json);

            if (data == null)
            {
                _logger.LogWarning("Failed to deserialize Interakt webhook payload");
                return BadRequest("Invalid payload - deserialization failed");
            }

            // IMPORTANT: Only process incoming customer messages, ignore outgoing and status updates
            if (data.Type != "message_received")
            {
                _logger.LogInformation("Ignoring non-customer webhook event: {Type}", data.Type);
                return Ok(new { status = "ignored", type = data.Type });
            }

            // Extract data from new Interakt format
            var customerPhone = data.Data?.Customer?.Country_Code + data.Data?.Customer?.Phone_Number;
            var businessPhone = data.Data?.Customer?.Channel_Phone_Number;
            var messageText = data.Data?.Message?.Message ?? "[No text content]";
            var messageType = data.Data?.Message?.Message_Content_Type ?? "text";
            var mediaUrl = data.Data?.Message?.Media_Url;
            var messageId = data.Data?.Message?.Id;

            _logger.LogInformation("Parsed Interakt message - Customer: {Customer}, Business: {Business}, Type: {Type}, Message: {Message}",
                customerPhone, businessPhone, messageType, messageText);

            if (string.IsNullOrEmpty(customerPhone) || string.IsNullOrEmpty(businessPhone))
            {
                _logger.LogWarning("Invalid Interakt webhook payload - missing customer or business phone");
                return BadRequest("Invalid payload - missing required phone fields");
            }

            // Handle message text - might be null for non-text messages
            if (string.IsNullOrEmpty(data.Data?.Message?.Message))
            {
                _logger.LogInformation("Received non-text message or empty text from Interakt");
            }

            // Route to correct number using phone number from payload
            await _orchestrator.ProcessIncomingMessageAsync(
                provider: "Interakt",
                businessPhone: businessPhone,
                customerPhone: customerPhone,
                messageContent: messageText,
                messageType: messageType.ToLower(),
                mediaUrl: mediaUrl,
                providerMessageId: messageId
            );

            return Ok(new { status = "success" });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error processing Interakt webhook");
            await _webhookLogRepo.CreateAsync(new Models.Entities.WebhookLog
            {
                Provider = "Interakt",
                Payload = JsonConvert.SerializeObject(payload),
                ErrorMessage = ex.Message,
                ProcessedSuccessfully = false,
                ReceivedAt = DateTime.UtcNow
            });

            return StatusCode(500, new { error = ex.Message });
        }
    }

    [HttpPost("meta")]
    public async Task<IActionResult> MetaWebhook([FromBody] MetaWebhookPayload payload)
    {
        try
        {
            if (payload?.Entry == null || !payload.Entry.Any())
            {
                return BadRequest("Invalid payload");
            }

            foreach (var entry in payload.Entry)
            {
                if (entry.Changes == null) continue;

                foreach (var change in entry.Changes)
                {
                    if (change.Value?.Messages == null) continue;

                    var businessPhone = change.Value.Metadata?.DisplayPhoneNumber;
                    if (string.IsNullOrEmpty(businessPhone)) continue;

                    foreach (var message in change.Value.Messages)
                    {
                        var customerPhone = message.From;
                        var messageContent = message.Text?.Body;

                        if (string.IsNullOrEmpty(customerPhone) || string.IsNullOrEmpty(messageContent))
                            continue;

                        var customerName = change.Value.Contacts?.FirstOrDefault(c => c.Wa_id == customerPhone)?.Profile?.Name;

                        await _orchestrator.ProcessIncomingMessageAsync(
                            provider: "Meta",
                            businessPhone: businessPhone,
                            customerPhone: customerPhone,
                            messageContent: messageContent,
                            customerName: customerName,
                            messageType: message.Type ?? "text",
                            providerMessageId: message.Id
                        );
                    }
                }
            }

            return Ok(new { status = "success" });
        }
        catch (Exception ex)
        {
            await _webhookLogRepo.CreateAsync(new Models.Entities.WebhookLog
            {
                Provider = "Meta",
                Payload = JsonConvert.SerializeObject(payload),
                ErrorMessage = ex.Message,
                ProcessedSuccessfully = false,
                ReceivedAt = DateTime.UtcNow
            });

            return StatusCode(500, new { error = ex.Message });
        }
    }

    [HttpGet("meta")]
    public IActionResult MetaWebhookVerification([FromQuery(Name = "hub.mode")] string mode,
                                                   [FromQuery(Name = "hub.verify_token")] string verifyToken,
                                                   [FromQuery(Name = "hub.challenge")] string challenge)
    {
        // Meta webhook verification
        const string VERIFY_TOKEN = "your_webhook_verify_token";

        if (mode == "subscribe" && verifyToken == VERIFY_TOKEN)
        {
            return Ok(challenge);
        }

        return Forbid();
    }
}
