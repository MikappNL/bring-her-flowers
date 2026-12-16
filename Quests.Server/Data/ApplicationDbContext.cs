using Microsoft.EntityFrameworkCore;

namespace Quests.Server.Data;

/// <summary>The unit of work: one <c>SaveChangesAsync</c> per operation keeps every write atomic.</summary>
public sealed class ApplicationDbContext : DbContext
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : base(options)
    {
    }
}
