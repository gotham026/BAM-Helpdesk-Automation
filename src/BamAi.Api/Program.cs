using Microsoft.AspNetCore.Builder;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using BamAi.Application.Interfaces;
using BamAi.Application.Services;
using BamAi.Infrastructure;
using BamAi.Infrastructure.Mocks;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();

// Dependency Injection
builder.Services.AddSingleton<IBamReadRepository, MockBamReadRepository>();
builder.Services.AddSingleton<IBamApiClient, MockBamApiClient>();
builder.Services.AddSingleton<IAiTicketAnalyzer>(sp => new GeminiTicketAnalyzer(builder.Configuration["GEMINI_API_KEY"] ?? "mock_key"));
builder.Services.AddSingleton<IBamActionHandler, InstallPartActionHandler>();

var app = builder.Build();

app.UseRouting();
app.UseAuthorization();
app.MapControllers();

app.MapGet("/health", () => new { status = "Healthy", system = "BAM AI Automation API", timestamp = System.DateTime.UtcNow });

app.Run();
