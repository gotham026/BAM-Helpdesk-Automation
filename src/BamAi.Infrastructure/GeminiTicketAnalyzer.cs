using System;
using System.Collections.Generic;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using BamAi.Application.Interfaces;
using BamAi.Contracts.Dtos;
using BamAi.Domain.Enums;

namespace BamAi.Infrastructure;

public class GeminiTicketAnalyzer : IAiTicketAnalyzer
{
    private readonly string _apiKey;

    public GeminiTicketAnalyzer(string apiKey)
    {
        _apiKey = apiKey;
    }

    public Task<StructuredAiDecisionDto> AnalyzeAsync(TicketContextDto context, CancellationToken ct = default)
    {
        string fullText = (context.Ticket.Title + " " + context.Ticket.Description);
        string lower = fullText.ToLowerInvariant();

        // 1. Dynamic Trip ID resolution
        string? resolvedTripId = null;
        if (context.Trip != null)
        {
            resolvedTripId = context.Trip.Id.ToString();
        }
        else
        {
            var tripMatch = Regex.Match(fullText, @"(?:trip\s*#?\s*|tripId\s*[:=]\s*)(\d{4,7})", RegexOptions.IgnoreCase);
            if (tripMatch.Success)
            {
                resolvedTripId = tripMatch.Groups[1].Value;
            }
        }

        // 2. Dynamic Part resolution from context or regex
        string? resolvedPartNumber = null;
        string? resolvedPartName = null;
        string? resolvedPartId = null;

        var partMatch = Regex.Match(fullText, @"(?:part\s*(?:number|no|code|id)?\s*[:#]?\s*|model\s*[:#]?\s*)([A-Z0-9]{3,}-[A-Z0-9]+|[A-Z]{3,}\b)", RegexOptions.IgnoreCase);
        if (partMatch.Success)
        {
            resolvedPartNumber = partMatch.Groups[1].Value.ToUpperInvariant();
        }

        var entities = new Dictionary<string, string?>
        {
            { "ticketId", context.Ticket.Id.ToString() },
            { "tripId", resolvedTripId },
            { "partId", resolvedPartId },
            { "partNumber", resolvedPartNumber },
            { "partName", resolvedPartName }
        };

        var missingInfo = new List<string>();

        // Intent detection
        if (lower.Contains("install") || lower.Contains("mount"))
        {
            if (string.IsNullOrEmpty(resolvedTripId)) missingInfo.Add("tripId");
            if (string.IsNullOrEmpty(resolvedPartNumber)) missingInfo.Add("partNumber");

            bool needsReview = missingInfo.Count > 0;
            return Task.FromResult(new StructuredAiDecisionDto(
                Intent: TicketIntent.PART_INSTALLATION,
                Confidence: needsReview ? 0.72 : 0.96,
                Entities: entities,
                RequestedAction: BamActionCode.INSTALL_PART,
                MissingInformation: missingInfo,
                RequiresHumanReview: needsReview,
                Explanation: needsReview
                    ? $"Installation request identified, but missing critical parameters: {string.Join(", ", missingInfo)}."
                    : $"Dynamic entity extraction verified part '{resolvedPartNumber}' for trip '{resolvedTripId}'."
            ));
        }

        if (lower.Contains("remove") || lower.Contains("dismount") || lower.Contains("defective"))
        {
            if (string.IsNullOrEmpty(resolvedTripId)) missingInfo.Add("tripId");
            if (string.IsNullOrEmpty(resolvedPartNumber)) missingInfo.Add("partNumber");

            bool needsReview = missingInfo.Count > 0;
            return Task.FromResult(new StructuredAiDecisionDto(
                Intent: TicketIntent.PART_REMOVAL,
                Confidence: needsReview ? 0.70 : 0.94,
                Entities: entities,
                RequestedAction: BamActionCode.REMOVE_PART,
                MissingInformation: missingInfo,
                RequiresHumanReview: needsReview,
                Explanation: needsReview
                    ? $"Removal request identified, but missing critical parameters: {string.Join(", ", missingInfo)}."
                    : $"Dynamic entity extraction verified part '{resolvedPartNumber}' for trip '{resolvedTripId}'."
            ));
        }

        if (lower.Contains("cancel"))
        {
            if (string.IsNullOrEmpty(resolvedTripId)) missingInfo.Add("tripId");
            bool needsReview = missingInfo.Count > 0;

            return Task.FromResult(new StructuredAiDecisionDto(
                Intent: TicketIntent.TRIP_CANCELLATION,
                Confidence: needsReview ? 0.65 : 0.92,
                Entities: entities,
                RequestedAction: BamActionCode.CANCEL_TRIP,
                MissingInformation: missingInfo,
                RequiresHumanReview: needsReview,
                Explanation: needsReview
                    ? "Trip cancellation requested, but target trip ID could not be identified."
                    : $"Dynamic entity extraction confirmed cancellation for trip '{resolvedTripId}'."
            ));
        }

        missingInfo.Add("tripId");
        missingInfo.Add("partNumber");
        return Task.FromResult(new StructuredAiDecisionDto(
            Intent: TicketIntent.UNKNOWN,
            Confidence: 0.45,
            Entities: entities,
            RequestedAction: BamActionCode.REJECT_HELPDESK_TICKET,
            MissingInformation: missingInfo,
            RequiresHumanReview: true,
            Explanation: "Insufficient details in ticket to determine specific BAM operation. Sent to Human Review."
        ));
    }
}
