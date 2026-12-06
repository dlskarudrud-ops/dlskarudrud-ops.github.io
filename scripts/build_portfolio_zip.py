"""Package the white PDFs and editable white presentations for the home page."""

from pathlib import Path
from tempfile import NamedTemporaryFile
from zipfile import ZIP_DEFLATED, ZipFile


ROOT = Path(__file__).resolve().parents[1]
DOCUMENT_TITLES = {
    "career": "경력 기술서",
    "combat-module-table": "전투 모듈 테이블",
    "combat-presentation": "캐릭터 연출",
    "fire-vow": "파이어 바우 다크 판타지 1인 개발",
    "postmortem": "포스트모템",
    "project-taimanin-squad": "대마인 스쿼드 시스템 & 전투 설계",
    "resume": "이력서",
    "tower": "타워 시스템 기획서",
    "tower-ui": "타워 UI",
    "turn-limit-damage-measure": "턴 제한 피해 측정 콘텐츠",
    "unreleased-project": "미공개 프로젝트 기획",
}


def main() -> None:
    pdfs = sorted((ROOT / "pdf" / "light").glob("*.pdf"))
    pptx_dir = ROOT / "pptx"
    presentations = sorted((pptx_dir / "light").glob("*.pptx"))
    original_presentations = {path.name for path in pptx_dir.glob("*.pptx")}
    if not pdfs or not presentations or {path.name for path in presentations} != original_presentations:
        raise SystemExit("Build the white PDFs and a white copy of every presentation before packaging.")

    documents = [*pdfs, *presentations]
    missing_titles = sorted({path.stem for path in documents} - DOCUMENT_TITLES.keys())
    if missing_titles:
        raise SystemExit(f"Add Korean document titles for: {', '.join(missing_titles)}")

    output = ROOT / "downloads" / "portfolio-white.zip"
    output.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(dir=output.parent, suffix=".zip", delete=False) as stream:
        temporary = Path(stream.name)
    try:
        with ZipFile(temporary, "w", compression=ZIP_DEFLATED) as archive:
            for path in documents:
                archive.write(path, DOCUMENT_TITLES[path.stem] + path.suffix)
        temporary.replace(output)
    finally:
        temporary.unlink(missing_ok=True)
    print(f"{output} ({len(pdfs)} PDFs, {len(presentations)} PPTX)")


if __name__ == "__main__":
    main()
