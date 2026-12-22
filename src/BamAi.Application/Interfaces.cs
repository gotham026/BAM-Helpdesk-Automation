using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using BamAi.Contracts.Dtos;
using BamAi.Domain.Entities;
using BamAi.Domain.Enums;

namespace BamAi.Application.Interfaces;

public interface IBamReadRepository
{
    Task<BamTicketDto?> GetTicketAsync(long ticketId, CancellationToken ct = default);
    Task<BamTripDto?> GetTripAsync(long tripId, CancellationToken ct = default);
    Task<BamPartDto?> GetPartByCodeAsync(string partCode, CancellationToken ct = default);
    Task<List<BamTicketDto>> GetTicketsWaitingForProcessingAsync(CancellationToken ct = default);
}

public interface IBamApiClient
{
    Task<bool> ApproveTicketAsync(long ticketId, CancellationToken ct = default);
    Task<bool> RejectTicketAsync(long ticketId, string reason, CancellationToken ct = default);
    Task<bool> InstallPartAsync(long tripId, long partId, string idempotencyKey, CancellationToken ct = default);
    Task<bool> RemovePartAsync(long tripId, long partId, string idempotencyKey, CancellationToken ct = default);
    Task<bool> ReplacePartAsync(long tripId, long oldPartId, long newPartId, string idempotencyKey, CancellationToken ct = default);
    Task<bool> UpdateTripAsync(long tripId, Dictionary<string, object> updates, CancellationToken ct = default);
    Task<bool> CloseTicketAsync(long ticketId, string resolutionNotes, CancellationToken ct = default);
}

public interface IAiTicketAnalyzer
{
    Task<StructuredAiDecisionDto> AnalyzeAsync(TicketContextDto context, CancellationToken ct = default);
}

public interface IAutomationRulesEngine
{
    Task<RuleEvaluationResultDto> EvaluateAsync(
        StructuredAiDecisionDto aiDecision,
        TicketContextDto ticketContext,
        CancellationToken ct = default);
}

public interface IBamActionHandler
{
    BamActionCode ActionCode { get; }
    Task<bool> ExecuteAsync(TicketProcessing processing, StructuredAiDecisionDto aiDecision, TicketContextDto context, CancellationToken ct = default);
}

public interface IBamActionResolver
{
    IBamActionHandler GetHandler(BamActionCode actionCode);
}
