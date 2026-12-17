using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Quests.Server.Data.Migrations
{
    /// <inheritdoc />
    public partial class QuestsAtHomes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "AtHomeOfId",
                table: "Quests",
                type: "uuid",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Quests_AtHomeOfId",
                table: "Quests",
                column: "AtHomeOfId");

            migrationBuilder.AddForeignKey(
                name: "FK_Quests_Users_AtHomeOfId",
                table: "Quests",
                column: "AtHomeOfId",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Quests_Users_AtHomeOfId",
                table: "Quests");

            migrationBuilder.DropIndex(
                name: "IX_Quests_AtHomeOfId",
                table: "Quests");

            migrationBuilder.DropColumn(
                name: "AtHomeOfId",
                table: "Quests");
        }
    }
}
