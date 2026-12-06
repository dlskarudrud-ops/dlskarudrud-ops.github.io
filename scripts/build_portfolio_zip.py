"""Package the white portfolio PDFs for the home page."""

from pathlib import Path
from tempfile import NamedTemporaryFile
from zipfile import ZIP_DEFLATED, ZipFile


ROOT = Path(__file__).resolve().parents[1]
DOCUMENT_TITLES = {
    "resume.pdf": "이남경_이력서",
    "career.pdf": "이남경_경력 기술서",
    "project-taimanin-squad.pdf": "프로젝트_Project Taimanin Squad 시스템 & 전투 설계",
    "fire-vow.pdf": "프로젝트_Fire Vow - Dark Fantasy 1인 개발",
    "tower.pdf": "실무 기획서_타워 시스템 & UI 기획서",
    "combat-module-table.pdf": "실무 기획서_전투 모듈 테이블",
    "turn-limit-damage-measure.pdf": "실무 기획서_턴 제한 피해 측정 콘텐츠",
    "combat-presentation.pdf": "실무 기획서_캐릭터 연출",
    "postmortem.pdf": "회고_포스트모템",
    "unreleased-project.pdf": "프로젝트_미공개 프로젝트 기획",
}


def main() -> None:
    documents = {path.name: path for path in (ROOT / "pdf" / "light").glob("*.pdf")}
    unexpected = sorted(documents.keys() - DOCUMENT_TITLES.keys())
    missing = sorted(DOCUMENT_TITLES.keys() - documents.keys())
    if missing or unexpected:
        raise SystemExit(f"Check the archive list. Missing: {missing}. Unexpected: {unexpected}.")

    output = ROOT / "downloads" / "이남경_기획 포트폴리오.zip"
    output.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(dir=output.parent, suffix=".zip", delete=False) as stream:
        temporary = Path(stream.name)
    try:
        with ZipFile(temporary, "w", compression=ZIP_DEFLATED) as archive:
            for number, (filename, title) in enumerate(DOCUMENT_TITLES.items(), start=1):
                path = documents[filename]
                archive.write(path, f"{number:02d}_{title}{path.suffix}")
        temporary.replace(output)
    finally:
        temporary.unlink(missing_ok=True)
    print(f"{output} ({len(documents)} PDFs)")


if __name__ == "__main__":
    main()
