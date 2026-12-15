using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LegalConecta.Migraciones
{
    /// <inheritdoc />
    public partial class ActividadAdministrativa : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "ActividadAdministrativa",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Fecha = table.Column<DateTime>(type: "datetime2", nullable: false),
                    ResponsableId = table.Column<int>(type: "int", nullable: false),
                    Modulo = table.Column<string>(type: "nvarchar(32)", maxLength: 32, nullable: false),
                    RegistroId = table.Column<int>(type: "int", nullable: false),
                    Referencia = table.Column<string>(type: "nvarchar(160)", maxLength: 160, nullable: false),
                    Accion = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: false),
                    Motivo = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ActividadAdministrativa", x => x.Id);
                    table.CheckConstraint("CK_Actividad_Motivo", "[Accion] NOT IN (N'Bloqueo',N'Rechazada',N'Requiere correcciones') OR LEN(LTRIM(RTRIM([Motivo]))) > 0");
                    table.ForeignKey(
                        name: "FK_ActividadAdministrativa_AspNetUsers_ResponsableId",
                        column: x => x.ResponsableId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id");
                });

            migrationBuilder.CreateIndex(
                name: "IX_ActividadAdministrativa_Fecha",
                table: "ActividadAdministrativa",
                column: "Fecha");

            migrationBuilder.CreateIndex(
                name: "IX_ActividadAdministrativa_Modulo_RegistroId_Id",
                table: "ActividadAdministrativa",
                columns: new[] { "Modulo", "RegistroId", "Id" });

            migrationBuilder.CreateIndex(
                name: "IX_ActividadAdministrativa_ResponsableId",
                table: "ActividadAdministrativa",
                column: "ResponsableId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ActividadAdministrativa");
        }
    }
}
