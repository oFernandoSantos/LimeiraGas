"""Extrai endereco limpo e separa nome de pessoa — LimeiraGas / Colombo-PR."""

from __future__ import annotations

import re
import unicodedata

CIDADE_PADRAO = "Colombo-PR"

STREET_PATTERN = re.compile(
    r"(?i)\b("
    r"rua|ruas|rual|r\.|avenida|av\.|av\s|travessa|tv\.|trav\.|alameda|al\.|"
    r"rodovia|rod\.|estrada|est\.|praça|praca|ladeira|conjunto|"
    r"chácara|chacara|sítio|sitio|via|beco|vicinal|servidão|servidao|"
    r"passagem|quadra|loteamento|vila|br\s*\d{2,3}"
    r")\b"
)

HAS_HOUSE_NUMBER = re.compile(r"\b\d{1,5}[a-zA-Z]?\b")

SAINT_STREET_PREFIX = re.compile(
    r"(?i)^(sao|são|santa|santo|dom|vereador|presidente|deputado|padre|frei)\b"
)

PERSON_NAME_PATTERN = re.compile(
    r"^[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'\-\s]{1,40}$"
)

TRAILING_NUMBER = re.compile(r"(?i)(?:,\s*|\s+|n\s*º?\s*)(\d{1,5})\s*(?:,.*)?$")

NOISE_PHRASES = [
    r"(?i)entrega\s+um\s+g[aá]s\s+aqui\s+na\s+",
    r"(?i)entrega\s+",
    r"(?i)quer\s+\d+\s+",
    r"(?i)quer\s+frete\s*",
    r"(?i)motoboy\s+gas\s*",
    r"(?i)express\s*",
]

BAIRROS_COLOMBO = [
    "sao gabriel",
    "são gabriel",
    "guarani",
    "monza",
    "campo pequeno",
    "arruda",
    "santa terezinha",
    "maracana",
    "maracanã",
    "centro",
    "guaraituba",
    "roca grande",
    "roça grande",
    "embu",
    "colonia faria",
    "colônia faria",
    "santa gemma",
    "santa gema",
    "fatima",
    "fátima",
    "canguiri",
    "palmital",
    "rio verde",
    "nossa senhora do rosario",
    "nossa senhora do rosário",
    "sao dimas",
    "são dimas",
    "guara",
    "jardim das gracas",
    "jardim das graças",
]

LEADING_NOISE = re.compile(
    r"^(?:"
    r"[\+\*\$\.\&\'\_\-\<\>\|\\]+|\s|"
    r"\d{1,2}/\d{1,2}(?:/\d{1,2})?\s*|"
    r"\d+\s*\$|\d+/\d+\s*\$?|"
    r"(?:taxa|tx)\s*\d+\s*|"
    r"nc\s*|"
    r"\+\s*\d+\$?\s*"
    r")+",
    re.IGNORECASE,
)

EMOJI_PATTERN = re.compile(
    "["
    "\U0001F300-\U0001FAFF"
    "\U00002700-\U000027BF"
    "\U0001F600-\U0001F64F"
    "]+",
    flags=re.UNICODE,
)


def strip_accents(text: str) -> str:
    normalized = unicodedata.normalize("NFKD", text)
    return "".join(ch for ch in normalized if not unicodedata.combining(ch))


def clean_spaces(text: str) -> str:
    return re.sub(r"\s+", " ", text or "").strip(" ,;-.")


def remove_noise_prefix(text: str) -> str:
    current = text
    for _ in range(8):
        updated = LEADING_NOISE.sub("", current).strip()
        if updated == current:
            break
        current = updated
    return current


def remove_phrases(text: str) -> str:
    result = text
    for pattern in NOISE_PHRASES:
        result = re.sub(pattern, "", result)
    return clean_spaces(result)


def find_street_start(text: str) -> int | None:
    match = STREET_PATTERN.search(text)
    return match.start() if match else None


def looks_like_person_name(text: str) -> bool:
    person = clean_spaces(text)
    if not person or len(person) < 3:
        return False
    if re.search(r"\d", person):
        return False
    if SAINT_STREET_PREFIX.match(person):
        return False
    if find_street_start(person) is not None:
        return False
    words = person.split()
    if len(words) > 4:
        return False
    if len(words) == 1 and len(person) <= 3:
        return False
    if re.fullmatch(r"[\w\.@]{6,}", person):
        return False
    return bool(PERSON_NAME_PATTERN.match(person))


def is_implicit_street_address(text: str) -> bool:
    """Endereco sem 'rua/av' mas com numero — ex: Socrates 24 Pega, Yara 98."""
    text = clean_spaces(text)
    if not text or find_street_start(text) is not None:
        return False
    if not HAS_HOUSE_NUMBER.search(text):
        return False
    if SAINT_STREET_PREFIX.match(text):
        return True
    words = text.split()
    if len(words) == 2 and re.fullmatch(r"\d{1,5}[a-zA-Z]?", words[1]):
        return True
    if 2 <= len(words) <= 8:
        for word in words:
            if re.fullmatch(r"\d{1,5}[a-zA-Z]?", word):
                return True
    return False


def format_implicit_address(text: str) -> str:
    text = clean_spaces(remove_phrases(remove_noise_prefix(text)))
    if not text:
        return ""
    if find_street_start(text) is not None:
        body = text
    else:
        body = f"Rua {text}"
    return normalize_colombo_suffix(body)


def extract_person_name(text: str, street_start: int) -> str:
    person = clean_spaces(text[:street_start])
    person = remove_noise_prefix(person)
    person = EMOJI_PATTERN.sub("", person)
    person = re.sub(r"^[\-\:\|<>]+|[\-\:\|<>]+$", "", person).strip()
    person = re.sub(r"\s*-\s*$", "", person).strip()

    if not looks_like_person_name(person):
        return ""

    return person


def extract_neighborhood(address: str) -> str:
    lowered = strip_accents(address).lower()
    for bairro in BAIRROS_COLOMBO:
        if strip_accents(bairro).lower() in lowered:
            return bairro.title().replace("Sao ", "São ").replace("Roca ", "Roça ")
    return ""


def normalize_colombo_suffix(address: str) -> str:
    addr = clean_spaces(address)
    if not addr:
        return ""

    # Remove cidade apenas no final (nao "Avenida Colombo 505")
    addr = re.sub(
        r"(?i)(?:,\s*|\s+)(?:colombo\s*(?:-\s*pr)?)(?:\s*,?\s*\d{5}[-\d]*)?(?:\s*,?\s*brasil)?\s*$",
        "",
        addr,
    )
    addr = clean_spaces(addr)

    bairro = extract_neighborhood(address)
    parts = [addr]
    if bairro and strip_accents(bairro).lower() not in strip_accents(addr).lower():
        parts.append(bairro)
    parts.append(CIDADE_PADRAO)
    return ", ".join(clean_spaces(p) for p in parts if p)


def fix_street_typos(text: str) -> str:
    text = re.sub(r"(?i)\bruas\b", "Rua", text)
    text = re.sub(r"(?i)\brual\b", "Rua", text)
    return text


def fallback_address_split(text: str) -> tuple[str, str]:
    """Quando nao ha 'rua/av', tenta separar nome de endereco pelo numero final."""
    if SAINT_STREET_PREFIX.match(text):
        return "", f"Rua {text}"

    if is_implicit_street_address(text):
        return "", f"Rua {text}"

    if not TRAILING_NUMBER.search(text):
        return "", ""

    words = text.split()
    if len(words) < 4:
        return "", ""

    for name_words in (2, 1):
        person = " ".join(words[:name_words])
        rest = " ".join(words[name_words:]).strip(" ,-")
        if not looks_like_person_name(person):
            continue
        if len(rest.split()) < 2:
            continue
        if not TRAILING_NUMBER.search(rest):
            continue
        address = rest if STREET_PATTERN.search(rest) else f"Rua {rest}"
        return person, address

    return "", ""


def split_on_dash(text: str) -> tuple[str, str]:
    if " - " not in text:
        return "", text
    left, right = text.split(" - ", 1)
    left = clean_spaces(remove_noise_prefix(left))
    right = clean_spaces(right)
    has_number = bool(TRAILING_NUMBER.search(right) or re.search(r"\b\d{1,5}\b", right))
    if left and right and (find_street_start(right) is not None or has_number):
        return left, right
    return "", text


def parse_address_field(raw: str) -> dict[str, str]:
    text = clean_spaces(raw)
    if not text:
        return {
            "nome_pessoa": "",
            "endereco_limpo": "",
            "bairro": "",
            "cidade": "",
            "texto_original": "",
        }

    text = fix_street_typos(text)
    text = EMOJI_PATTERN.sub(" ", text)
    text = clean_spaces(remove_noise_prefix(text))

    dash_person, text = split_on_dash(text)
    street_start = find_street_start(text)

    if street_start is None:
        person, address = fallback_address_split(text)
        if not address and dash_person and looks_like_person_name(dash_person):
            person, address = dash_person, text
            if TRAILING_NUMBER.search(address) or re.search(r"\b\d{1,5}\b", address):
                address = f"Rua {address}" if find_street_start(address) is None else address

        if not address and is_implicit_street_address(text):
            person, address = "", f"Rua {text}"

        if address:
            street_start = find_street_start(address)
            if street_start is None and TRAILING_NUMBER.search(address):
                address = f"Rua {address}"
                street_start = 0
            if street_start is None and address.lower().startswith("rua "):
                street_start = 0
            if street_start is not None:
                text = address or text
                parsed_person = person or dash_person
                address_body = clean_spaces(text[street_start:] if street_start else text)
                address_body = remove_noise_prefix(address_body)
                address_body = remove_phrases(address_body)
                bairro = extract_neighborhood(address_body)
                endereco_limpo = normalize_colombo_suffix(address_body)
                return {
                    "nome_pessoa": parsed_person,
                    "endereco_limpo": endereco_limpo,
                    "bairro": bairro,
                    "cidade": CIDADE_PADRAO if endereco_limpo else "",
                    "texto_original": raw,
                }

        person = remove_noise_prefix(text)
        person = EMOJI_PATTERN.sub("", person).strip()
        if is_implicit_street_address(text):
            endereco_limpo = format_implicit_address(text)
            return {
                "nome_pessoa": "",
                "endereco_limpo": endereco_limpo,
                "bairro": extract_neighborhood(text),
                "cidade": CIDADE_PADRAO if endereco_limpo else "",
                "texto_original": raw,
            }
        if looks_like_person_name(person):
            nome_pessoa = person
        else:
            nome_pessoa = ""
        return {
            "nome_pessoa": nome_pessoa,
            "endereco_limpo": "",
            "bairro": "",
            "cidade": "",
            "texto_original": raw,
        }

    person = extract_person_name(text, street_start) or dash_person
    address = clean_spaces(text[street_start:])
    address = remove_noise_prefix(address)
    address = remove_phrases(address)
    address = clean_spaces(address)

    bairro = extract_neighborhood(address)
    endereco_limpo = normalize_colombo_suffix(address)

    return {
        "nome_pessoa": person,
        "endereco_limpo": endereco_limpo,
        "bairro": bairro,
        "cidade": CIDADE_PADRAO if endereco_limpo else "",
        "texto_original": raw,
    }
