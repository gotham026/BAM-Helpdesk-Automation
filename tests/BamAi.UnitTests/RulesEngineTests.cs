using System.Collections.Generic;
using System.Threading.Tasks;
using Xunit;
using BamAi.Application.Services;
using BamAi.Contracts.Dtos;
using BamAi.Domain.Entities;
using BamAi.Domain.Enums;

namespace BamAi.UnitTests;

public class RulesEngineTests
{
    [Fact]
    public async Task EvaluateAsync_ShouldAutoApprove_WhenConfidenceAndValidationsPass()
    {
        // Arrange
        var rules = new List<AutomationRule>
        {
            new AutomationRule
            {
                Id = 1,
                Name = "Part Installation Rule",
                Intent = TicketIntent.PART_INSTALLATION,
                Enabled = true,
                AutoApprove = true,
                AutoExecute = true,
                MinimumConfidence = 0.90,
                ActionCode = BamActionCode.INSTALL_PART,
                RequireTripValidation = true,
                RequirePartValidation = true
            }
        };

        var engine = new AutomationRulesEngine(rules);

        var aiDecision = new StructuredAiDecisionDto(
            Intent: TicketIntent.PART_INSTALLATION,
            Confidence: 0.96,
            Entities: new Dictionary<string, string> { { "partCode", "XYZ" }, { "tripId", "14587" } },
            RequestedAction: BamActionCode.INSTALL_PART,
            MissingInformation: new List<string>(),
            RequiresHumanReview: false,
            Explanation: "Valid ticket"
        );

        var context = new TicketContextDto(
            Ticket: new BamTicketDto(82717, "Install XYZ", "Install part XYZ on trip 14587", "NEW", "2026-08-12"),
            Trip: new BamTripDto(14587, "ACTIVE", "VH-100", "John"),
            PossibleParts: new List<BamPartDto> { new BamPartDto(492, "XYZ", "Alternator", "AVAILABLE") }
        );

        // Act
        var result = await engine.EvaluateAsync(aiDecision, context);

        // Assert
        Assert.True(result.Matched);
        Assert.True(result.AutoApprove);
        Assert.True(result.AutoExecute);
        Assert.Empty(result.FailedConditions);
    }

    [Fact]
    public async Task EvaluateAsync_ShouldFail_WhenConfidenceIsTooLow()
    {
        // Arrange
        var rules = new List<AutomationRule>
        {
            new AutomationRule
            {
                Id = 1,
                Name = "Part Installation Rule",
                Intent = TicketIntent.PART_INSTALLATION,
                Enabled = true,
                MinimumConfidence = 0.92
            }
        };

        var engine = new AutomationRulesEngine(rules);

        var aiDecision = new StructuredAiDecisionDto(
            Intent: TicketIntent.PART_INSTALLATION,
            Confidence: 0.85, // Below 0.92
            Entities: new Dictionary<string, string> { { "partCode", "XYZ" }, { "tripId", "14587" } },
            RequestedAction: BamActionCode.INSTALL_PART,
            MissingInformation: new List<string>(),
            RequiresHumanReview: false,
            Explanation: "Uncertain"
        );

        var context = new TicketContextDto(
            Ticket: new BamTicketDto(82717, "Install XYZ", "Install part XYZ on trip 14587", "NEW", "2026-08-12"),
            Trip: new BamTripDto(14587, "ACTIVE", "VH-100", "John"),
            PossibleParts: new List<BamPartDto> { new BamPartDto(492, "XYZ", "Alternator", "AVAILABLE") }
        );

        // Act
        var result = await engine.EvaluateAsync(aiDecision, context);

        // Assert
        Assert.False(result.Matched);
        Assert.False(result.AutoApprove);
        Assert.Contains(result.FailedConditions, c => c.Contains("Confidence"));
    }
}
