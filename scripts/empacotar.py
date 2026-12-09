#!/usr/bin/env python3
"""Gera um .zip por skill em dist/, pronto para subir no claude.ai (Settings > Capabilities > Skills).

Uso:
  python scripts/empacotar.py                # todas as skills
  python scripts/empacotar.py free-voice     # só as skills com esses nomes

Toda pasta dentro de modelos/<categoria>/ que tem um SKILL.md é uma skill.
Cada zip tem a pasta da skill na raiz (ex.: cartoon-short/SKILL.md).
Arquivos pessoais e segredos nunca entram (veja EXCLUIR).
"""
import fnmatch
import pathlib
import sys
import zipfile

RAIZ = pathlib.Path(__file__).resolve().parent.parent
MODELOS = RAIZ / "modelos"
DIST = RAIZ / "dist"

# Nunca empacotar: segredos e arquivos gerados no uso
EXCLUIR = [
    "key.txt", "*key.txt", "*.key", ".env", ".env.*",
    "usage.json", "voices.json", "voices.html", "config.json",
    "__pycache__", "*.pyc", ".DS_Store", "Thumbs.db", "node_modules",
]


def excluido(caminho: pathlib.Path) -> bool:
    return any(fnmatch.fnmatch(parte, padrao) for parte in caminho.parts for padrao in EXCLUIR)


def skills():
    for skill_md in sorted(MODELOS.glob("*/*/SKILL.md")):
        yield skill_md.parent


def empacotar(pasta: pathlib.Path) -> pathlib.Path:
    DIST.mkdir(exist_ok=True)
    destino = DIST / f"{pasta.name}.zip"
    arquivos = [p for p in sorted(pasta.rglob("*")) if p.is_file() and not excluido(p.relative_to(pasta))]
    with zipfile.ZipFile(destino, "w", zipfile.ZIP_DEFLATED) as z:
        for p in arquivos:
            z.write(p, pathlib.Path(pasta.name) / p.relative_to(pasta))
    print(f"{destino.relative_to(RAIZ)}  ({len(arquivos)} arquivos, {destino.stat().st_size // 1024} KB)")
    return destino


def main():
    filtro = set(sys.argv[1:])
    encontradas = [s for s in skills() if not filtro or s.name in filtro]
    if not encontradas:
        sys.exit(f"Nenhuma skill encontrada{' para ' + ', '.join(filtro) if filtro else ''}.")
    for pasta in encontradas:
        empacotar(pasta)


if __name__ == "__main__":
    main()
