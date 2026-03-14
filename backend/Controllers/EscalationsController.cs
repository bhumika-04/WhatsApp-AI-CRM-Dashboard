using Microsoft.AspNetCore.Mvc;
using WhatsAppCRM.Services;
using WhatsAppCRM.Models.DTOs;

namespace WhatsAppCRM.Controllers;

[ApiController]
[Route("api/[controller]")]
public class EscalationsController : ControllerBase
{
    private readonly EscalationService _escalationService;

    public EscalationsController(EscalationService escalationService)
    {
        _escalationService = escalationService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] string? status = null, [FromQuery] int? escalatedToUserId = null)
    {
        var escalations = await _escalationService.GetAllEscalationsAsync(status, escalatedToUserId);
        return Ok(escalations);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateEscalationRequest request)
    {
        if (request.ConversationId <= 0 || request.EscalatedToUserId <= 0)
        {
            return BadRequest(new { error = "Invalid request" });
        }

        var escalation = await _escalationService.CreateEscalationAsync(
            request.ConversationId,
            request.EscalatedToUserId,
            request.EscalatedFromUserId,
            request.Reason,
            request.Priority
        );

        return Ok(new { success = true, escalationId = escalation.Id });
    }

    [HttpPost("{id}/resolve")]
    public async Task<IActionResult> Resolve(int id, [FromBody] UpdateEscalationRequest request)
    {
        var result = await _escalationService.ResolveEscalationAsync(id, request.ResolutionNotes);
        if (!result)
        {
            return NotFound(new { error = "Escalation not found" });
        }

        return Ok(new { success = true });
    }
}
