"""Package the white PDFs and editable white presentations for the home page."""

from pathlib import Path
from tempfile import NamedTemporaryFile
from zipfile import ZIP_DEFLATED, ZipFile


ROOT = Path(__file__).resolve().parents[1]


def main() -> None:
    pdfs = sorted((ROOT / "pdf" / "light").glob("*.pdf"))
    pptx_dir = ROOT / "pptx"
    presentations = sorted((pptx_dir / "light").glob("*.pptx"))
    original_presentations = {path.name for path in pptx_dir.glob("*.pptx")}
    if not pdfs or not presentations or {path.name for path in presentations} != original_presentations:
        raise SystemExit("Build the white PDFs and a white copy of every presentation before packaging.")

    output = ROOT / "downloads" / "portfolio-white.zip"
    output.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(dir=output.parent, suffix=".zip", delete=False) as stream:
        temporary = Path(stream.name)
    try:
        with ZipFile(temporary, "w", compression=ZIP_DEFLATED) as archive:
            for path in [*pdfs, *presentations]:
                archive.write(path, path.name)
        temporary.replace(output)
    finally:
        temporary.unlink(missing_ok=True)
    print(f"{output} ({len(pdfs)} PDFs, {len(presentations)} PPTX)")


if __name__ == "__main__":
    main()
