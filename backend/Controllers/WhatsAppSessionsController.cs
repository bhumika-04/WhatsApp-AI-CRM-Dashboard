using Microsoft.AspNetCore.Mvc;
using WhatsAppCRM.Repositories;
using WhatsAppCRM.Models.DTOs;
using WhatsAppCRM.Models.Entities;

namespace WhatsAppCRM.Controllers;

[ApiController]
[Route("api/[controller]")]
public class WhatsAppSessionsController : ControllerBase
{
    private readonly WhatsAppSessionRepository _sessionRepo;
    private readonly UserRepository _userRepo;
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly ILogger<WhatsAppSessionsController> _logger;

    public WhatsAppSessionsController(
        WhatsAppSessionRepository sessionRepo,
        UserRepository userRepo,
        IHttpClientFactory httpClientFactory,
        ILogger<WhatsAppSessionsController> logger)
    {
        _sessionRepo = sessionRepo;
        _userRepo = userRepo;
        _httpClientFactory = httpClientFactory;
        _logger = logger;
    }

    [HttpPost("test-connection")]
    public async Task<IActionResult> TestConnection([FromBody] TestConnectionRequest request)
    {
        _logger.LogInformation("Testing WhatsApp connection - Provider: {Provider}", request.Provider);

        try
        {
            var httpClient = _httpClientFactory.CreateClient();
            httpClient.Timeout = TimeSpan.FromSeconds(10);

            if (request.Provider == "Interakt")
            {
                // Validate Interakt: API Key only
                if (string.IsNullOrEmpty(request.ApiKey))
                {
                    _logger.LogWarning("Interakt test failed: API Key is missing");
                    return Ok(new { success = false, message = "API Key is required for Interakt provider" });
                }

                _logger.LogInformation("Testing Interakt API connection with API Key");
                httpClient.DefaultRequestHeaders.Add("Authorization", $"Basic {request.ApiKey}");

                // Test connection by sending a minimal track event (POST endpoint)
                var testPayload = new
                {
                    userId = "test_connection_check",
                    @event = "connection_test",
                    traits = new { test = true }
                };

                var jsonContent = new StringContent(
                    System.Text.Json.JsonSerializer.Serialize(testPayload),
                    System.Text.Encoding.UTF8,
                    "application/json"
                );

                var response = await httpClient.PostAsync("https://api.interakt.ai/v1/public/track/events/", jsonContent);

                _logger.LogInformation("Interakt API response status: {StatusCode}", response.StatusCode);

                // Accept both 200 (success) and 400 (bad request but auth worked) as valid auth
                if (response.IsSuccessStatusCode || response.StatusCode == System.Net.HttpStatusCode.BadRequest)
                {
                    _logger.LogInformation("Interakt connection successful - API key is valid");
                    return Ok(new { success = true, message = "Connection successful! Interakt API credentials are valid." });
                }
                else if (response.StatusCode == System.Net.HttpStatusCode.Unauthorized || response.StatusCode == System.Net.HttpStatusCode.Forbidden)
                {
                    var responseBody = await response.Content.ReadAsStringAsync();
                    _logger.LogWarning("Interakt connection failed - Invalid API key - Status: {StatusCode}, Response: {Response}",
                        response.StatusCode, responseBody);
                    return Ok(new { success = false, message = "Connection failed: Invalid API key or unauthorized access." });
                }
                else
                {
                    var responseBody = await response.Content.ReadAsStringAsync();
                    _logger.LogWarning("Interakt connection test returned unexpected status - Status: {StatusCode}, Response: {Response}",
                        response.StatusCode, responseBody);
                    return Ok(new { success = false, message = $"Connection test failed with status: {response.StatusCode}" });
                }
            }
            else if (request.Provider == "Meta")
            {
                // Validate Meta: Phone Number ID, Business Account ID, Access Token
                if (string.IsNullOrEmpty(request.MetaPhoneNumberId))
                {
                    _logger.LogWarning("Meta test failed: Phone Number ID is missing");
                    return Ok(new { success = false, message = "Phone Number ID is required for Meta provider" });
                }
                if (string.IsNullOrEmpty(request.MetaBusinessAccountId))
                {
                    _logger.LogWarning("Meta test failed: Business Account ID is missing");
                    return Ok(new { success = false, message = "Business Account ID is required for Meta provider" });
                }
                if (string.IsNullOrEmpty(request.MetaAccessToken))
                {
                    _logger.LogWarning("Meta test failed: Access Token is missing");
                    return Ok(new { success = false, message = "Access Token is required for Meta provider" });
                }

                _logger.LogInformation("Testing Meta WhatsApp API connection - Phone Number ID: {PhoneNumberId}, Business Account ID: {BusinessAccountId}",
                    request.MetaPhoneNumberId, request.MetaBusinessAccountId);

                // Test Meta API by verifying the phone number ID
                var testUrl = $"https://graph.facebook.com/v18.0/{request.MetaPhoneNumberId}";
                httpClient.DefaultRequestHeaders.Add("Authorization", $"Bearer {request.MetaAccessToken}");
                var response = await httpClient.GetAsync(testUrl);

                _logger.LogInformation("Meta API response status: {StatusCode}", response.StatusCode);

                if (response.IsSuccessStatusCode)
                {
                    var responseBody = await response.Content.ReadAsStringAsync();
                    _logger.LogInformation("Meta connection successful - Response: {Response}", responseBody);
                    return Ok(new { success = true, message = "Connection successful! Meta WhatsApp API credentials are valid." });
                }
                else
                {
                    var responseBody = await response.Content.ReadAsStringAsync();
                    _logger.LogWarning("Meta connection failed - Status: {StatusCode}, Response: {Response}",
                        response.StatusCode, responseBody);
                    return Ok(new { success = false, message = $"Connection failed: Invalid credentials or Phone Number ID. Status: {response.StatusCode}" });
                }
            }
            else
            {
                _logger.LogWarning("Invalid provider specified: {Provider}", request.Provider);
                return BadRequest(new { success = false, message = "Invalid provider. Supported providers: Interakt, Meta" });
            }
        }
        catch (HttpRequestException ex)
        {
            _logger.LogError(ex, "HTTP request exception during connection test");
            return Ok(new { success = false, message = $"Connection error: {ex.Message}" });
        }
        catch (TaskCanceledException)
        {
            _logger.LogError("Connection test timeout");
            return Ok(new { success = false, message = "Connection timeout: Unable to reach the API server" });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unexpected error during connection test");
            return Ok(new { success = false, message = $"Error testing connection: {ex.Message}" });
        }
    }

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] bool? isActive = null)
    {
        var sessions = await _sessionRepo.GetAllAsync(isActive);
        var dtos = new List<WhatsAppSessionDTO>();

        foreach (var session in sessions)
        {
            var user = await _userRepo.GetByIdAsync(session.AssignedUserId);
            dtos.Add(new WhatsAppSessionDTO
            {
                Id = session.Id,
                Provider = session.Provider,
                PhoneNumber = session.PhoneNumber,
                DisplayName = session.DisplayName,
                AssignedUserName = user?.FullName ?? "",
                IsConnected = session.IsConnected,
                IsActive = session.IsActive,
                AutoReplyEnabled = session.AutoReplyEnabled,
                MessagesToday = session.MessagesToday,
                LastActiveAt = session.LastActiveAt,
                CreatedAt = session.CreatedAt
            });
        }

        return Ok(dtos);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(int id)
    {
        var session = await _sessionRepo.GetByIdAsync(id);
        if (session == null)
        {
            return NotFound(new { error = "Session not found" });
        }

        var user = await _userRepo.GetByIdAsync(session.AssignedUserId);

        return Ok(new WhatsAppSessionDTO
        {
            Id = session.Id,
            Provider = session.Provider,
            PhoneNumber = session.PhoneNumber,
            DisplayName = session.DisplayName,
            AssignedUserName = user?.FullName ?? "",
            IsConnected = session.IsConnected,
            IsActive = session.IsActive,
            AutoReplyEnabled = session.AutoReplyEnabled,
            MessagesToday = session.MessagesToday,
            LastActiveAt = session.LastActiveAt,
            CreatedAt = session.CreatedAt
        });
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateSessionRequest request)
    {
        if (string.IsNullOrEmpty(request.PhoneNumber) || request.AssignedUserId <= 0)
        {
            return BadRequest(new { error = "Phone number and assigned user are required" });
        }

        var session = new WhatsAppSession
        {
            Provider = request.Provider,
            PhoneNumber = request.PhoneNumber,
            AssignedUserId = request.AssignedUserId,
            InteraktApiKey = request.InteraktApiKey,
            MetaPhoneNumberId = request.MetaPhoneNumberId,
            MetaAccessToken = request.MetaAccessToken,
            IsConnected = false,
            IsActive = true,
            AutoReplyEnabled = true,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        try
        {
            session.Id = await _sessionRepo.CreateAsync(session);

            // Auto-test connection and update status
            var testRequest = new TestConnectionRequest
            {
                Provider = request.Provider,
                ApiKey = request.InteraktApiKey,
                MetaPhoneNumberId = request.MetaPhoneNumberId,
                MetaBusinessAccountId = "", // Not captured during session creation
                MetaAccessToken = request.MetaAccessToken
            };

            var testResult = await TestConnection(testRequest);
            var testData = (testResult as OkObjectResult)?.Value as dynamic;

            if (testData?.success == true)
            {
                session.IsConnected = true;
                session.LastConnectedAt = DateTime.UtcNow;
                await _sessionRepo.UpdateAsync(session);
                _logger.LogInformation("✓ WhatsApp session created and connected: {PhoneNumber} ({Provider})",
                    session.PhoneNumber, session.Provider);
            }
            else
            {
                _logger.LogInformation("✓ WhatsApp session created but not connected: {PhoneNumber} ({Provider})",
                    session.PhoneNumber, session.Provider);
            }

            return Ok(new { success = true, sessionId = session.Id });
        }
        catch (Microsoft.Data.SqlClient.SqlException ex) when (ex.Number == 2627)
        {
            // Unique constraint violation - duplicate phone number or API key
            _logger.LogWarning("Failed to create session: Duplicate entry - {Message}", ex.Message);

            if (ex.Message.Contains("PhoneNumber") || ex.Message.Contains(request.PhoneNumber))
            {
                return BadRequest(new { error = $"Phone number {request.PhoneNumber} already exists. Please use a different number or edit the existing session." });
            }
            else if (ex.Message.Contains("InteraktApiKey") || ex.Message.Contains("MetaPhoneNumberId"))
            {
                return BadRequest(new { error = "This API key is already in use. Please use a different API key or edit the existing session." });
            }
            else
            {
                return BadRequest(new { error = "This session already exists. Please check your phone number and API key." });
            }
        }
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateSessionRequest request)
    {
        var session = await _sessionRepo.GetByIdAsync(id);
        if (session == null)
        {
            return NotFound(new { error = "Session not found" });
        }

        if (request.AssignedUserId.HasValue) session.AssignedUserId = request.AssignedUserId.Value;
        if (request.IsActive.HasValue) session.IsActive = request.IsActive.Value;
        if (request.AutoReplyEnabled.HasValue) session.AutoReplyEnabled = request.AutoReplyEnabled.Value;
        if (request.InteraktApiKey != null) session.InteraktApiKey = request.InteraktApiKey;
        if (request.MetaPhoneNumberId != null) session.MetaPhoneNumberId = request.MetaPhoneNumberId;
        if (request.MetaAccessToken != null) session.MetaAccessToken = request.MetaAccessToken;

        session.UpdatedAt = DateTime.UtcNow;

        var result = await _sessionRepo.UpdateAsync(session);
        if (!result)
        {
            return BadRequest(new { error = "Failed to update session" });
        }

        _logger.LogInformation("✓ WhatsApp session updated: {PhoneNumber}", session.PhoneNumber);

        return Ok(new { success = true });
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var session = await _sessionRepo.GetByIdAsync(id);
        var result = await _sessionRepo.DeleteAsync(id);
        if (!result)
        {
            return NotFound(new { error = "Session not found" });
        }

        _logger.LogInformation("✓ WhatsApp session deleted: {PhoneNumber}",
            session?.PhoneNumber ?? "Unknown");

        return Ok(new { success = true });
    }
}
