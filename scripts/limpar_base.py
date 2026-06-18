"""
LimeiraGás — unifica e limpa as 4 abas da Planilha-Master-Lima.xlsx
Gera: data/base-unificada.csv + data/relatorio-limpeza.txt
"""

from __future__ import annotations

import csv
import re
from collections import defaultdict
from dataclasses import dataclass, field
from datetime import datetime
from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parent.parent
INPUT_XLSX = ROOT / "Planilha-Master-Lima.xlsx"
OUTPUT_CSV = ROOT / "data" / "base-unificada.csv"
OUTPUT_INVALID_CSV = ROOT / "data" / "contatos-invalidos.csv"
OUTPUT_REPORT = ROOT / "data" / "relatorio-limpeza.txt"

CSV_COLUMNS = [
    "nome",
    "telefone_original",
    "telefone_normalizado",
    "fontes",
    "tem_entrega",
    "tag_mchat",
    "pronto_wpp",
    "score",
    "status",
    "endereco",
    "observacao",
    "allows_messages",
    "opt_out",
]


@dataclass
class ContactRecord:
    nome: str = ""
    telefone_original: str = ""
    telefone_normalizado: str = ""
    fontes: set[str] = field(default_factory=set)
    tem_entrega: bool = False
    tag_mchat: str = ""
    pronto_wpp: bool = False
    score: int = 0
    status: str = "nao_classificado"
    endereco: str = ""
    observacao: str = ""
    allows_messages: bool = False
    opt_out: bool = False
    invalid_reason: str = ""

    def merge_notes(self, text: str) -> None:
        text = (text or "").strip()
        if not text:
            return
        if text in self.observacao:
            return
        self.observacao = f"{self.observacao}; {text}".strip("; ")


def digits_only(value) -> str:
    if value is None:
        return ""
    return re.sub(r"\D", "", str(value).strip())


def looks_like_address(name: str) -> bool:
    if not name:
        return False
    lowered = name.lower()
    markers = (
        "rua ",
        "r.",
        "r ",
        "av.",
        "avenida",
        "travessa",
        "alameda",
        "rodovia",
        "estrada",
        "ap ",
        "apto",
        "bloco",
        "colombo",
        " - ",
        ", ",
    )
    return any(marker in lowered for marker in markers) or bool(re.search(r"\d{2,}", name))


def normalize_phone(raw: str) -> tuple[str, str, bool]:
    """
    Retorna (telefone_normalizado, motivo_invalido, foi_corrigido_12_para_13)
    """
    phone = digits_only(raw)
    corrected = False

    if not phone:
        return "", "telefone_vazio", False

    for _ in range(4):
        before = phone

        # Zero de discagem local: 0 + DDD + numero
        if phone.startswith("0") and len(phone) >= 11:
            phone = phone[1:]
            corrected = True

        if len(phone) == 11 and not phone.startswith("55"):
            ddd, rest = phone[:2], phone[2:]
            if len(rest) == 9 and rest[0] == "9":
                phone = "55" + ddd + rest
                corrected = True
            elif len(rest) == 8:
                phone = "55" + ddd + "9" + rest
                corrected = True

        if len(phone) == 10 and not phone.startswith("55"):
            ddd, rest = phone[:2], phone[2:]
            if len(rest) == 8:
                phone = "55" + ddd + "9" + rest
                corrected = True

        if len(phone) == 12 and not phone.startswith("55"):
            ddd, rest = phone[:2], phone[2:]
            if len(rest) == 10 and len(rest) > 1 and rest[1] == "9":
                rest = rest[1:]
            if len(rest) == 8:
                rest = "9" + rest
            if len(rest) == 9 and rest[0] == "9":
                phone = "55" + ddd + rest
                corrected = True

        if len(phone) == 12 and phone.startswith("55"):
            ddd, rest = phone[2:4], phone[4:]
            if len(rest) == 8:
                phone = "55" + ddd + "9" + rest
                corrected = True

        if len(phone) == 13 and phone.startswith("45"):
            phone = "55" + phone[2:]
            corrected = True

        if phone == before:
            break

    if len(phone) == 13 and phone.startswith("55"):
        mobile = phone[4]
        if mobile == "9":
            return phone, "", corrected
        return phone, "sem_nono_digito", corrected

    return phone, f"formato_invalido_{len(phone)}", corrected


def is_valid_normalized(phone: str) -> bool:
    return len(phone) == 13 and phone.startswith("55") and phone[4] == "9"


def score_for_source(source: str) -> tuple[int, str]:
    mapping = {
        "contato_13_digitos": (15, "cliente_confirmado"),
        "enviar_mensagem": (12, "cliente_provavel"),
        "contatos_nome_rua": (8, "cliente_provavel"),
        "contatos": (0, "nao_classificado"),
    }
    return mapping.get(source, (0, "nao_classificado"))


def apply_source(record: ContactRecord, source: str, row: tuple) -> None:
    base_score, base_status = score_for_source(source)
    record.fontes.add(source)
    record.score = max(record.score, base_score)

    if record.status == "nao_classificado" or base_score > 0:
        if base_score >= record.score:
            record.status = base_status

    if source == "contato_13_digitos":
        record.pronto_wpp = True
        record.tem_entrega = True
        campaign = row[6] if len(row) > 6 else ""
        if campaign:
            record.merge_notes(f"campanha: {campaign}")

    if source == "enviar_mensagem":
        record.tag_mchat = "enviar_mensagem"
        etiqueta = row[4] if len(row) > 4 else ""
        if etiqueta:
            record.tag_mchat = str(etiqueta).strip() or record.tag_mchat

    if source == "contatos_nome_rua":
        record.tem_entrega = True

    if source == "contatos":
        obs = row[3] if len(row) > 3 else ""
        tags = row[4] if len(row) > 4 else ""
        if obs:
            record.merge_notes(str(obs))
        if tags:
            record.merge_notes(f"etiquetas: {tags}")


def load_sheet_rows(wb, sheet_name: str) -> list[tuple]:
    ws = wb[sheet_name]
    rows = list(ws.iter_rows(values_only=True))
    return rows[1:] if rows else []


def build_records(wb) -> tuple[dict[str, ContactRecord], dict[str, ContactRecord], dict]:
    valid: dict[str, ContactRecord] = {}
    invalid: dict[str, ContactRecord] = {}
    stats = defaultdict(int)

    sheet_map = {
        "Contato 13 digitos": "contato_13_digitos",
        "enviar mensagem": "enviar_mensagem",
        "Contatos nome rua": "contatos_nome_rua",
        "Contatos": "contatos",
    }

    for sheet_name, source_key in sheet_map.items():
        for row in load_sheet_rows(wb, sheet_name):
            stats[f"rows_{source_key}"] += 1

            name = str(row[0]).strip() if row and row[0] is not None else ""
            raw_phone = row[1] if len(row) > 1 else ""
            raw_phone_str = str(raw_phone).strip() if raw_phone is not None else ""

            if not name and not raw_phone_str:
                stats["rows_vazias"] += 1
                continue

            normalized, invalid_reason, corrected = normalize_phone(raw_phone_str)
            if normalized and not is_valid_normalized(normalized):
                invalid_reason = invalid_reason or f"formato_invalido_{len(normalized)}"
                normalized = ""

            dedup_key = normalized or f"invalid:{source_key}:{name}:{raw_phone_str}"

            bucket = valid if normalized else invalid
            if dedup_key not in bucket:
                bucket[dedup_key] = ContactRecord()

            record = bucket[dedup_key]
            if name and (not record.nome or len(name) > len(record.nome)):
                record.nome = name
            if raw_phone_str and not record.telefone_original:
                record.telefone_original = raw_phone_str
            if normalized:
                record.telefone_normalizado = normalized
            else:
                record.invalid_reason = invalid_reason or "telefone_invalido"

            apply_source(record, source_key, row)
            stats[f"loaded_{source_key}"] += 1

            if corrected:
                stats["corrigidos_12_para_13"] += 1

            if looks_like_address(name):
                if not record.endereco:
                    record.endereco = name
                record.score += 5
                if record.status == "nao_classificado" and record.score >= 5:
                    record.status = "cliente_provavel"

    # merge invalid into report only; valid dedup final pass
    merged: dict[str, ContactRecord] = {}
    duplicates = 0

    for key, record in valid.items():
        phone = record.telefone_normalizado
        if phone not in merged:
            merged[phone] = record
            continue

        duplicates += 1
        target = merged[phone]
        target.fontes.update(record.fontes)
        target.score = max(target.score, record.score)
        target.tem_entrega = target.tem_entrega or record.tem_entrega
        target.pronto_wpp = target.pronto_wpp or record.pronto_wpp
        target.tag_mchat = target.tag_mchat or record.tag_mchat
        if record.endereco and not target.endereco:
            target.endereco = record.endereco
        if record.nome and (not target.nome or len(record.nome) > len(target.nome)):
            target.nome = record.nome
        target.merge_notes(record.observacao)

        status_rank = {
            "cliente_confirmado": 4,
            "cliente_provavel": 3,
            "nao_classificado": 2,
            "numero_invalido": 1,
        }
        if status_rank.get(record.status, 0) > status_rank.get(target.status, 0):
            target.status = record.status

    stats["duplicados_mesclados"] = duplicates
    stats["total_validos"] = len(merged)
    stats["total_invalidos"] = len(invalid)

    return merged, invalid, stats


def write_csv(path: Path, records: dict[str, ContactRecord], include_invalid: bool = False) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="", encoding="utf-8-sig") as f:
        writer = csv.DictWriter(f, fieldnames=CSV_COLUMNS + (["motivo_invalido"] if include_invalid else []))
        writer.writeheader()
        for record in sorted(records.values(), key=lambda r: (-r.score, r.nome.lower())):
            row = {
                "nome": record.nome,
                "telefone_original": record.telefone_original,
                "telefone_normalizado": record.telefone_normalizado,
                "fontes": "|".join(sorted(record.fontes)),
                "tem_entrega": "sim" if record.tem_entrega else "nao",
                "tag_mchat": record.tag_mchat,
                "pronto_wpp": "sim" if record.pronto_wpp else "nao",
                "score": record.score,
                "status": record.status,
                "endereco": record.endereco,
                "observacao": record.observacao,
                "allows_messages": "sim" if record.allows_messages else "nao",
                "opt_out": "sim" if record.opt_out else "nao",
            }
            if include_invalid:
                row["motivo_invalido"] = record.invalid_reason
            writer.writerow(row)


def write_report(path: Path, stats: dict, valid: dict[str, ContactRecord]) -> None:
    status_counts = defaultdict(int)
    source_counts = defaultdict(int)
    pronto = 0
    entrega = 0

    for record in valid.values():
        status_counts[record.status] += 1
        if record.pronto_wpp:
            pronto += 1
        if record.tem_entrega:
            entrega += 1
        for source in record.fontes:
            source_counts[source] += 1

    lines = [
        "RELATORIO DE LIMPEZA — LimeiraGas",
        f"Gerado em: {datetime.now().strftime('%d/%m/%Y %H:%M')}",
        f"Arquivo origem: {INPUT_XLSX.name}",
        "",
        "=== RESUMO ===",
        f"Contatos validos unicos: {stats.get('total_validos', 0)}",
        f"Contatos invalidos: {stats.get('total_invalidos', 0)}",
        f"Duplicados mesclados: {stats.get('duplicados_mesclados', 0)}",
        f"Telefones corrigidos 12->13 digitos: {stats.get('corrigidos_12_para_13', 0)}",
        f"Linhas vazias ignoradas: {stats.get('rows_vazias', 0)}",
        "",
        "=== POR STATUS ===",
    ]

    for status, count in sorted(status_counts.items(), key=lambda x: -x[1]):
        lines.append(f"  {status}: {count}")

    lines.extend(["", "=== POR FONTE (pode repetir contato) ==="])
    for source, count in sorted(source_counts.items(), key=lambda x: -x[1]):
        lines.append(f"  {source}: {count}")

    lines.extend(
        [
            "",
            "=== FLAGS ===",
            f"  com_entrega: {entrega}",
            f"  pronto_wpp: {pronto}",
            "",
            "=== AMOSTRA TOP 10 SCORE ===",
        ]
    )

    for record in sorted(valid.values(), key=lambda r: -r.score)[:10]:
        lines.append(
            f"  score={record.score} | {record.nome[:50]} | {record.telefone_normalizado} | {record.status} | {','.join(sorted(record.fontes))}"
        )

    lines.extend(
        [
            "",
            "=== PROXIMO PASSO ===",
            "1. Abrir data/base-unificada.csv no Excel",
            "2. Conferir 20-30 linhas aleatorias",
            "3. Ver contatos-invalidos.csv se houver telefones estranhos",
            "4. Quando aprovar, seguir para CRM local (Passo 6)",
            "",
            "IMPORTANTE: allows_messages = nao para todos. So marcar sim com opt-in real.",
        ]
    )

    path.write_text("\n".join(lines), encoding="utf-8")


def main() -> None:
    if not INPUT_XLSX.exists():
        raise FileNotFoundError(f"Planilha nao encontrada: {INPUT_XLSX}")

    wb = openpyxl.load_workbook(INPUT_XLSX, read_only=True, data_only=True)
    valid, invalid, stats = build_records(wb)
    wb.close()

    write_csv(OUTPUT_CSV, valid)
    write_csv(OUTPUT_INVALID_CSV, invalid, include_invalid=True)
    write_report(OUTPUT_REPORT, stats, valid)

    print(f"OK: {OUTPUT_CSV}")
    print(f"OK: {OUTPUT_INVALID_CSV}")
    print(f"OK: {OUTPUT_REPORT}")
    print(f"Validos: {stats.get('total_validos', 0)} | Invalidos: {stats.get('total_invalidos', 0)}")


if __name__ == "__main__":
    main()
