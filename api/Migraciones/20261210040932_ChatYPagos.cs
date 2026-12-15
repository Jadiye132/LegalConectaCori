using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LegalConecta.Migraciones
{
    /// <inheritdoc />
    public partial class ChatYPagos : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Mensaje_CasoId",
                table: "Mensaje");

            migrationBuilder.AddColumn<int>(
                name: "ArchivoId",
                table: "Mensaje",
                type: "int",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "ArchivoSala",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CasoId = table.Column<int>(type: "int", nullable: false),
                    Nombre = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    Mime = table.Column<string>(type: "nvarchar(60)", maxLength: 60, nullable: false),
                    Datos = table.Column<byte[]>(type: "varbinary(max)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ArchivoSala", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ArchivoSala_Casos_CasoId",
                        column: x => x.CasoId,
                        principalTable: "Casos",
                        principalColumn: "Id");
                });

            migrationBuilder.CreateTable(
                name: "Cuotas",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CasoId = table.Column<int>(type: "int", nullable: false),
                    Orden = table.Column<int>(type: "int", nullable: false),
                    Concepto = table.Column<string>(type: "nvarchar(90)", maxLength: 90, nullable: false),
                    Importe = table.Column<decimal>(type: "decimal(12,2)", precision: 12, scale: 2, nullable: false),
                    QrId = table.Column<int>(type: "int", nullable: false),
                    ReciboId = table.Column<int>(type: "int", nullable: true),
                    Enviada = table.Column<DateTime>(type: "datetime2", nullable: true),
                    Confirmada = table.Column<DateTime>(type: "datetime2", nullable: true),
                    Observacion = table.Column<string>(type: "nvarchar(250)", maxLength: 250, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Cuotas", x => x.Id);
                    table.CheckConstraint("CK_Cuota_Importe", "[Importe] > 0 AND [Orden] BETWEEN 1 AND 12");
                    table.CheckConstraint("CK_Cuota_Recibo", "([Enviada] IS NULL AND [ReciboId] IS NULL AND [Confirmada] IS NULL) OR ([Enviada] IS NOT NULL AND [ReciboId] IS NOT NULL)");
                    table.ForeignKey(
                        name: "FK_Cuotas_ArchivoSala_QrId",
                        column: x => x.QrId,
                        principalTable: "ArchivoSala",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_Cuotas_ArchivoSala_ReciboId",
                        column: x => x.ReciboId,
                        principalTable: "ArchivoSala",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_Cuotas_Casos_CasoId",
                        column: x => x.CasoId,
                        principalTable: "Casos",
                        principalColumn: "Id");
                });

            migrationBuilder.CreateIndex(
                name: "IX_Mensaje_ArchivoId",
                table: "Mensaje",
                column: "ArchivoId");

            migrationBuilder.CreateIndex(
                name: "IX_Mensaje_CasoId_Id",
                table: "Mensaje",
                columns: new[] { "CasoId", "Id" });

            migrationBuilder.CreateIndex(
                name: "IX_ArchivoSala_CasoId",
                table: "ArchivoSala",
                column: "CasoId");

            migrationBuilder.CreateIndex(
                name: "IX_Cuotas_CasoId_Orden",
                table: "Cuotas",
                columns: new[] { "CasoId", "Orden" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Cuotas_QrId",
                table: "Cuotas",
                column: "QrId");

            migrationBuilder.CreateIndex(
                name: "IX_Cuotas_ReciboId",
                table: "Cuotas",
                column: "ReciboId");

            migrationBuilder.AddForeignKey(
                name: "FK_Mensaje_ArchivoSala_ArchivoId",
                table: "Mensaje",
                column: "ArchivoId",
                principalTable: "ArchivoSala",
                principalColumn: "Id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Mensaje_ArchivoSala_ArchivoId",
                table: "Mensaje");

            migrationBuilder.DropTable(
                name: "Cuotas");

            migrationBuilder.DropTable(
                name: "ArchivoSala");

            migrationBuilder.DropIndex(
                name: "IX_Mensaje_ArchivoId",
                table: "Mensaje");

            migrationBuilder.DropIndex(
                name: "IX_Mensaje_CasoId_Id",
                table: "Mensaje");

            migrationBuilder.DropColumn(
                name: "ArchivoId",
                table: "Mensaje");

            migrationBuilder.CreateIndex(
                name: "IX_Mensaje_CasoId",
                table: "Mensaje",
                column: "CasoId");
        }
    }
}
