"""
Aplica limpeza de enderecos na base-unificada.csv
Gera base-unificada + consulta-enderecos.xlsx
"""

from __future__ import annotations

import csv
from pathlib import Path

import openpyxl
from openpyxl.utils import get_column_letter

from endereco_utils import parse_address_field

ROOT = Path(__file__).resolve().parent.parent
INPUT_CSV = ROOT / "data" / "base-unificada.csv"
OUTPUT_CSV = ROOT / "data" / "base-unificada.csv"
OUTPUT_XLSX = ROOT / "data" / "base-unificada.xlsx"
CONSULTA_XLSX = ROOT / "data" / "consulta-enderecos.xlsx"
REPORT = ROOT / "data" / "relatorio-enderecos.txt"

BASE_COLUMNS = [
    "telefone_normalizado",
    "nome_pessoa",
    "endereco_limpo",
    "bairro",
    "cidade",
    "status",
    "score",
    "tem_entrega",
    "pronto_wpp",
    "fontes",
    "nome",
    "telefone_original",
    "tag_mchat",
    "observacao",
    "allows_messages",
    "opt_out",
]

FULL_COLUMNS = [
    "nome",
    "nome_pessoa",
    "telefone_original",
    "telefone_normalizado",
    "fontes",
    "tem_entrega",
    "tag_mchat",
    "pronto_wpp",
    "score",
    "status",
    "endereco",
    "endereco_limpo",
    "bairro",
    "cidade",
    "observacao",
    "allows_messages",
    "opt_out",
]


def write_sheet(wb, title: str, columns: list[str], rows: list[dict]) -> None:
    ws = wb.create_sheet(title=title)
    ws.append(columns)
    for row in rows:
        ws.append([row.get(col, "") for col in columns])
    for i in range(1, len(columns) + 1):
        ws.column_dimensions[get_column_letter(i)].width = 22


def main() -> None:
    with INPUT_CSV.open(encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))

    com_endereco = 0
    com_pessoa = 0
    so_endereco = 0
    samples = []

    for row in rows:
        raw = row.get("nome") or row.get("endereco") or ""
        if raw.startswith("original:"):
            raw = row.get("nome") or ""
        parsed = parse_address_field(raw)

        if parsed["nome_pessoa"]:
            com_pessoa += 1
        if parsed["endereco_limpo"]:
            com_endereco += 1
            if not parsed["nome_pessoa"]:
                so_endereco += 1

        row["nome_pessoa"] = parsed["nome_pessoa"]
        row["endereco_limpo"] = parsed["endereco_limpo"]
        row["bairro"] = parsed["bairro"]
        row["cidade"] = parsed["cidade"]

        if parsed["endereco_limpo"]:
            row["endereco"] = parsed["endereco_limpo"]

        if len(samples) < 20 and parsed["endereco_limpo"]:
            samples.append(
                f"  pessoa={parsed['nome_pessoa'] or '(vazio)'} | {parsed['endereco_limpo']}"
            )

    rows.sort(
        key=lambda r: (
            0 if r.get("endereco_limpo") else 1,
            -(int(r.get("score") or 0)),
            r.get("endereco_limpo", "").lower(),
        )
    )

    with OUTPUT_CSV.open("w", newline="", encoding="utf-8-sig") as f:
        writer = csv.DictWriter(f, fieldnames=FULL_COLUMNS, extrasaction="ignore")
        writer.writeheader()
        writer.writerows(rows)

    wb = openpyxl.Workbook()
    wb.remove(wb.active)
    write_sheet(wb, "Consulta Enderecos", BASE_COLUMNS, [r for r in rows if r.get("endereco_limpo")])
    write_sheet(
        wb,
        "So Rua Sem Pessoa",
        BASE_COLUMNS,
        [r for r in rows if r.get("endereco_limpo") and not r.get("nome_pessoa")],
    )
    write_sheet(
        wb,
        "Com Nome e Endereco",
        BASE_COLUMNS,
        [r for r in rows if r.get("endereco_limpo") and r.get("nome_pessoa")],
    )
    write_sheet(wb, "Base Completa", FULL_COLUMNS, rows)
    wb.save(CONSULTA_XLSX)

    wb_base = openpyxl.Workbook()
    ws = wb_base.active
    ws.title = "Base Unificada"
    ws.append(FULL_COLUMNS)
    for row in rows:
        ws.append([row.get(col, "") for col in FULL_COLUMNS])
    for i in range(1, len(FULL_COLUMNS) + 1):
        ws.column_dimensions[get_column_letter(i)].width = 20
    wb_base.save(OUTPUT_XLSX)

    report = [
        "RELATORIO ENDERECOS — LimeiraGas",
        f"Total contatos: {len(rows)}",
        f"Com endereco_limpo: {com_endereco}",
        f"So endereco (sem nome pessoa): {so_endereco}",
        f"Com nome_pessoa: {com_pessoa}",
        f"Sem logradouro: {len(rows) - com_endereco}",
        "",
        "ARQUIVO CONSULTA: data/consulta-enderecos.xlsx",
        "  Aba 1: Consulta Enderecos",
        "  Aba 2: So Rua Sem Pessoa",
        "  Aba 3: Com Nome e Endereco",
        "  Aba 4: Base Completa",
        "",
        "=== AMOSTRA ===",
        *samples,
    ]
    REPORT.write_text("\n".join(report), encoding="utf-8")

    print(f"OK: {OUTPUT_CSV}")
    print(f"OK: {OUTPUT_XLSX}")
    print(f"OK: {CONSULTA_XLSX}")
    print(f"Enderecos: {com_endereco} | So rua: {so_endereco} | Com pessoa: {com_pessoa}")


if __name__ == "__main__":
    main()
