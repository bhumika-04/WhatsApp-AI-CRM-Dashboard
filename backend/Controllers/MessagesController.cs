using Microsoft.AspNetCore.Mvc;
using WhatsAppCRM.Services;

namespace WhatsAppCRM.Controllers;

[ApiController]
[Route("api/[controller]")]
public class MessagesController : ControllerBase
{
    private readonly MessageService _messageService;

    public MessagesController(MessageService messageService)
    {
        _messageService = messageService;
    }

    [HttpGet("conversation/{conversationId}")]
    public async Task<IActionResult> GetByConversation(int conversationId, [FromQuery] int limit = 50)
    {
        var messages = await _messageService.GetConversationMessagesAsync(conversationId, limit);
        return Ok(messages);
    }
}
