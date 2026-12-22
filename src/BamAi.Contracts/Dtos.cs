using System.Collections.Generic;
using BamAi.Domain.Enums;

namespace BamAi.Contracts.Dtos;

public record BamTicketDto(long Id, string Title, string Description, string Status, string CreatedAt);
public record BamTripDto(long Id, string Status, string FleetVehicleId, string DriverName);
public record BamPartDto(long Id, string Code, string Name, string Status);

public record TicketContextDto(
    BamTicketDto Ticket,
    BamTripDto? Trip,
    List<BamPartDto> PossibleParts
);

public record StructuredAiDecisionDto(
    TicketIntent Intent,
    double Confidence,
    Dictionary<string, string> Entities,
    BamActionCode RequestedAction,
    List<string> MissingInformation,
    bool RequiresHumanReview,
    string Explanation
);

public record RuleEvaluationResultDto(
    bool Matched,
    long? RuleId,
    string? RuleName,
    bool AutoApprove,
    bool AutoExecute,
    string Reason,
    List<string> FailedConditions
);

public record ProcessTicketRequest(long BamTicketId);

public record AnalyzePlaygroundRequest(string TicketText, long? TripId, string? PartCode);

public record HumanReviewSubmitRequest(
    long HumanReviewId,
    string Decision, // APPROVED, REJECTED, CORRECTED
    TicketIntent? CorrectedIntent,
    Dictionary<string, string>? CorrectedEntities,
    string? Notes
);

public record UpdateAutomationModeRequest(AutomationSystemMode Mode);
