namespace Quests.Server.Logic.Friends;

public static class FriendRules
{
    /// <summary>Real friends, not followers; also bounds what the friends list loads at once.</summary>
    public const int MaxFriends = 100;

    /// <summary>Enough for a new crew, too few to spam everyone in every crew.</summary>
    public const int MaxAsksPerDay = 20;

    /// <summary>A friend link is meant for one person now, so a forwarded or forgotten one stops working.</summary>
    public static readonly TimeSpan LinkLifetime = TimeSpan.FromDays(7);

    /// <summary>After a "no", asking again stays silent this long, so nobody is nagged.</summary>
    public static readonly TimeSpan AskAgainAfter = TimeSpan.FromDays(30);
}
