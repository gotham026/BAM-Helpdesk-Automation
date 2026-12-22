using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using BamAi.Application.Interfaces;
using BamAi.Contracts.Dtos;

namespace BamAi.Infrastructure.Mocks;

// ============================================================================
// DEVELOPMENT SEED DATA (MOCK BAM REPOSITORY FOR TEST / LOCAL DEV)
// This mock repository supplies fixture data exclusively for dev environments.
// All production data is resolved dynamically from real BAM Fleet endpoints.
// ============================================================================
public class MockBamReadRepository : IBamReadRepository
{
    private readonly List<BamTicketDto> _tickets = new()
    {
        new BamTicketDto(82717, "Install replacement alternator ALT-8201 on trip 41082", "Please install alternator ALT-8201 on trip 41082 for scheduled fleet maintenance.", "NEW", DateTime.UtcNow.AddMinutes(-10).ToString("o")),
        new BamTicketDto(82718, "Remove defective brake actuator BRK-4011 on trip 41085", "Vehicle on trip 41085 requires replacement of worn actuator module BRK-4011.", "NEW", DateTime.UtcNow.AddMinutes(-5).ToString("o")),
        new BamTicketDto(82719, "Cancel trip 41090 due to delay", "Driver requested cancellation of trip 41090 because vehicle mechanical breakdown.", "NEW", DateTime.UtcNow.AddMinutes(-2).ToString("o")),
        new BamTicketDto(82720, "Helpdesk inquiry without specified hardware", "Driver reported minor indicator fluctuation with no part code specified.", "NEW", DateTime.UtcNow.AddMinutes(-1).ToString("o"))
    };

    private readonly List<BamTripDto> _trips = new()
    {
        new BamTripDto(41082, "ACTIVE", "VH-9021", "Marcus Vance (Fleet Driver)"),
        new BamTripDto(41085, "ACTIVE", "VH-3042", "Elena Rostova (Fleet Driver)"),
        new BamTripDto(41090, "SCHEDULED", "VH-1022", "Samuel Green (Fleet Driver)")
    };

    private readonly List<BamPartDto> _parts = new()
    {
        new BamPartDto(492, "ALT-8201", "Heavy Duty 24V Alternator", "AVAILABLE"),
        new BamPartDto(493, "BRK-4011", "Air Brake Actuator Module", "AVAILABLE"),
        new BamPartDto(494, "SEN-3092", "Fuel Rail Pressure Sensor", "INSTALLED")
    };

    public Task<BamTicketDto?> GetTicketAsync(long ticketId, CancellationToken ct = default)
    {
        return Task.FromResult(_tickets.FirstOrDefault(t => t.Id == ticketId));
    }

    public Task<BamTripDto?> GetTripAsync(long tripId, CancellationToken ct = default)
    {
        return Task.FromResult(_trips.FirstOrDefault(t => t.Id == tripId));
    }

    public Task<BamPartDto?> GetPartByCodeAsync(string partCode, CancellationToken ct = default)
    {
        return Task.FromResult(_parts.FirstOrDefault(p => string.Equals(p.Code, partCode, StringComparison.OrdinalIgnoreCase)));
    }

    public Task<List<BamTicketDto>> GetTicketsWaitingForProcessingAsync(CancellationToken ct = default)
    {
        return Task.FromResult(_tickets.Where(t => t.Status == "NEW").ToList());
    }
}

public class MockBamApiClient : IBamApiClient
{
    private readonly HashSet<string> _executedKeys = new();

    public Task<bool> ApproveTicketAsync(long ticketId, CancellationToken ct = default)
    {
        Console.WriteLine($"[MockBamApiClient] Ticket {ticketId} APPROVED via BAM REST API.");
        return Task.FromResult(true);
    }

    public Task<bool> RejectTicketAsync(long ticketId, string reason, CancellationToken ct = default)
    {
        Console.WriteLine($"[MockBamApiClient] Ticket {ticketId} REJECTED via BAM REST API. Reason: {reason}");
        return Task.FromResult(true);
    }

    public Task<bool> InstallPartAsync(long tripId, long partId, string idempotencyKey, CancellationToken ct = default)
    {
        if (_executedKeys.Contains(idempotencyKey))
        {
            Console.WriteLine($"[MockBamApiClient] DUPLICATE_EXECUTION_PREVENTED for Key: {idempotencyKey}");
            return Task.FromResult(true);
        }

        _executedKeys.Add(idempotencyKey);
        Console.WriteLine($"[MockBamApiClient] SUCCESS: Part {partId} installed on Trip {tripId}. IdempotencyKey: {idempotencyKey}");
        return Task.FromResult(true);
    }

    public Task<bool> RemovePartAsync(long tripId, long partId, string idempotencyKey, CancellationToken ct = default)
    {
        return Task.FromResult(true);
    }

    public Task<bool> ReplacePartAsync(long tripId, long oldPartId, long newPartId, string idempotencyKey, CancellationToken ct = default)
    {
        return Task.FromResult(true);
    }

    public Task<bool> UpdateTripAsync(long tripId, Dictionary<string, object> updates, CancellationToken ct = default)
    {
        return Task.FromResult(true);
    }

    public Task<bool> CloseTicketAsync(long ticketId, string resolutionNotes, CancellationToken ct = default)
    {
        Console.WriteLine($"[MockBamApiClient] Ticket {ticketId} CLOSED in BAM 3. Notes: {resolutionNotes}");
        return Task.FromResult(true);
    }
}
