namespace Quests.Server.Logic.Email;

public sealed class EmailOptions
{
    public string? ApiKey { get; set; }
    public string FromEmail { get; set; } = "";
    public string FromName { get; set; } = "";
}
