using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using BamAi.Application.Interfaces;
using BamAi.Contracts.Dtos;
using BamAi.Domain.Entities;
using BamAi.Domain.Enums;

namespace BamAi.Application.Services;

public class AutomationRulesEngine : IAutomationRulesEngine
{
    private readonly List<AutomationRule> _rules;

    public AutomationRulesEngine(List<AutomationRule> rules)
    {
        _rules = rules;
    }

    public Task<RuleEvaluationResultDto> EvaluateAsync(
        StructuredAiDecisionDto aiDecision,
        TicketContextDto ticketContext,
        CancellationToken ct = default)
    {
        var matchingRule = _rules
            .Where(r => r.Enabled && r.Intent == aiDecision.Intent)
            .OrderByDescending(r => r.Priority)
            .FirstOrDefault();

        if (matchingRule == null)
        {
            return Task.FromResult(new RuleEvaluationResultDto(
                Matched: false,
                RuleId: null,
                RuleName: null,
                AutoApprove: false,
                AutoExecute: false,
                Reason: $"No enabled automation rule matched intent {aiDecision.Intent}.",
                FailedConditions: new List<string> { "RULE_NOT_FOUND" }
            ));
        }

        var failedConditions = new List<string>();

        // 1. Check confidence
        if (aiDecision.Confidence < matchingRule.MinimumConfidence)
        {
            failedConditions.Add($"Confidence {aiDecision.Confidence:P0} below minimum threshold {matchingRule.MinimumConfidence:P0}");
        }

        // 2. Check entities if required
        if (matchingRule.RequireCompleteEntities && aiDecision.MissingInformation.Count > 0)
        {
            failedConditions.Add($"Missing required information: {string.Join(", ", aiDecision.MissingInformation)}");
        }

        // 3. Check trip validation
        if (matchingRule.RequireTripValidation)
        {
            if (ticketContext.Trip == null)
            {
                failedConditions.Add("Trip referenced in ticket does not exist in BAM.");
            }
            else if (ticketContext.Trip.Status != "ACTIVE")
            {
                failedConditions.Add($"Trip {ticketContext.Trip.Id} is in status '{ticketContext.Trip.Status}' (must be ACTIVE).");
            }
        }

        // 4. Check part validation for part actions
        if (matchingRule.RequirePartValidation && (aiDecision.Intent == TicketIntent.PART_INSTALLATION || aiDecision.Intent == TicketIntent.PART_REPLACEMENT))
        {
            var partCode = aiDecision.Entities.GetValueOrDefault("partCode") ?? aiDecision.Entities.GetValueOrDefault("partId");
            var matchingPart = ticketContext.PossibleParts.FirstOrDefault(p => p.Code == partCode || p.Id.ToString() == partCode);
            if (matchingPart == null)
            {
                failedConditions.Add($"Part '{partCode}' does not exist in BAM inventory.");
            }
            else if (matchingPart.Status != "AVAILABLE")
            {
                failedConditions.Add($"Part '{matchingPart.Code}' is currently '{matchingPart.Status}' (must be AVAILABLE).");
            }
        }

        bool matched = failedConditions.Count == 0;

        return Task.FromResult(new RuleEvaluationResultDto(
            Matched: matched,
            RuleId: matchingRule.Id,
            RuleName: matchingRule.Name,
            AutoApprove: matched && matchingRule.AutoApprove,
            AutoExecute: matched && matchingRule.AutoExecute,
            Reason: matched
                ? $"Rule '{matchingRule.Name}' matched successfully with {aiDecision.Confidence:P0} confidence."
                : $"Rule '{matchingRule.Name}' validation failed: {string.Join("; ", failedConditions)}",
            FailedConditions: failedConditions
        ));
    }
}

public class InstallPartActionHandler : IBamActionHandler
{
    private readonly IBamApiClient _bamApiClient;

    public InstallPartActionHandler(IBamApiClient bamApiClient)
    {
        _bamApiClient = bamApiClient;
    }

    public BamActionCode ActionCode => BamActionCode.INSTALL_PART;

    public async Task<bool> ExecuteAsync(
        TicketProcessing processing,
        StructuredAiDecisionDto aiDecision,
        TicketContextDto context,
        CancellationToken ct = default)
    {
        var tripIdStr = aiDecision.Entities.GetValueOrDefault("tripId");
        var partCodeOrId = aiDecision.Entities.GetValueOrDefault("partCode") ?? aiDecision.Entities.GetValueOrDefault("partId");

        if (!long.TryParse(tripIdStr, out long tripId))
        {
            throw new InvalidOperationException($"Invalid tripId '{tripIdStr}' extracted by AI.");
        }

        var part = context.PossibleParts.FirstOrDefault(p => p.Code == partCodeOrId || p.Id.ToString() == partCodeOrId);
        if (part == null)
        {
            throw new InvalidOperationException($"Part '{partCodeOrId}' not found in ticket context.");
        }

        // Idempotency Key: BAMTicketId-ActionCode-PartId-TripId
        string idempotencyKey = $"{processing.BamTicketId}-INSTALL_PART-{part.Id}-{tripId}";

        return await _bamApiClient.InstallPartAsync(tripId, part.Id, idempotencyKey, ct);
    }
}
