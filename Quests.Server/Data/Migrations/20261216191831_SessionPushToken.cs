using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Quests.Server.Data.Migrations
{
    /// <inheritdoc />
    public partial class SessionPushToken : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "PushToken",
                table: "Sessions",
                type: "character varying(512)",
                maxLength: 512,
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Sessions_PushToken",
                table: "Sessions",
                column: "PushToken");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Sessions_PushToken",
                table: "Sessions");

            migrationBuilder.DropColumn(
                name: "PushToken",
                table: "Sessions");
        }
    }
}
