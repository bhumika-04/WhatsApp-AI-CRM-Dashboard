using Microsoft.AspNetCore.Mvc;
using WhatsAppCRM.Repositories;

namespace WhatsAppCRM.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ReportsController : ControllerBase
{
    private readonly ReportRepository _reportRepo;

    public ReportsController(ReportRepository reportRepo)
    {
        _reportRepo = reportRepo;
    }

    [HttpGet("dashboard")]
    public async Task<IActionResult> GetDashboardStats()
    {
        var stats = await _reportRepo.GetDashboardStatsAsync();
        return Ok(stats);
    }

    [HttpGet("conversation-trends")]
    public async Task<IActionResult> GetConversationTrends([FromQuery] int days = 7)
    {
        var trends = await _reportRepo.GetConversationTrendsAsync(days);
        return Ok(trends);
    }

    [HttpGet("session-activity")]
    public async Task<IActionResult> GetSessionActivity()
    {
        var activity = await _reportRepo.GetSessionActivityAsync();
        return Ok(activity);
    }
}
