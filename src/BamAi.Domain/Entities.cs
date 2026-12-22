using System;
using BamAi.Domain.Enums;

namespace BamAi.Domain.Entities;

public class AutomationRule
{
    public long Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public TicketIntent Intent { get; set; }
    public bool Enabled { get; set; } = true;
    public bool AutoApprove { get; set; } = true;
    public bool AutoExecute { get; set; } = true;
    public double MinimumConfidence { get; set; } = 0.90;
    public BamActionCode ActionCode { get; set; }
    public bool RequireCompleteEntities { get; set; } = true;
    public bool RequireTripValidation { get; set; } = true;
    public bool RequirePartValidation { get; set; } = true;
    public int MaxRetries { get; set; } = 3;
    public int Priority { get; set; } = 10;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    public string CreatedBy { get; set; } = "SYSTEM";
    public string UpdatedBy { get; set; } = "SYSTEM";
}

public class TicketProcessing
{
    public long Id { get; set; }
    public long BamTicketId { get; set; }
    public ProcessingStatus Status { get; set; } = ProcessingStatus.NEW;
    public DateTime DetectedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ProcessingStartedAt { get; set; }
    public DateTime? ClassifiedAt { get; set; }
    public DateTime? ApprovedAt { get; set; }
    public DateTime? ExecutionStartedAt { get; set; }
    public DateTime? CompletedAt { get; set; }
    public TicketIntent Intent { get; set; } = TicketIntent.UNKNOWN;
    public double Confidence { get; set; }
    public long? AutomationRuleId { get; set; }
    public int RetryCount { get; set; }
    public string? LastError { get; set; }
    public bool RequiresHumanReview { get; set; }
    public string CorrelationId { get; set; } = Guid.NewGuid().ToString();
}

public class AiDecision
{
    public long Id { get; set; }
    public long TicketProcessingId { get; set; }
    public string Model { get; set; } = "gemini-3.6-flash";
    public string PromptVersion { get; set; } = "v1.0";
    public TicketIntent Intent { get; set; }
    public double Confidence { get; set; }
    public BamActionCode RequestedAction { get; set; }
    public string EntitiesJson { get; set; } = "{}";
    public string MissingInformationJson { get; set; } = "[]";
    public string ReasoningSummary { get; set; } = string.Empty;
    public bool RequiresHumanReview { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public string RawResponse { get; set; } = string.Empty;
}

public class ActionExecution
{
    public long Id { get; set; }
    public long TicketProcessingId { get; set; }
    public BamActionCode ActionCode { get; set; }
    public string IdempotencyKey { get; set; } = string.Empty;
    public string RequestPayload { get; set; } = "{}";
    public string ResponsePayload { get; set; } = "{}";
    public string Status { get; set; } = "PENDING"; // PENDING, SUCCESS, FAILED
    public DateTime StartedAt { get; set; } = DateTime.UtcNow;
    public DateTime? CompletedAt { get; set; }
    public int RetryCount { get; set; }
    public int? HttpStatusCode { get; set; }
    public string? ErrorMessage { get; set; }
}

public class AuditLog
{
    public long Id { get; set; }
    public long? TicketId { get; set; }
    public ActorType ActorType { get; set; }
    public string ActorId { get; set; } = "SYSTEM";
    public string EventType { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string? OldValue { get; set; }
    public string? NewValue { get; set; }
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
    public string CorrelationId { get; set; } = string.Empty;
}

public class HumanReview
{
    public long Id { get; set; }
    public long TicketProcessingId { get; set; }
    public string Reason { get; set; } = string.Empty;
    public string OriginalTicketTitle { get; set; } = string.Empty;
    public string OriginalTicketDescription { get; set; } = string.Empty;
    public TicketIntent AiIntent { get; set; }
    public double AiConfidence { get; set; }
    public TicketIntent? HumanCorrectedIntent { get; set; }
    public string ExtractedEntitiesJson { get; set; } = "{}";
    public string? HumanCorrectedEntitiesJson { get; set; }
    public string Status { get; set; } = "PENDING"; // PENDING, APPROVED, REJECTED, CORRECTED
    public string? ReviewedBy { get; set; }
    public DateTime? ReviewedAt { get; set; }
    public string? ReviewNotes { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class SystemSetting
{
    public string Key { get; set; } = string.Empty;
    public string Value { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
