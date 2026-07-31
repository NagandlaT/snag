using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Snag.Api.Migrations
{
    /// <inheritdoc />
    public partial class IssueAttachments : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "IssueId",
                table: "Documents",
                type: "INTEGER",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Documents_IssueId",
                table: "Documents",
                column: "IssueId");

            migrationBuilder.AddForeignKey(
                name: "FK_Documents_Issues_IssueId",
                table: "Documents",
                column: "IssueId",
                principalTable: "Issues",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Documents_Issues_IssueId",
                table: "Documents");

            migrationBuilder.DropIndex(
                name: "IX_Documents_IssueId",
                table: "Documents");

            migrationBuilder.DropColumn(
                name: "IssueId",
                table: "Documents");
        }
    }
}
