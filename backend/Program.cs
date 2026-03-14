using WhatsAppCRM.Utilities;
using WhatsAppCRM.Repositories;
using WhatsAppCRM.Services;
using WhatsAppCRM.AI;

var builder = WebApplication.CreateBuilder(args);

// Configure detailed logging
builder.Logging.ClearProviders();
builder.Logging.AddConsole();
builder.Logging.AddDebug();
builder.Logging.SetMinimumLevel(LogLevel.Information);

// Add services to the container
builder.Services.AddControllers()
    .AddNewtonsoftJson(options =>
    {
        options.SerializerSettings.ReferenceLoopHandling = Newtonsoft.Json.ReferenceLoopHandling.Ignore;
    });

// Add CORS (with credentials for SignalR)
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAll", policy =>
    {
        policy.WithOrigins("http://localhost:3000", "http://127.0.0.1:3000")
              .AllowAnyMethod()
              .AllowAnyHeader()
              .AllowCredentials();
    });
});

// Add SignalR for real-time notifications
builder.Services.AddSignalR();

// Add Swagger
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new Microsoft.OpenApi.Models.OpenApiInfo
    {
        Title = "WhatsApp AI CRM API",
        Version = "v1",
        Description = "API for WhatsApp AI CRM automation platform"
    });
});

// Add HttpClient
builder.Services.AddHttpClient();

// Register Database Helper
builder.Services.AddSingleton<DatabaseHelper>();

// Register Repositories
builder.Services.AddScoped<UserRepository>();
builder.Services.AddScoped<TeamRepository>();
builder.Services.AddScoped<TeamMemberRepository>();
builder.Services.AddScoped<WhatsAppSessionRepository>();
builder.Services.AddScoped<ConversationRepository>();
builder.Services.AddScoped<MessageRepository>();
builder.Services.AddScoped<EscalationRepository>();
builder.Services.AddScoped<EscalationRuleRepository>();
builder.Services.AddScoped<AiPromptRepository>();
builder.Services.AddScoped<WebhookLogRepository>();
builder.Services.AddScoped<ReportRepository>();
builder.Services.AddScoped<NotificationRepository>();
builder.Services.AddScoped<ConversationViewRepository>();

// Register Services
builder.Services.AddScoped<ConversationService>();
builder.Services.AddScoped<MessageService>();
builder.Services.AddScoped<EscalationService>();
builder.Services.AddScoped<EscalationRuleService>();
builder.Services.AddScoped<WhatsAppOrchestrator>();
builder.Services.AddScoped<NotificationService>();

// Register AI Services
builder.Services.AddScoped<OpenAiClient>();
builder.Services.AddScoped<PromptLoader>();
builder.Services.AddScoped<AiRouterService>();

// Register Logger
builder.Services.AddScoped<AppLogger>();

var app = builder.Build();

// Add concise request logging middleware
app.Use(async (context, next) =>
{
    var logger = context.RequestServices.GetRequiredService<ILogger<Program>>();
    var requestPath = context.Request.Path;
    var requestMethod = context.Request.Method;
    var startTime = DateTime.UtcNow;

    // Skip OPTIONS requests from logging
    if (requestMethod == "OPTIONS")
    {
        await next();
        return;
    }

    var originalResponseBody = context.Response.Body;
    using var responseBodyStream = new MemoryStream();
    context.Response.Body = responseBodyStream;

    try
    {
        await next();

        var endTime = DateTime.UtcNow;
        var duration = (endTime - startTime).TotalMilliseconds;

        // Read response body
        responseBodyStream.Seek(0, SeekOrigin.Begin);
        var responseBody = await new StreamReader(responseBodyStream).ReadToEndAsync();
        responseBodyStream.Seek(0, SeekOrigin.Begin);

        // Log based on status
        var statusCode = context.Response.StatusCode;
        var statusIcon = statusCode >= 200 && statusCode < 300 ? "✅" : statusCode >= 400 ? "❌" : "⚠️";

        logger.LogInformation("{Icon} {Method} {Path} → {StatusCode} ({Duration}ms)",
            statusIcon, requestMethod, requestPath, statusCode, duration.ToString("0.0"));

        await responseBodyStream.CopyToAsync(originalResponseBody);
    }
    catch (Exception ex)
    {
        var endTime = DateTime.UtcNow;
        var duration = (endTime - startTime).TotalMilliseconds;

        logger.LogError("❌ {Method} {Path} → ERROR ({Duration}ms): {Message}",
            requestMethod, requestPath, duration.ToString("0.0"), ex.Message);

        if (ex.InnerException != null)
        {
            logger.LogError("   ↳ Inner: {InnerMessage}", ex.InnerException.Message);
        }

        context.Response.Body = originalResponseBody;
        throw;
    }
    finally
    {
        context.Response.Body = originalResponseBody;
    }
});

// Configure the HTTP request pipeline
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(c =>
    {
        c.SwaggerEndpoint("/swagger/v1/swagger.json", "WhatsApp CRM API v1");
        c.RoutePrefix = string.Empty; // Swagger at root
    });
}

app.UseCors("AllowAll");

app.UseAuthorization();

app.MapControllers();

// Map SignalR hub
app.MapHub<NotificationHub>("/hubs/notifications");

// Health check endpoint
app.MapGet("/health", () => new
{
    status = "healthy",
    timestamp = DateTime.UtcNow,
    application = "WhatsApp AI CRM"
});

app.Run();
