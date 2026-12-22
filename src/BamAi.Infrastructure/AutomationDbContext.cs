using Microsoft.EntityFrameworkCore;
using BamAi.Domain.Entities;

namespace BamAi.Infrastructure;

public class AutomationDbContext : DbContext
{
    public AutomationDbContext(DbContextOptions<AutomationDbContext> options) : base(options) { }

    public DbSet<AutomationRule> AutomationRules => Set<AutomationRule>();
    public DbSet<TicketProcessing> TicketProcessings => Set<TicketProcessing>();
    public DbSet<AiDecision> AiDecisions => Set<AiDecision>();
    public DbSet<ActionExecution> ActionExecutions => Set<ActionExecution>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();
    public DbSet<HumanReview> HumanReviews => Set<HumanReview>();
    public DbSet<SystemSetting> SystemSettings => Set<SystemSetting>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.HasDefaultSchema("ai_automation");

        modelBuilder.Entity<AutomationRule>().ToTable("AutomationRule");
        modelBuilder.Entity<TicketProcessing>().ToTable("TicketProcessing");
        modelBuilder.Entity<AiDecision>().ToTable("AiDecision");
        modelBuilder.Entity<ActionExecution>().ToTable("ActionExecution");
        modelBuilder.Entity<AuditLog>().ToTable("AuditLog");
        modelBuilder.Entity<HumanReview>().ToTable("HumanReview");
        modelBuilder.Entity<SystemSetting>().ToTable("SystemSetting");
    }
}
