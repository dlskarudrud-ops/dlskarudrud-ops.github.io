"""Package the white PDFs and editable white presentations for the home page."""

from pathlib import Path
from tempfile import NamedTemporaryFile
from zipfile import ZIP_DEFLATED, ZipFile


ROOT = Path(__file__).resolve().parents[1]
DOCUMENT_TITLES = {
    "resume.pdf": "이력서",
    "career.pdf": "세부 경력_경력 기술서",
    "project-taimanin-squad.pdf": "세부 경력_Project_Taimanin Squad 시스템 & 전투 설계",
    "fire-vow.pdf": "세부 경력_Fire Vow - Dark Fantasy 1인 개발",
    "unreleased-project.pdf": "세부 경력_미공개 프로젝트 기획",
    "postmortem.pdf": "세부 경력_포스트모템",
    "tower.pdf": "실무_타워 시스템 기획서",
    "tower-ui.pdf": "실무_타워 UI",
    "combat-module-table.pdf": "실무_전투 모듈 테이블",
    "combat-presentation.pdf": "실무_캐릭터 연출",
    "combat-presentation.pptx": "실무_캐릭터 연출",
    "turn-limit-damage-measure.pdf": "실무_턴 제한 피해 측정 콘텐츠",
}


def main() -> None:
    pdfs = sorted((ROOT / "pdf" / "light").glob("*.pdf"))
    pptx_dir = ROOT / "pptx"
    presentations = sorted((pptx_dir / "light").glob("*.pptx"))
    original_presentations = {path.name for path in pptx_dir.glob("*.pptx")}
    if not pdfs or not presentations or {path.name for path in presentations} != original_presentations:
        raise SystemExit("Build the white PDFs and a white copy of every presentation before packaging.")

    documents = {path.name: path for path in [*pdfs, *presentations]}
    unexpected = sorted(documents.keys() - DOCUMENT_TITLES.keys())
    missing = sorted(DOCUMENT_TITLES.keys() - documents.keys())
    if missing or unexpected:
        raise SystemExit(f"Check the archive list. Missing: {missing}. Unexpected: {unexpected}.")

    output = ROOT / "downloads" / "portfolio-white.zip"
    output.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(dir=output.parent, suffix=".zip", delete=False) as stream:
        temporary = Path(stream.name)
    try:
        with ZipFile(temporary, "w", compression=ZIP_DEFLATED) as archive:
            for number, (filename, title) in enumerate(DOCUMENT_TITLES.items(), start=1):
                path = documents[filename]
                archive.write(path, f"{number}_{title}{path.suffix}")
        temporary.replace(output)
    finally:
        temporary.unlink(missing_ok=True)
    print(f"{output} ({len(pdfs)} PDFs, {len(presentations)} PPTX)")


if __name__ == "__main__":
    main()
