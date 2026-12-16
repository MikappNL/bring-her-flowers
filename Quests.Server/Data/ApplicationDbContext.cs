using Microsoft.EntityFrameworkCore;
using Quests.Server.Data.Entities;
using Quests.Server.Logic.Quests;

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
    public DbSet<QuestInvitee> QuestInvitees => Set<QuestInvitee>();
    public DbSet<CrewMember> CrewMembers => Set<CrewMember>();
    public DbSet<LoginCode> LoginCodes => Set<LoginCode>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>(user =>
        {
            user.Property(u => u.Name).HasMaxLength(User.NameMaxLength);
            user.Property(u => u.Emoji).HasMaxLength(User.EmojiMaxLength);
            user.Property(u => u.Colour).HasConversion<string>().HasMaxLength(20);
            user.Property(u => u.Language).HasConversion<string>().HasMaxLength(5);
            user.Property(u => u.Email).HasMaxLength(LoginCode.EmailMaxLength);
            user.HasIndex(u => u.Email).IsUnique();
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
            quest.Property(q => q.ShareCode).HasMaxLength(ShareCodes.Length);
            quest.HasIndex(q => q.ShareCode).IsUnique();
            quest.Property(q => q.CompletedById).IsConcurrencyToken();
            quest.HasIndex(q => q.CompletedById);
            quest.HasOne(q => q.CompletedBy).WithMany().HasForeignKey(q => q.CompletedById).OnDelete(DeleteBehavior.SetNull);
            quest.Ignore(q => q.IsCompleted);
            quest.HasMany(q => q.Invitees).WithOne().HasForeignKey(i => i.QuestId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<QuestInvitee>(invitee =>
        {
            invitee.HasIndex(i => new { i.QuestId, i.UserId }).IsUnique();
            invitee.HasIndex(i => i.UserId);
            invitee.HasOne(i => i.User).WithMany().HasForeignKey(i => i.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<LoginCode>(code =>
        {
            code.Property(c => c.Email).HasMaxLength(LoginCode.EmailMaxLength);
            code.Property(c => c.CodeHash).HasMaxLength(64);
            code.Property(c => c.Purpose).HasConversion<string>().HasMaxLength(20);
            code.HasIndex(c => c.Email);
            code.HasOne<User>().WithMany().HasForeignKey(c => c.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<CrewMember>(member =>
        {
            member.HasIndex(m => new { m.UserId, m.MemberId }).IsUnique();
            member.HasIndex(m => m.MemberId);
            member.HasOne<User>().WithMany().HasForeignKey(m => m.UserId).OnDelete(DeleteBehavior.Cascade);
            member.HasOne(m => m.Member).WithMany().HasForeignKey(m => m.MemberId).OnDelete(DeleteBehavior.Cascade);
        });
    }
}
