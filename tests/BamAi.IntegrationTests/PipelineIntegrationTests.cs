using System.Threading.Tasks;
using Xunit;
using BamAi.Infrastructure.Mocks;
using BamAi.Application.Services;

namespace BamAi.IntegrationTests;

public class PipelineIntegrationTests
{
    [Fact]
    public async Task Pipeline_PartInstallation_IntegrationTest()
    {
        var repo = new MockBamReadRepository();
        var client = new MockBamApiClient();

        var ticket = await repo.GetTicketAsync(82717);
        Assert.NotNull(ticket);
        Assert.Equal("Install part XYZ on trip 14587", ticket.Title);

        bool approved = await client.ApproveTicketAsync(ticket.Id);
        Assert.True(approved);

        bool installed = await client.InstallPartAsync(14587, 492, "82717-INSTALL_PART-492-14587");
        Assert.True(installed);
    }
}
