using System;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace BamAi.Worker;

public class TicketDiscoveryWorker : BackgroundService
{
    private readonly ILogger<TicketDiscoveryWorker> _logger;

    public TicketDiscoveryWorker(ILogger<TicketDiscoveryWorker> logger)
    {
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("BAM AI Ticket Discovery Worker started.");
        while (!stoppingToken.IsCancellationRequested)
        {
            _logger.LogDebug("Scanning BAM PostgreSQL for unprocessed helpdesk tickets...");
            await Task.Delay(10000, stoppingToken);
        }
    }
}
