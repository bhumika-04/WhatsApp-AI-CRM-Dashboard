using Microsoft.AspNetCore.Mvc;
using WhatsAppCRM.Services;
using WhatsAppCRM.Models.DTOs;

namespace WhatsAppCRM.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ConversationsController : ControllerBase
{
    private readonly ConversationService _conversationService;
    private readonly WhatsAppOrchestrator _orchestrator;
    private readonly ILogger<ConversationsController> _logger;

    public ConversationsController(ConversationService conversationService, WhatsAppOrchestrator orchestrator, ILogger<ConversationsController> logger)
    {
        _conversationService = conversationService;
        _orchestrator = orchestrator;
        _logger = logger;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] string? status = null, [FromQuery] int? assignedUserId = null)
    {
        var conversations = await _conversationService.GetAllConversationsAsync(status, assignedUserId);
        return Ok(conversations);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(int id)
    {
        var conversation = await _conversationService.GetConversationDetailAsync(id);
        if (conversation == null)
        {
            return NotFound(new { error = "Conversation not found" });
        }
        return Ok(conversation);
    }

    [HttpPut("{id}/status")]
    public async Task<IActionResult> UpdateStatus(int id, [FromBody] UpdateConversationRequest request)
    {
        if (string.IsNullOrEmpty(request.Status))
        {
            return BadRequest(new { error = "Status is required" });
        }

        var result = await _conversationService.UpdateConversationStatusAsync(id, request.Status);
        if (!result)
        {
            return NotFound(new { error = "Conversation not found" });
        }

        _logger.LogInformation("✓ Conversation #{ConversationId} status updated to: {Status}", id, request.Status);

        return Ok(new { success = true });
    }

    [HttpPost("{id}/send-message")]
    public async Task<IActionResult> SendMessage(int id, [FromBody] SendMessageRequest request)
    {
        if (string.IsNullOrEmpty(request.Content))
        {
            return BadRequest(new { error = "Message content is required" });
        }

        var result = await _orchestrator.SendManualMessageAsync(id, request.Content, request.MessageType);
        if (!result)
        {
            return BadRequest(new { error = "Failed to send message" });
        }

        _logger.LogInformation("✓ Message sent: Conversation #{ConversationId}, Type: {MessageType}",
            id, request.MessageType ?? "text");

        return Ok(new { success = true });
    }

    [HttpPost("{id}/close")]
    public async Task<IActionResult> CloseConversation(int id)
    {
        var result = await _conversationService.UpdateConversationStatusAsync(id, "Closed");
        if (!result)
        {
            return NotFound(new { error = "Conversation not found" });
        }

        _logger.LogInformation("✓ Conversation closed: Conversation #{ConversationId}", id);

        return Ok(new { success = true });
    }
}
