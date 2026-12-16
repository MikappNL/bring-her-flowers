using Quests.Server.Endpoints;
using Quests.Server.Helpers.Extensions;

var builder = WebApplication.CreateBuilder(args);

builder.ValidateRequiredConfiguration();

builder.AddApiJson();
builder.AddDatabase();
builder.AddSessionAuthentication();
builder.AddAppCors();
builder.AddAppRateLimiting();
builder.AddAppHealthChecks();
builder.AddForwardedHeaders();
builder.Services.AddOpenApi();
builder.Services.AddAppServices(builder.Configuration);

var app = builder.Build();

app.UseForwardedHeaders();
app.UseAppLanguages();
app.UseExceptionHandling();
app.UseSecurityHeaders();

if (app.Environment.IsDevelopment())
    app.MapOpenApi();
else
    app.UseHsts();

app.UseCors();
app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();

app.MapApiEndpoints();
app.MapAppHealthChecks();

await app.MigrateDatabaseAsync();
await app.RunAsync();

// Makes the generated Program class visible to the test project.
public partial class Program;
