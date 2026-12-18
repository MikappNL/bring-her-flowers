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
    public DbSet<QuestCompletion> QuestCompletions => Set<QuestCompletion>();
    public DbSet<QuestAttendee> QuestAttendees => Set<QuestAttendee>();
    public DbSet<Crew> Crews => Set<Crew>();
    public DbSet<CrewMembership> CrewMemberships => Set<CrewMembership>();
    public DbSet<CrewRemoval> CrewRemovals => Set<CrewRemoval>();
    public DbSet<LoginCode> LoginCodes => Set<LoginCode>();
    public DbSet<UserPasskey> UserPasskeys => Set<UserPasskey>();
    public DbSet<Friendship> Friendships => Set<Friendship>();
    public DbSet<FriendRequest> FriendRequests => Set<FriendRequest>();
    public DbSet<FriendLink> FriendLinks => Set<FriendLink>();
    public DbSet<UserBlock> UserBlocks => Set<UserBlock>();
    public DbSet<Home> Homes => Set<Home>();
    public DbSet<HomeShare> HomeShares => Set<HomeShare>();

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
            user.Ignore(u => u.HasAuthenticator);
        });

        modelBuilder.Entity<UserPasskey>(passkey =>
        {
            passkey.Property(p => p.Name).HasMaxLength(UserPasskey.NameMaxLength);
            passkey.Property(p => p.Transports).HasMaxLength(100);
            passkey.HasIndex(p => p.CredentialId).IsUnique();
            passkey.HasIndex(p => p.UserId);
            passkey.HasOne(p => p.User).WithMany().HasForeignKey(p => p.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Session>(session =>
        {
            session.Property(s => s.KeyHash).HasMaxLength(64);
            session.HasIndex(s => s.KeyHash).IsUnique();
            session.HasIndex(s => s.UserId);
            session.Property(s => s.PushToken).HasMaxLength(Session.PushTokenMaxLength);
            session.HasIndex(s => s.PushToken);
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
            quest.HasIndex(q => q.CrewId);
            quest.HasOne(q => q.Crew).WithMany().HasForeignKey(q => q.CrewId).OnDelete(DeleteBehavior.Cascade);
            quest.HasIndex(q => q.AtHomeOfId);
            quest.HasOne(q => q.AtHomeOf).WithMany().HasForeignKey(q => q.AtHomeOfId).OnDelete(DeleteBehavior.Cascade);
            quest.HasMany(q => q.Invitees).WithOne().HasForeignKey(i => i.QuestId).OnDelete(DeleteBehavior.Cascade);
            quest.HasMany(q => q.Completions).WithOne().HasForeignKey(c => c.QuestId).OnDelete(DeleteBehavior.Cascade);
            quest.HasMany(q => q.Attendees).WithOne().HasForeignKey(a => a.QuestId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<QuestCompletion>(completion =>
        {
            // The database refuses a second completion by the same person, also when two arrive at once.
            completion.HasIndex(c => new { c.QuestId, c.UserId }).IsUnique();
            completion.HasIndex(c => c.UserId);
            completion.HasOne(c => c.User).WithMany().HasForeignKey(c => c.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<QuestAttendee>(attendee =>
        {
            attendee.HasIndex(a => new { a.QuestId, a.UserId }).IsUnique();
            attendee.HasIndex(a => a.UserId);
            attendee.HasOne(a => a.User).WithMany().HasForeignKey(a => a.UserId).OnDelete(DeleteBehavior.Cascade);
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

        modelBuilder.Entity<Crew>(crew =>
        {
            crew.Property(c => c.Name).HasMaxLength(Crew.NameMaxLength);
            crew.Property(c => c.Colour).HasConversion<string>().HasMaxLength(20);
            crew.Property(c => c.Emblem).HasConversion<string>().HasMaxLength(20);
            crew.Property(c => c.JoinCode).HasMaxLength(ShareCodes.Length);
            crew.HasIndex(c => c.JoinCode).IsUnique();
            crew.HasIndex(c => c.CaptainId);
            // The captain passes on in code before an account goes (MeService), so the database refuses a crew without one.
            crew.HasOne<User>().WithMany().HasForeignKey(c => c.CaptainId).OnDelete(DeleteBehavior.Restrict);
            crew.HasMany(c => c.Members).WithOne().HasForeignKey(m => m.CrewId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<CrewMembership>(member =>
        {
            member.HasIndex(m => new { m.CrewId, m.UserId }).IsUnique();
            member.HasIndex(m => m.UserId);
            member.HasOne(m => m.User).WithMany().HasForeignKey(m => m.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<CrewRemoval>(removal =>
        {
            removal.HasIndex(r => new { r.CrewId, r.UserId }).IsUnique();
            removal.HasIndex(r => r.UserId);
            removal.HasOne<Crew>().WithMany().HasForeignKey(r => r.CrewId).OnDelete(DeleteBehavior.Cascade);
            removal.HasOne<User>().WithMany().HasForeignKey(r => r.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Friendship>(friendship =>
        {
            friendship.HasIndex(f => new { f.UserId, f.FriendId }).IsUnique();
            friendship.HasIndex(f => f.FriendId);
            friendship.HasOne<User>().WithMany().HasForeignKey(f => f.UserId).OnDelete(DeleteBehavior.Cascade);
            friendship.HasOne(f => f.Friend).WithMany().HasForeignKey(f => f.FriendId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<FriendRequest>(request =>
        {
            request.HasIndex(r => new { r.FromId, r.ToId }).IsUnique();
            request.HasIndex(r => r.ToId);
            request.HasOne(r => r.From).WithMany().HasForeignKey(r => r.FromId).OnDelete(DeleteBehavior.Cascade);
            request.HasOne<User>().WithMany().HasForeignKey(r => r.ToId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<FriendLink>(link =>
        {
            link.Property(l => l.Code).HasMaxLength(ShareCodes.Length);
            link.HasIndex(l => l.Code).IsUnique();
            link.HasIndex(l => l.OwnerId);
            link.HasOne<User>().WithMany().HasForeignKey(l => l.OwnerId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<UserBlock>(block =>
        {
            block.HasIndex(b => new { b.UserId, b.BlockedId }).IsUnique();
            block.HasIndex(b => b.BlockedId);
            block.HasOne<User>().WithMany().HasForeignKey(b => b.UserId).OnDelete(DeleteBehavior.Cascade);
            block.HasOne(b => b.Blocked).WithMany().HasForeignKey(b => b.BlockedId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Home>(home =>
        {
            home.HasIndex(h => h.UserId).IsUnique();
            home.HasOne<User>().WithMany().HasForeignKey(h => h.UserId).OnDelete(DeleteBehavior.Cascade);
            home.HasMany(h => h.Shares).WithOne(s => s.Home).HasForeignKey(s => s.HomeId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<HomeShare>(share =>
        {
            share.HasIndex(s => s.FriendId);
            share.HasIndex(s => s.CrewId);
            share.HasOne<User>().WithMany().HasForeignKey(s => s.FriendId).OnDelete(DeleteBehavior.Cascade);
            share.HasOne<Crew>().WithMany().HasForeignKey(s => s.CrewId).OnDelete(DeleteBehavior.Cascade);
        });
    }
}
