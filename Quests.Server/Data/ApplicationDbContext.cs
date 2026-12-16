using Microsoft.EntityFrameworkCore;
using Quests.Server.Data.Entities;

namespace Quests.Server.Data;

/// <summary>The unit of work: one <c>SaveChangesAsync</c> per operation keeps every write atomic.</summary>
public sealed class ApplicationDbContext : DbContext
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : base(options)
    {
    }

    public DbSet<User> Users => Set<User>();
    public DbSet<Session> Sessions => Set<Session>();
    public DbSet<Quest> Quests => Set<Quest>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>(user =>
        {
            user.Property(u => u.Name).HasMaxLength(User.NameMaxLength);
            user.Property(u => u.Emoji).HasMaxLength(User.EmojiMaxLength);
            user.Property(u => u.Colour).HasConversion<string>().HasMaxLength(20);
            user.Property(u => u.Language).HasConversion<string>().HasMaxLength(5);
        });

        modelBuilder.Entity<Session>(session =>
        {
            session.Property(s => s.KeyHash).HasMaxLength(64);
            session.HasIndex(s => s.KeyHash).IsUnique();
            session.HasIndex(s => s.UserId);
            session.HasOne(s => s.User).WithMany().HasForeignKey(s => s.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Quest>(quest =>
        {
            quest.Property(q => q.Title).HasMaxLength(Quest.TitleMaxLength);
            quest.Property(q => q.Description).HasMaxLength(Quest.DescriptionMaxLength);
            quest.Property(q => q.Address).HasMaxLength(Quest.AddressMaxLength);
            quest.Property(q => q.Kind).HasConversion<string>().HasMaxLength(20);
            quest.HasIndex(q => q.MakerId);
            quest.HasOne(q => q.Maker).WithMany().HasForeignKey(q => q.MakerId).OnDelete(DeleteBehavior.Cascade);
        });
    }
}
