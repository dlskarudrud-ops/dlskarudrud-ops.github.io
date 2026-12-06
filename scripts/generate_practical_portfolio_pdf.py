from __future__ import annotations

import argparse
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.colors import HexColor
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas
from reportlab.platypus import Paragraph, Table, TableStyle


PAGE_W = 960
PAGE_H = 540
MARGIN_X = 56
CONTENT_W = PAGE_W - MARGIN_X * 2
SQUAD_IMAGE = Path(__file__).resolve().parents[1] / "assets" / "images" / "tower-ui-original-squad.png"
COMBAT_PHANTOM_IMAGE = Path(__file__).resolve().parents[1] / "assets" / "images" / "combat-presentation-phantom-sword-v2.png"
COMBAT_STATE_IMAGE = Path(__file__).resolve().parents[1] / "assets" / "images" / "combat-presentation-state-v3.png"
COMBAT_STATUS_IMAGE = Path(__file__).resolve().parents[1] / "assets" / "images" / "combat-presentation-status-effect-v2.png"
TOWER_UI_BACKGROUND = Path(__file__).resolve().parents[1] / "assets" / "images" / "tower-ui-background-v1.png"
TOWER_UI_SPEC_IMAGES = TOWER_UI_BACKGROUND.parent / "tower-ui-spec"

BG = HexColor("#F5F2EC")
SURFACE = HexColor("#FFFCF7")
PALE = HexColor("#EDE8DF")
PALE_2 = HexColor("#E3DBCF")
INK = HexColor("#24211E")
MUTED = HexColor("#675F55")
BLUE = HexColor("#8F5F20")
BLUE_DARK = HexColor("#79511F")
BORDER = HexColor("#C8BFB2")
WARN = HexColor("#8D4A3F")
WARN_BG = HexColor("#F3E7E2")

FONT_REG = "Malgun"
FONT_BOLD = "MalgunBold"


def jpeg_reader(path: Path, quality: int = 85) -> ImageReader:
    """Embed images as JPEG (DCT passthrough) instead of lossless PNG — keeps the PDF small."""
    import io
    from PIL import Image as PILImage

    pil = PILImage.open(str(path)).convert("RGB")
    buf = io.BytesIO()
    pil.save(buf, "JPEG", quality=quality, optimize=True)
    buf.seek(0)
    return ImageReader(buf)


def set_theme(theme: str) -> None:
    global BG, SURFACE, PALE, PALE_2, INK, MUTED, BLUE, BLUE_DARK, BORDER, WARN, WARN_BG
    if theme == "dark":
        BG = HexColor("#141416")
        SURFACE = HexColor("#1D1E21")
        PALE = HexColor("#25262A")
        PALE_2 = HexColor("#2E2B27")
        INK = HexColor("#F2EDE4")
        MUTED = HexColor("#B4AA9E")
        BLUE = HexColor("#C79A58")
        BLUE_DARK = HexColor("#8C622B")
        BORDER = HexColor("#45423E")
        WARN = HexColor("#D38B7C")
        WARN_BG = HexColor("#332522")
    elif theme == "light":
        BG = HexColor("#F5F2EC")
        SURFACE = HexColor("#FFFCF7")
        PALE = HexColor("#EDE8DF")
        PALE_2 = HexColor("#E3DBCF")
        INK = HexColor("#24211E")
        MUTED = HexColor("#675F55")
        BLUE = HexColor("#8F5F20")
        BLUE_DARK = HexColor("#79511F")
        BORDER = HexColor("#C8BFB2")
        WARN = HexColor("#8D4A3F")
        WARN_BG = HexColor("#F3E7E2")
    else:
        raise ValueError(f"Unknown theme: {theme}")


def register_fonts() -> None:
    pdfmetrics.registerFont(TTFont(FONT_REG, r"C:\Windows\Fonts\malgun.ttf"))
    pdfmetrics.registerFont(TTFont(FONT_BOLD, r"C:\Windows\Fonts\malgunbd.ttf"))
    pdfmetrics.registerFontFamily("Malgun", normal=FONT_REG, bold=FONT_BOLD)


def build_styles() -> dict[str, ParagraphStyle]:
    return {
        "table_header": ParagraphStyle(
            "TableHeader", fontName=FONT_BOLD, fontSize=9.5, leading=12,
            textColor=colors.white, alignment=TA_LEFT,
        ),
        "table_body": ParagraphStyle(
            "TableBody", fontName=FONT_REG, fontSize=9.3, leading=13,
            textColor=MUTED, alignment=TA_LEFT,
        ),
        "table_key": ParagraphStyle(
            "TableKey", fontName=FONT_BOLD, fontSize=9.3, leading=13,
            textColor=INK, alignment=TA_LEFT,
        ),
        "table_field": ParagraphStyle(
            "TableField", fontName=FONT_BOLD, fontSize=9.3, leading=13,
            textColor=BLUE, alignment=TA_LEFT,
        ),
        "card_label": ParagraphStyle(
            "CardLabel", fontName=FONT_BOLD, fontSize=8.5, leading=10,
            textColor=BLUE, alignment=TA_LEFT,
        ),
        "card_title": ParagraphStyle(
            "CardTitle", fontName=FONT_BOLD, fontSize=12.5, leading=16,
            textColor=INK, alignment=TA_LEFT,
        ),
        "card_body": ParagraphStyle(
            "CardBody", fontName=FONT_REG, fontSize=9.5, leading=14,
            textColor=MUTED, alignment=TA_LEFT,
        ),
        "note": ParagraphStyle(
            "Note", fontName=FONT_REG, fontSize=9.5, leading=14,
            textColor=MUTED, alignment=TA_LEFT,
        ),
        "bullet": ParagraphStyle(
            "Bullet", fontName=FONT_REG, fontSize=10.5, leading=17,
            leftIndent=12, firstLineIndent=-10, bulletIndent=0,
            textColor=MUTED, alignment=TA_LEFT,
        ),
    }


def paragraph(text: str, style: ParagraphStyle) -> Paragraph:
    return Paragraph(text, style)


def draw_background(c: canvas.Canvas) -> None:
    c.setFillColor(BG)
    c.rect(0, 0, PAGE_W, PAGE_H, fill=1, stroke=0)


def draw_footer(c: canvas.Canvas, page_no: int, total: int) -> None:
    c.setStrokeColor(BORDER)
    c.setLineWidth(0.7)
    c.line(MARGIN_X, 30, PAGE_W - MARGIN_X, 30)
    c.setFont(FONT_REG, 8.5)
    c.setFillColor(MUTED)
    c.drawString(MARGIN_X, 15, "이남경, CONTENT & SYSTEMS DESIGN")
    c.drawRightString(PAGE_W - MARGIN_X, 15, f"{page_no:02d} / {total:02d}")


def draw_cover(c: canvas.Canvas, title: str, subtitle: str) -> None:
    draw_background(c)
    c.setFont(FONT_BOLD, 10)
    c.setFillColor(BLUE)
    c.drawString(MARGIN_X, 390, "DESIGN DOCUMENT")
    c.setFont(FONT_BOLD, 38)
    c.setFillColor(INK)
    c.drawString(MARGIN_X, 320, title)
    c.setStrokeColor(BLUE)
    c.setLineWidth(2)
    c.line(MARGIN_X, 278, MARGIN_X + 72, 278)
    c.setFont(FONT_REG, 15)
    c.setFillColor(MUTED)
    c.drawString(MARGIN_X, 235, subtitle)


def draw_header(
    c: canvas.Canvas, label: str, title: str, subtitle: str, page_no: int, total: int,
) -> None:
    draw_background(c)
    c.setFont(FONT_BOLD, 9.5)
    c.setFillColor(BLUE)
    c.drawString(MARGIN_X, 494, label.upper())
    c.setFont(FONT_BOLD, 27)
    c.setFillColor(INK)
    c.drawString(MARGIN_X, 451, title)
    c.setFont(FONT_REG, 11.5)
    c.setFillColor(MUTED)
    c.drawString(MARGIN_X, 420, subtitle)
    c.setStrokeColor(BLUE)
    c.setLineWidth(1.2)
    c.line(MARGIN_X, 399, PAGE_W - MARGIN_X, 399)
    draw_footer(c, page_no, total)


def draw_table(
    c: canvas.Canvas,
    styles: dict[str, ParagraphStyle],
    x: float,
    y_top: float,
    headers: list[str],
    rows: list[list[str]],
    widths: list[float],
    first_col_key: bool = True,
    row_padding: float = 7,
) -> float:
    data: list[list[Paragraph]] = [
        [paragraph(value, styles["table_header"]) for value in headers]
    ]
    field_column = headers.index("컬럼명") if "컬럼명" in headers else -1
    for row in rows:
        cells: list[Paragraph] = []
        for index, value in enumerate(row):
            if index == field_column:
                style = styles["table_field"]
            elif first_col_key and index == 0:
                style = styles["table_key"]
            else:
                style = styles["table_body"]
            cells.append(paragraph(value, style))
        data.append(cells)

    table = Table(data, colWidths=widths, hAlign="LEFT")
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), BLUE_DARK),
        ("BACKGROUND", (0, 1), (-1, -1), SURFACE),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [SURFACE, PALE]),
        ("BOX", (0, 0), (-1, -1), 0.7, BORDER),
        ("INNERGRID", (0, 0), (-1, -1), 0.5, BORDER),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 9),
        ("RIGHTPADDING", (0, 0), (-1, -1), 9),
        ("TOPPADDING", (0, 0), (-1, -1), row_padding),
        ("BOTTOMPADDING", (0, 0), (-1, -1), row_padding),
    ]))
    width, height = table.wrap(sum(widths), PAGE_H)
    bottom = y_top - height
    if bottom < 44:
        raise ValueError(f"Table crosses the footer safety line: {bottom:.1f}")
    table.drawOn(c, x, bottom)
    return bottom


def draw_note(
    c: canvas.Canvas,
    styles: dict[str, ParagraphStyle],
    x: float,
    y_top: float,
    width: float,
    title: str,
    body: str,
    warning: bool = False,
) -> float:
    bg = WARN_BG if warning else PALE_2
    line = WARN if warning else BLUE
    title_color = WARN if warning else BLUE_DARK
    title_p = paragraph(title, ParagraphStyle(
        "InlineNoteTitle", parent=styles["card_title"], fontSize=10.5,
        leading=13, textColor=title_color,
    ))
    body_p = paragraph(body, styles["note"])
    box = Table([[title_p, body_p]], colWidths=[118, width - 118])
    box.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), bg),
        ("BOX", (0, 0), (-1, -1), 0, bg),
        ("LINEBEFORE", (0, 0), (0, 0), 3, line),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 12),
        ("RIGHTPADDING", (0, 0), (-1, -1), 12),
        ("TOPPADDING", (0, 0), (-1, -1), 10),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 10),
    ]))
    _, height = box.wrap(width, PAGE_H)
    box.drawOn(c, x, y_top - height)
    return y_top - height


def draw_cards(
    c: canvas.Canvas,
    styles: dict[str, ParagraphStyle],
    cards: list[tuple[str, str, str]],
    x: float,
    y_top: float,
    width: float,
    columns: int,
    gap: float = 12,
    row_height: float = 105,
) -> float:
    card_w = (width - gap * (columns - 1)) / columns
    rows = (len(cards) + columns - 1) // columns
    for index, (label, title, body) in enumerate(cards):
        col = index % columns
        row = index // columns
        card_x = x + col * (card_w + gap)
        card_y = y_top - row * (row_height + gap) - row_height
        c.setFillColor(SURFACE)
        c.setStrokeColor(BORDER)
        c.roundRect(card_x, card_y, card_w, row_height, 10, fill=1, stroke=1)
        c.setFillColor(BLUE)
        c.roundRect(card_x, card_y, 4, row_height, 2, fill=1, stroke=0)
        label_p = paragraph(label, styles["card_label"])
        title_p = paragraph(title, styles["card_title"])
        body_p = paragraph(body, styles["card_body"])
        _, label_h = label_p.wrap(card_w - 30, row_height)
        _, title_h = title_p.wrap(card_w - 30, row_height)
        _, body_h = body_p.wrap(card_w - 30, row_height)
        if label_h + title_h + body_h + 34 > row_height:
            raise ValueError(f"Card content overflow: {title}")
        label_p.wrapOn(c, card_w - 30, 20)
        label_p.drawOn(c, card_x + 16, card_y + row_height - 24)
        title_p.wrapOn(c, card_w - 30, 32)
        title_p.drawOn(c, card_x + 16, card_y + row_height - 50)
        body_p.wrapOn(c, card_w - 30, 45)
        body_p.drawOn(c, card_x + 16, card_y + 14)
    return y_top - rows * row_height - (rows - 1) * gap


def draw_bullets(
    c: canvas.Canvas,
    styles: dict[str, ParagraphStyle],
    items: list[str],
    x: float,
    y_top: float,
    width: float,
    line_gap: float = 4,
) -> float:
    y = y_top
    for item in items:
        p = paragraph("• " + item, styles["bullet"])
        _, height = p.wrap(width, 80)
        p.drawOn(c, x, y - height)
        y -= height + line_gap
    return y


def draw_portrait(
    c: canvas.Canvas,
    image: ImageReader,
    quadrant: int,
    x: float,
    y: float,
    size: float,
) -> None:
    """Draw one cell from the generated 2 x 2 portrait sheet."""
    if quadrant not in (1, 2, 3, 4):
        raise ValueError(f"Unknown portrait quadrant: {quadrant}")
    c.saveState()
    clip = c.beginPath()
    clip.rect(x, y, size, size)
    c.clipPath(clip, stroke=0, fill=0)
    draw_x = x if quadrant in (1, 3) else x - size
    draw_y = y - size if quadrant in (1, 2) else y
    c.drawImage(image, draw_x, draw_y, width=size * 2, height=size * 2, preserveAspectRatio=False, mask="auto")
    c.restoreState()
    c.setStrokeColor(BORDER)
    c.setLineWidth(0.7)
    c.rect(x, y, size, size, fill=0, stroke=1)


def draw_ui_label(c: canvas.Canvas, text: str, x: float, y: float, width: float, active: bool = False) -> None:
    c.setFillColor(BLUE if active else SURFACE)
    c.setStrokeColor(BLUE if active else BORDER)
    c.rect(x, y, width, 27, fill=1, stroke=1)
    c.setFillColor(BG if active else MUTED)
    c.setFont(FONT_BOLD if active else FONT_REG, 8.3)
    c.drawCentredString(x + width / 2, y + 9, text)


def add_cover(c: canvas.Canvas, title: str, subtitle: str) -> None:
    draw_cover(c, title, subtitle)
    c.showPage()


def add_battle_pages(c: canvas.Canvas, styles: dict[str, ParagraphStyle]) -> None:
    total = 5
    add_cover(
        c,
        "전투 모듈 테이블",
        "데이터 항목, 입력 예시, 발동 순서와 조합 제한",
    )

    draw_header(c, "01 / DATA FIELDS", "효과 한 건을 구성하는 대표 항목", "스킬과 장비 효과를 같은 레코드 형식으로 기록합니다.", 2, total)
    y = draw_table(c, styles, MARGIN_X, 378,
        ["항목", "컬럼명", "형식", "용도"],
        [
            ["발동 단계", "trigger_timing", "enum", "전투 시작, 턴 시작, 행동 전후, 피격, 사망 등 효과를 확인할 시점."],
            ["실행 기능", "effect_type", "enum", "공격, 회복, 상태 부여, 수치 보정, 게이지 변경 등 적용할 결과."],
            ["대상 규칙", "target_type", "enum", "자신, 아군, 적, 직전 적중 대상 등 후보를 고르는 기준."],
            ["시전자 조건", "caster_condition", "enum", "효과를 가진 유닛의 체력, 상태, 사용 스킬, 공격 결과 조건."],
            ["대상 조건", "target_condition", "enum", "선택 대상의 체력, 상태, 속성, 역할 조건."],
            ["재사용 제한", "cooldown_check", "boolean", "스킬 재사용 대기시간과 함께 검사할지 개별 효과마다 지정."],
            ["발동 판정", "trigger_rate", "float", "확정, 고정 확률, 명중, 회피 수치를 반영한 확률을 구분."],
            ["기능 인수", "effect_params", "number[]", "지속 턴, 적용 횟수, 계수처럼 실행 기능마다 필요한 값."],
        ], [125, 175, 95, 453], row_padding=5.2)
    c.showPage()

    draw_header(c, "02 / INPUT EXAMPLES", "대표 입력과 호출 순서", "서로 다른 효과를 같은 항목으로 기록하고 전투 상태 처리 뒤 호출합니다.", 3, total)
    y = draw_table(c, styles, MARGIN_X, 379,
        ["발동 단계", "실행 기능", "대상", "조건", "재사용 제한", "기능 인수"],
        [
            ["턴 시작 처리 후", "체력 회복", "체력이 가장 낮은 아군", "대상 체력 N% 이하", "적용", "대상 최대 체력 기준 회복 계수"],
            ["공격 계산 중", "피해량 보정", "직전 피격 대상", "특정 상태 보유", "예외", "상태 중첩당 보정 계수"],
            ["피격 처리 후", "지속 회복 부여", "자신", "피격 후 체력 N% 이하", "적용", "지속 턴과 회복 계수"],
        ], [145, 115, 140, 180, 78, 190], row_padding=6)
    draw_cards(c, styles, [
        ("01", "기본 처리", "턴 시작 피해, 행동 결과 등 먼저 처리할 전투 상태를 반영."),
        ("02", "발동 주체", "공격자, 피격자, 턴 소유자 중 해당 시점의 주체를 판정."),
        ("03", "조건 확인", "시전자 조건과 대상 조건을 확인."),
        ("04", "대상 선택", "단일 대상과 대상 목록을 시점에 맞춰 구분."),
        ("05", "발동 판정", "설정된 확률 방식을 적용."),
        ("06", "기능 실행", "계산 전용 또는 연출 포함 처리로 결과 반영."),
    ], MARGIN_X, y - 16, CONTENT_W, columns=3, gap=10, row_height=92)
    c.showPage()

    draw_header(c, "03 / COMBINATION RULES", "발동 단계와 기능의 조합 제한", "특정 기능은 지정된 단계와 대상 규칙에서만 사용합니다.", 4, total)
    draw_table(c, styles, MARGIN_X, 379,
        ["구분", "작성 규칙", "확인할 오류"],
        [
            ["계산 전용 효과", "별도 연출 없이 계산에만 사용하며 자신을 대상으로 설정.", "연출 중복, 적용 대상 오해."],
            ["직전 적용 대상", "행동, 공격 단계는 단일 대상, 그 밖의 단계는 대상 목록을 구분.", "다중 공격에서 잘못된 대상 참조."],
            ["협동 공격", "지정된 발동 단계에서만 실행.", "재귀 호출, 행동 순서 충돌."],
            ["후속 스킬", "행동 종료 뒤 별도 단계에서 실행.", "턴 소유권과 전투 종료 판정 충돌."],
            ["지속 피해 면역", "상시 적용 단계에서 사용.", "일시 효과로 잘못 등록."],
            ["효과 복사", "시전자 정보가 필요한 상태는 복사, 이동 대상에서 제외.", "보호, 도발 관계의 주체 손실."],
        ], [155, 430, 263], row_padding=7)
    c.showPage()

    draw_header(c, "04 / QA", "테스트 케이스(QA)", "입력값과 실행 결과를 함께 확인합니다.", 5, total)
    draw_cards(c, styles, [
        ("입력", "기능 인수", "실행 기능마다 기능 인수의 의미와 자료형이 달라 입력 검사가 필요하다."),
        ("입력", "문자열 추가값", "문자열 안에 추가 값을 넣는 형식은 빈 값, 구분자, 잘못된 열거값 처리가 필요하다."),
        ("동기화", "명칭 변경", "명칭 변경 기록과 본문 명칭이 실제 열거값과 일치하는지 대조한다."),
        ("실행", "연쇄 행동", "협동 공격, 추가 행동, 후속 스킬에는 중복 발동과 재귀 호출 제한이 필요하다."),
    ], MARGIN_X, 376, CONTENT_W, columns=2, row_height=125)
    c.showPage()


def add_tactical_pages(c: canvas.Canvas, styles: dict[str, ParagraphStyle]) -> None:
    total = 5
    add_cover(
        c,
        "턴 제한 피해 측정 콘텐츠",
        "일일 피해 측정과 보상 정산 규칙",
    )

    draw_header(c, "01 / COMBAT & DATA", "누적 피해량 집계와 전투 종료 조건", "결과 등급으로 회차 지급량을 결정합니다.", 2, total)
    draw_table(c, styles, MARGIN_X, 378,
        ["전투 항목", "처리"],
        [
            ["진입 비용", "별도 입장 재화를 소모하지 않음."],
            ["도전 횟수", "반복 도전 가능."],
            ["측정값", "전투 종료까지 보스에게 가한 누적 피해량."],
            ["정상 종료", "보스가 설정된 턴에 도달하면 클리어 처리."],
            ["조기 종료", "아군 전멸 또는 게임 내 중도 이탈도 클리어 처리."],
        ], [160, 250], row_padding=6)
    draw_table(c, styles, MARGIN_X + 432, 378,
        ["보상 항목", "컬럼명", "형식", "용도"],
        [
            ["보상 등급", "reward_grade", "integer", "피해량 기준으로 결정되는 결과 단계."],
            ["등급 도달 기준", "score_threshold", "integer", "해당 등급에 필요한 최소 피해량."],
            ["회차 지급 배수", "reward_multiplier", "integer", "이번 클리어에서 지급을 시도할 횟수."],
            ["일일 획득 상한", "daily_reward_limit", "integer", "해당 일자에 누적 지급할 수 있는 최대 횟수."],
        ], [98, 121, 55, 142], row_padding=5.7)
    draw_note(c, styles, MARGIN_X, 95, CONTENT_W, "종료 정책", "앱 종료와 통신 단절 시 완료 정책을 별도로 정의합니다.", warning=True)
    c.showPage()

    draw_header(c, "02 / SETTLEMENT", "최고 기록과 이번 결과를 분리", "일일 상한은 최고 등급, 이번 지급 배수는 현재 도전 등급을 사용합니다.", 3, total)
    y = draw_table(c, styles, MARGIN_X, 378,
        ["계산 대상", "적용 기준"],
        [
            ["일일 획득 상한", "해당 일자의 최고 기록 등급."],
            ["이번 지급 배수", "이번 도전에서 획득한 등급."],
        ], [250, 598], row_padding=8)
    note_bottom = draw_note(c, styles, MARGIN_X, y - 16, CONTENT_W, "정산 규칙",
        "남은 지급 가능 횟수는 일일 상한에서 누적 지급 횟수를 뺀 값이다. "
        "실제 지급 횟수는 이번 지급 배수와 남은 지급 가능 횟수 중 작은 값을 사용한다. "
        "지급 배수는 반복 플레이를 줄이기 위한 편의 기능이며, 상한을 넘은 횟수는 이월하지 않는다.")
    example_title_y = note_bottom - 27
    example_right_x = MARGIN_X + 401
    c.setFillColor(INK)
    c.setFont(FONT_BOLD, 11)
    c.drawString(MARGIN_X, example_title_y, "정산 예시, 공개용 가정 수치")
    c.drawString(example_right_x, example_title_y, "최고 기록과 이번 결과가 다를 때, 공개용 가정 수치")
    draw_table(c, styles, MARGIN_X, example_title_y - 12,
        ["도전", "지급 배수", "진입 전 누적", "실제 지급", "지급 후 누적"],
        [
            ["1회차", "5배수", "0회", "5회", "5회"],
            ["2회차", "5배수", "5회", "5회", "10회"],
            ["추가 재진입", "5배수", "10회", "0회", "10회"],
        ], [80, 65, 77, 69, 84], row_padding=5.5)
    draw_table(c, styles, example_right_x, example_title_y - 12,
        ["진입 전 상태", "이번 결과", "일일 상한", "실제 지급"],
        [
            ["상한 10회, 5회 수령", "이전 최고보다 낮은 등급, 2배수", "10회 유지", "남은 5회 중 2회 지급, 누적 7회"],
            ["상한 10회, 10회 수령", "최고 기록 갱신, 6배수", "12회로 증가", "늘어난 2회 지급, 누적 12회"],
        ], [114, 131, 75, 127], row_padding=5.5)
    c.showPage()

    draw_header(c, "03 / DAILY RESET", "Daily 초기화와 결과 처리", "서버 업데이트 시점에 일일 상태를 초기화하고 전투 시작 시점을 기준으로 정산합니다.", 4, total)
    draw_table(c, styles, MARGIN_X, 378,
        ["시점", "처리"],
        [
            ["Daily 초기화", "서버 기준 Daily 초기화 업데이트 시점에 일일 상태와 보상 누적값을 초기화한다."],
            ["초기화 직전 진입", "전투 시작 시점의 일일 상태로 정산한다."],
        ], [170, 678], row_padding=6.5)
    draw_cards(c, styles, [
        ("클라이언트", "대미지 선계산", "실드 버프가 흡수한 피해는 제외하고 독, 출혈 등 디버프 피해는 포함합니다. 계산 결과를 패킷으로 전송합니다."),
        ("서버", "최고 기록 갱신과 보상 지급", "결과를 받아 해당 일자의 최고 기록과 일일 상한을 갱신합니다. 기존 누적 지급량과 이번 지급 배수로 지급 횟수를 확정하고, 보상 지급 후 누적 지급 상태를 갱신합니다."),
    ], MARGIN_X, 260, CONTENT_W, columns=2, row_height=132)
    draw_note(c, styles, MARGIN_X, 108, CONTENT_W, "검증 범위", "QA는 결과 패킷과 보상 정산 조건을 다룹니다. 누적 피해량 자체를 서버에서 재검증하는 범위와 방식은 별도 확인이 필요합니다.")
    c.showPage()

    draw_header(c, "04 / QA", "테스트 케이스(QA)", "결과 패킷과 지급 상태의 확인 조건 및 기대 결과입니다.", 5, total)
    draw_table(c, styles, MARGIN_X, 378,
        ["검사", "기대 결과"],
        [
            ["deck_id가 비어 있는가", "캐릭터를 편성하지 않은 상태에서는 클리어할 수 없으므로 유효하지 않은 결과로 처리한다."],
            ["turn_count가 0인가", "0턴 클리어는 존재할 수 없으므로 유효하지 않은 결과로 처리한다."],
            ["같은 완료 요청이 재전송되는가", "이미 반영한 요청은 중복 지급하지 않는다."],
            ["최고 기록으로 상한이 증가했는가", "갱신된 상한에서 기존 누적 지급량을 차감한다. 남은 횟수와 이번 지급 배수 중 작은 값을 지급한다."],
            ["Daily 초기화 직전에 진입했는가", "전투 시작 시점의 일일 상태로 정산한다."],
        ], [270, 578], row_padding=6.5)
    c.showPage()


def draw_combat_slide(
    c: canvas.Canvas,
    styles: dict[str, ParagraphStyle],
    sheet: ImageReader,
    page_no: int,
    title: str,
    subtitle: str,
    kicker: str,
    fields: list[tuple[str, str]],
    scene_titles: tuple[str, str, str],
    scene_notes: tuple[str, str, str],
    sequence_label: str,
    sequence_flow: str,
    sequence: tuple[tuple[str, str], tuple[str, str], tuple[str, str]],
) -> None:
    font_title = 26
    font_heading = 14
    font_sub = 11.5
    font_body = 12
    font_meta = 7.5
    draw_background(c)
    margin = 24
    gap = 14
    left_x, left_y, left_w, left_h = margin, margin, 272, PAGE_H - margin * 2
    right_x = left_x + left_w + gap
    right_w = PAGE_W - right_x - margin
    scene_y, scene_h = 264, PAGE_H - margin - 264
    sequence_y, sequence_h = margin, scene_y - gap - margin

    c.setFillColor(SURFACE)
    c.setStrokeColor(BORDER)
    c.setLineWidth(0.8)
    c.rect(left_x, left_y, left_w, left_h, fill=1, stroke=1)
    c.setFillColor(BLUE)
    c.setFont(FONT_BOLD, font_meta)
    c.drawString(left_x + 18, left_y + left_h - 24, kicker)
    c.setFillColor(INK)
    c.setFont(FONT_BOLD, font_title)
    c.drawString(left_x + 18, left_y + left_h - 61, title)
    c.setFillColor(MUTED)
    c.setFont(FONT_BOLD, font_sub)
    c.drawString(left_x + 18, left_y + left_h - 85, subtitle)

    portrait_size = 122
    draw_portrait(c, sheet, 1, left_x + (left_w - portrait_size) / 2, left_y + 266, portrait_size)

    value_style = ParagraphStyle(
        "CombatFieldValue", parent=styles["table_body"], fontName=FONT_BOLD,
        fontSize=font_body, leading=14, textColor=INK,
    )
    field_top = left_y + 252
    remaining_height = field_top - (left_y + 14)
    row_heights: list[float] = []
    value_paragraphs: list[Paragraph] = []
    for _, value in fields:
        value_p = paragraph(value, value_style)
        _, value_h = value_p.wrap(158, remaining_height)
        value_paragraphs.append(value_p)
        row_heights.append(max(22, value_h + 6))
    total_rows = sum(row_heights)
    if total_rows > remaining_height:
        raise ValueError(f"Combat field list crosses slide boundary: {title}")
    current_top = field_top
    for (label, _), value_p, row_h in zip(fields, value_paragraphs, row_heights):
        row_bottom = current_top - row_h
        c.setStrokeColor(BORDER)
        c.line(left_x + 18, current_top, left_x + left_w - 18, current_top)
        c.setFillColor(MUTED)
        label_size = 10
        while label_size > 7 and c.stringWidth(label, FONT_REG, label_size) > 72:
            label_size -= 0.5
        c.setFont(FONT_REG, label_size)
        c.drawString(left_x + 18, row_bottom + row_h / 2 - label_size * 0.35, label)
        value_p.wrapOn(c, 158, row_h - 4)
        _, value_h = value_p.wrap(158, row_h - 4)
        value_p.drawOn(c, left_x + 96, row_bottom + (row_h - value_h) / 2)
        current_top = row_bottom
    c.line(left_x + 18, current_top, left_x + left_w - 18, current_top)

    scene_w = (right_w - gap * 2) / 3
    for index, (scene_title, scene_note) in enumerate(zip(scene_titles, scene_notes)):
        x = right_x + index * (scene_w + gap)
        c.setFillColor(SURFACE)
        c.setStrokeColor(BORDER)
        c.rect(x, scene_y, scene_w, scene_h, fill=1, stroke=1)
        caption_h = 96
        image_size = scene_h - caption_h
        image_x = x + (scene_w - image_size) / 2
        draw_portrait(c, sheet, index + 2, image_x, scene_y + caption_h, image_size)
        c.setFillColor(PALE)
        c.rect(x, scene_y, scene_w, caption_h, fill=1, stroke=0)
        c.setFillColor(BLUE)
        c.setFont(FONT_BOLD, font_sub)
        c.drawString(x + 12, scene_y + caption_h - 22, scene_title)
        note_p = paragraph(scene_note, ParagraphStyle(
            f"CombatSceneNote{page_no}{index}", parent=styles["card_body"],
            fontSize=font_body, leading=14.5, textColor=MUTED,
        ))
        _, note_h = note_p.wrap(scene_w - 24, caption_h - 38)
        if note_h > caption_h - 38:
            raise ValueError(f"Combat scene note overlaps title: {scene_title}")
        note_p.drawOn(c, x + 12, scene_y + caption_h - 35 - note_h)

    c.setFillColor(SURFACE)
    c.setStrokeColor(BORDER)
    c.rect(right_x, sequence_y, right_w, sequence_h, fill=1, stroke=1)
    c.setFillColor(INK)
    c.setFont(FONT_BOLD, font_heading)
    c.drawString(right_x + 18, sequence_y + sequence_h - 30, sequence_label)
    c.setFillColor(MUTED)
    c.setFont(FONT_REG, font_meta)
    c.drawRightString(right_x + right_w - 18, sequence_y + sequence_h - 28, sequence_flow)

    step_gap = 12
    step_w = (right_w - 36 - step_gap * 2) / 3
    step_y = sequence_y + 22
    step_h = sequence_h - 68
    for index, (step_title, step_body) in enumerate(sequence):
        x = right_x + 18 + index * (step_w + step_gap)
        c.setFillColor(PALE)
        c.rect(x, step_y, step_w, step_h, fill=1, stroke=0)
        c.setFillColor(BLUE)
        c.rect(x, step_y, 4, step_h, fill=1, stroke=0)
        title_size = font_body
        while title_size > 8 and c.stringWidth(step_title, FONT_BOLD, title_size) > step_w - 28:
            title_size -= 0.5
        c.setFont(FONT_BOLD, title_size)
        c.drawString(x + 14, step_y + step_h - 24, step_title)
        body_p = paragraph(step_body, ParagraphStyle(
            f"CombatStep{page_no}{index}", parent=styles["card_body"],
            fontSize=font_body, leading=15, textColor=MUTED,
        ))
        _, body_h = body_p.wrap(step_w - 28, step_h - 52)
        if body_h > step_h - 52:
            raise ValueError(f"Combat sequence copy crosses card boundary: {step_title}")
        body_p.drawOn(c, x + 14, step_y + step_h - 48 - body_h)

    c.setFillColor(MUTED)
    c.setFont(FONT_BOLD, font_meta)
    c.drawRightString(PAGE_W - 28, 10, f"{page_no:02d} / 03")
    c.showPage()


def add_combat_presentation_pages(c: canvas.Canvas, styles: dict[str, ParagraphStyle]) -> None:
    for path in (COMBAT_PHANTOM_IMAGE, COMBAT_STATE_IMAGE, COMBAT_STATUS_IMAGE):
        if not path.exists():
            raise FileNotFoundError(f"Missing combat presentation image: {path}")
    phantom_sheet = jpeg_reader(COMBAT_PHANTOM_IMAGE)
    state_sheet = jpeg_reader(COMBAT_STATE_IMAGE)
    status_sheet = jpeg_reader(COMBAT_STATUS_IMAGE)

    draw_combat_slide(
        c, styles, phantom_sheet, 1, "캐릭터 연출", "이기어검, 환영검 방출", "CHARACTER PRESENTATION",
        [
            ("동작 유형", "제자리 공격"),
            ("픽토그래피", "이동 없음, 원격 검 제어"),
            ("컷씬", "사용 안 함"),
            ("추가 프랍 모델링", "기존 무기 모델링을 그대로 메시만 활용해서 이펙트로 사용"),
            ("애니메이션", "공격 준비, 제자리 공격, 대기 복귀"),
            ("이펙트", "영체, 연기 효과와 함께 환영검을 방출한다. 검이 대상에게 꽂힌 뒤 1초 후 디졸브되어 사라진다."),
        ],
        ("01, 생성", "02, 방출", "03, 적중, 종료"),
        (
            "제자리를 유지하고 손을 들어 영체, 연기와 함께 환영검을 생성한다.",
            "한 손을 대상 방향으로 내밀어 이기어검으로 환영검을 방출한다.",
            "환영검이 대상에 꽂히고, 적중 1초 뒤 디졸브되어 사라진다.",
        ),
        "텍스트 시퀀스",
        "생성 → 방출 → 적중, 디졸브",
        (
            ("Character_skill_ready.anim", "발과 골반을 고정하고 상체 중심을 낮춘다. 손을 들어 올리는 동작의 정점에 영체, 연기 효과와 환영검을 생성한다."),
            ("Character_skill_attack.anim", "시선, 팔꿈치, 손끝 순으로 대상 방향을 연다. 손이 완전히 뻗는 프레임에 환영검을 출발시키며 캐릭터의 위치는 유지한다."),
            ("Character_skill_return.anim", "환영검 적중 후 손목과 팔을 회수하고 상체를 중립으로 돌린다. 환영검은 적중 1초 뒤 디졸브하고 대기 모션으로 블렌드한다."),
        ),
    )

    draw_combat_slide(
        c, styles, state_sheet, 2, "전투 상태 연출", "대기, 자신의 턴, 사망", "COMBAT STATE PRESENTATION",
        [
            ("대기 모션", "상체 호흡 루프, 머리카락과 소매 후행"),
            ("자신의 턴", "시선 전환, 손짓, 환영검 생성, 포즈 고정"),
            ("사망 연출", "상체 붕괴, 무릎 접지, 후행 동작 정리"),
            ("컷씬", "사용 안 함"),
            ("추가 프랍 모델링", "기존 무기 모델링의 메시 활용"),
            ("이펙트 종료", "사망 자세 고정 후 환영검과 연기 효과 디졸브"),
        ],
        ("01, 대기 모션", "02, 자신의 턴", "03, 사망"),
        (
            "골반과 발을 고정하고 상체 호흡과 후행 흔들림을 루프로 재생한다.",
            "시선과 상체를 전환한 뒤 손을 들어 환영검 생성 포즈를 잡는다.",
            "상체 붕괴 후 무릎이 닿고, 후행 동작이 끝난 자세를 고정한다.",
        ),
        "상태별 시퀀스",
        "대기 → 자신의 턴 → 사망",
        (
            ("Character_idle.anim", "무게 중심은 골반에 두고 흉곽을 낮게 들고 내린다. 머리카락과 소매는 상체보다 늦게 따라오게 한다."),
            ("Character_Battle_idle.anim", "시선, 어깨, 손 순서로 대상 방향을 잡는다. 손이 정점에 도달하면 환영검과 연기 효과를 생성하고, 짧은 오버슈트 뒤 공격 대기 포즈로 정착한다."),
            ("Character_die_idle.anim", "피격 방향으로 상체가 무너진 뒤 무릎이 바닥에 닿는다. 손과 머리카락의 후행 동작이 끝난 프레임을 유지하고, 그 뒤 환영검과 연기 효과를 디졸브한다."),
        ),
    )

    draw_combat_slide(
        c, styles, status_sheet, 3, "상태이상 연출", "스턴, 혼란, 수면", "CHARACTER STATUS PRESENTATION",
        [
            ("스턴", "행동 불가 유지, 상체 경직, 작은 중심 흔들림"),
            ("혼란", "시선과 몸 방향 불일치, 좌우 왕복"),
            ("수면", "고개 하강, 어깨 이완, 저속 호흡"),
            ("루트 모션", "사용 안 함, 발 기준점 유지"),
            ("상태 표식", "스턴 궤도, 혼란 ?, 수면 Zzz"),
            ("전환", "상태 진입, 유지, 해제를 기본 대기 모션과 블렌드"),
        ],
        ("01, 스턴", "02, 혼란", "03, 수면"),
        (
            "발을 고정하고 팔 힘을 뺀 채 머리 위 궤도 표식과 작은 중심 흔들림을 유지한다.",
            "시선과 몸 방향을 엇갈리게 두고 ? 표식과 좌우 전환을 반복한다.",
            "눈을 감고 고개와 어깨를 내린 자세에서 Zzz 표식과 낮은 호흡을 반복한다.",
        ),
        "상태별 시퀀스",
        "진입 → 유지 → 해제",
        (
            ("Character_stun_idle.anim", "진입 시 상체와 팔을 짧게 경직시킨다. 발을 고정한 채 머리와 흉곽을 작은 범위로 흔들고, 해제 시 중심을 세워 대기 모션으로 블렌드한다."),
            ("Character_confusion_idle.anim", "진입 시 시선을 한쪽으로 먼저 돌리고 몸은 반대 방향으로 늦게 전환한다. 좌우 엇갈림을 반복하고, 해제 시 정면 대기 모션으로 블렌드한다."),
            ("Character_sleep_idle.anim", "진입 시 눈을 감고 고개, 어깨, 팔 순으로 힘을 뺀다. 낮은 흉곽 호흡을 유지하며, 해제 시 고개와 상체를 세워 대기 모션으로 블렌드한다."),
        ),
    )


def add_tower_pages(c: canvas.Canvas, styles: dict[str, ParagraphStyle]) -> None:
    total = 9
    draw_cover(c, "타워", "층 진행, 보상, 미션, 시즌 정산과 UI")
    draw_footer(c, c.getPageNumber(), total)
    c.showPage()
    add_tower_ui_pages(c, styles, total)

    def header(section: str, title: str, subtitle: str) -> None:
        draw_header(c, section, title, subtitle, c.getPageNumber(), total)

    header("05 / 진행 규칙", "진행과 재도전 경로", "현재 진행 상태에 따라 입장 가능한 층과 지급 항목을 구분합니다.")
    y = draw_table(c, styles, MARGIN_X, 378,
        ["구분", "대상 층", "처리"],
        [
            ["진행", "다음 미클리어 층", "다음 층을 열고 최초 보상과 반복 보상을 함께 지급, 순위 기록 갱신."],
            ["재도전", "가장 최근 클리어 층", "반복 보상 지급."],
            ["미션", "이미 클리어한 미션 층", "달성하지 못한 층 목표 재도전."],
            ["입장 불가", "그 밖의 일반 클리어 층", "진행 경로와 반복 보상 지점 제한."],
        ], [130, 220, 498], row_padding=7)
    draw_cards(c, styles, [
        ("입장", "전용 재화", "전투 진입 시 지정된 입장 재화를 사용."),
        ("편성", "복수 제한", "속성과 희귀도 조건을 함께 적용 가능."),
        ("연동", "상품 노출", "특정 층 클리어 상태를 노출 조건으로 사용 가능."),
    ], MARGIN_X, y - 20, CONTENT_W, columns=3, row_height=108)
    c.showPage()

    header("06 / 데이터와 보상", "대표 데이터 항목과 지급 규칙", "층 연결, 편성 제한, 최초 보상과 반복 보상, 미션 효과를 구분합니다.")
    y = draw_table(c, styles, MARGIN_X, 378,
        ["항목", "컬럼명", "형식", "용도"],
        [
            ["층 참조값", "stage_ref_id", "integer", "미션 효과가 적용되는 층 지정."],
            ["진행 연결값", "next_stage_id", "integer", "선행 층과 다음 층의 관계 확인."],
            ["편성 제한 목록", "formation_rules", "string", "속성과 희귀도 제한값을 구분자(세미콜론 등)로 복수 입력."],
            ["보상 참조값", "first_clear_reward_id<br/>repeat_reward_id", "integer", "최초 보상과 반복 보상을 구분."],
            ["달성 단계별 효과", "mission_effect_id<br/>mission_effect_value", "integer, float", "달성 단계에 대응하는 효과 한 건과 적용값 지정."],
        ], [130, 180, 120, 418], row_padding=5.2)
    draw_cards(c, styles, [
        ("최초", "다음 층 클리어", "최초 보상과 반복 보상을 함께 지급."),
        ("반복", "최근 층 재도전", "반복 보상만 지급하고 월간 상한 확인."),
        ("미션", "달성 단계", "해당 단계 효과 한 건만 적용하고 하위 효과는 누적하지 않음."),
        ("상한", "초과분", "남은 수량까지만 지급하고 초과분은 제외."),
    ], MARGIN_X, min(188, y - 16), CONTENT_W, columns=4, row_height=105)
    c.showPage()

    header("07 / 순위와 초기화", "순위 판정과 월간 초기화", "클리어 직후 기록을 비교하고 월간 경계에서 진행 상태를 교체합니다.")
    draw_table(c, styles, MARGIN_X, 378,
        ["순서", "비교 기준", "우선 기록"],
        [["1", "도달 층", "더 높은 층."], ["2", "클리어 턴 수", "더 적은 턴."], ["3", "기록 시각", "먼저 생성된 기록."]],
        [120, 300, 428], row_padding=7)
    draw_cards(c, styles, [
        ("초기화", "진행 기록", "층 진행과 클리어 기록을 초기화."),
        ("초기화", "보상 상태", "전용 재료 수량과 미션 보상 상태를 초기화."),
        ("초기화", "순위, 구매", "순위 상태와 관련 구매 기록을 초기화."),
        ("이전 시즌", "순위 보상", "이전 시즌 결과를 정한 뒤 다음 화면 진입 시 지급."),
        ("경계", "전투 시작 시점", "초기화 전 시작한 전투는 이전 시즌 기준으로 정산."),
        ("표시", "순위 행", "UUID로 익명 표시. 소속 태그, 도달 층, 턴 수, 클리어 편성. 노출 인원은 운영 설정값."),
    ], MARGIN_X, 246, CONTENT_W, columns=3, row_height=94)
    c.showPage()

    header("08 / QA", "테스트 케이스(QA)", "진행 연결과 전투 결과를 확인하고 설정 변경 시 검증 조건을 다시 봅니다.")
    y = draw_table(c, styles, MARGIN_X, 378,
        ["항목", "처리", "추가 확인"],
        [
            ["층 건너뛰기", "선행 층과 다음 층 관계를 서버에서 확인.", "동시 완료 요청의 순서 처리."],
            ["0턴 클리어", "전투 시작 효과가 없어 성립하지 않는 결과.", "전투 시작 효과 추가 시 조건 재검토."],
            ["빈 편성", "유닛 없이 클리어한 결과를 비정상 처리.", "시작 편성과 결과 편성의 일치."],
            ["미션 결과", "미션 성공 판정과 달성 단계는 클라이언트에서 계산해 서버로 결과만 패킷을 전송.", "서버 재검증 규칙은 별도 정의."],
        ], [150, 390, 308], row_padding=7)
    draw_note(c, styles, MARGIN_X, y - 16, CONTENT_W, "보상 상한", "상한 검사는 반복 보상 위치를 대상으로 합니다. 최초, 보조, 추가 보상 위치에 같은 재료를 넣는 경우 상한 검사 범위를 서버와 다시 확인해야 합니다.", warning=True)
    draw_note(c, styles, MARGIN_X, 104, CONTENT_W, "시즌 보상", "화면 진입 시 지급하는 이전 시즌 보상은 미접속, 재접속, 중복 요청을 구분하는 지급 상태가 필요합니다.")
    c.showPage()


def add_tower_ui_pages(c: canvas.Canvas, styles: dict[str, ParagraphStyle], total: int) -> None:
    tower_background = jpeg_reader(TOWER_UI_BACKGROUND)
    squad_image = jpeg_reader(SQUAD_IMAGE)

    ui_bg = HexColor("#101620")
    ui_panel = HexColor("#192330")
    ui_header = HexColor("#111822")
    ui_rule = HexColor("#56626F")
    ui_ink = HexColor("#F1EEE5")
    ui_muted = HexColor("#BAC4CC")
    ui_gold = HexColor("#EDC67F")
    ui_cool = HexColor("#AAE0D9")
    ui_selected = HexColor("#2D2922")
    ui_button = HexColor("#233141")

    def label(
        text: str, x: float, y: float, size: float, color: colors.Color,
        *, bold: bool = False, align: str = "left",
    ) -> None:
        c.setFont(FONT_BOLD if bold else FONT_REG, size)
        c.setFillColor(color)
        draw = {"left": c.drawString, "center": c.drawCentredString, "right": c.drawRightString}
        draw[align](x, y, text)

    def rule(x: float, y: float, width: float, color: colors.Color) -> None:
        c.setStrokeColor(color)
        c.setLineWidth(0.6)
        c.line(x, y, x + width, y)

    def header(section: str, title: str, subtitle: str) -> None:
        draw_background(c)
        label(section, MARGIN_X, 494, 9.5, BLUE, bold=True)
        label(title, MARGIN_X, 451, 27, INK, bold=True)
        label(subtitle, MARGIN_X, 420, 11.5, MUTED)
        rule(MARGIN_X, 399, CONTENT_W, BORDER)
        draw_footer(c, c.getPageNumber(), total)

    def flat_table(
        x: float, top: float, headers: list[str], rows: list[list[str]],
        widths: list[float], *, row_padding: float = 6,
    ) -> float:
        heading = ParagraphStyle(
            "TowerTableHeading", parent=styles["table_key"], fontSize=10.2, leading=14,
            textColor=MUTED,
        )
        data = [[paragraph(value, heading) for value in headers]]
        data += [
            [paragraph(value, styles["table_key" if index == 0 else "table_body"])
             for index, value in enumerate(row)]
            for row in rows
        ]
        table = Table(data, colWidths=widths, hAlign="LEFT")
        table.setStyle(TableStyle([
            ("LINEBELOW", (0, 0), (-1, -1), 0.55, BORDER),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("LEFTPADDING", (0, 0), (-1, -1), 0),
            ("RIGHTPADDING", (0, 0), (-1, -1), 12),
            ("TOPPADDING", (0, 0), (-1, -1), row_padding),
            ("BOTTOMPADDING", (0, 0), (-1, -1), row_padding),
        ]))
        _, height = table.wrap(sum(widths), PAGE_H)
        bottom = top - height
        if bottom < 44:
            raise ValueError(f"Tower UI table crosses the footer safety line: {bottom:.1f}")
        table.drawOn(c, x, bottom)
        return bottom

    def fill_rect(x: float, y: float, w: float, h: float, color: colors.Color) -> None:
        c.setFillColor(color)
        c.rect(x, y, w, h, fill=1, stroke=0)

    def outline(x: float, y: float, w: float, h: float) -> None:
        c.setStrokeColor(ui_rule)
        c.setLineWidth(0.6)
        c.rect(x, y, w, h, fill=0, stroke=1)

    def button(text: str, x: float, y: float, w: float, *, primary: bool = False) -> None:
        fill_rect(x, y, w, 23, ui_gold if primary else ui_button)
        if not primary:
            outline(x, y, w, 23)
        label(text, x + w / 2, y + 8, 8.5, ui_bg if primary else ui_ink, bold=True, align="center")

    def popup(
        heading: str, lead: str, headers: tuple[str, ...], rows: tuple[tuple[str, ...], ...],
        offsets: tuple[int, ...], note: str, *, caption: str = "", jump: str = "",
    ) -> None:
        x, y, w, h = MARGIN_X, 112, 382, 252
        fill_rect(x, y, w, h, ui_panel)
        fill_rect(x, y + h - 35, w, 35, ui_button)
        outline(x, y, w, h)
        rule(x, y + h - 35, w, ui_rule)
        label(heading, x + 16, y + h - 23, 13, ui_ink, bold=True)
        button("×", x + w - 38, y + h - 29, 22)
        lead_text = paragraph(lead, ParagraphStyle(
            "TowerPopupLead", parent=styles["table_key"], fontSize=10, leading=14,
            textColor=ui_gold, wordWrap="CJK",
        ))
        _, lead_height = lead_text.wrap(w - 32, h)
        lead_bottom = y + h - 44 - lead_height
        lead_text.drawOn(c, x + 16, lead_bottom)
        if caption:
            label(caption, x + 16, lead_bottom - 15, 8.5, ui_muted)
        table_top = lead_bottom - (32 if caption else 25)
        for index, row in enumerate((headers, *rows)):
            baseline = table_top - index * 21
            rule(x + 16, baseline - 7, w - 32, ui_rule)
            for offset, value in zip(offsets, row):
                label(value, x + offset, baseline, 9.3,
                      ui_muted if index == 0 else ui_ink, bold=index == 0)
        label(note, x + 16, y + 43, 8.8, ui_muted)
        if jump:
            button(jump, x + 16, y + 13, 112, primary=True)

    header("01 / 타워 기본 화면", "층 선택과 전투 입장",
           "기본 진행, 최고 15층을 클리어하고 16층을 선택한 상태")
    scene_x, scene_y, scene_w, scene_h = MARGIN_X, 107, CONTENT_W, 274
    scene_top, rail_w = scene_y + scene_h, 104
    field_x = scene_x + rail_w
    field_w = scene_w - rail_w
    field_h = scene_h - 34
    fill_rect(scene_x, scene_y, scene_w, scene_h, ui_bg)
    c.saveState()
    clip = c.beginPath()
    clip.rect(field_x, scene_y, field_w, field_h)
    c.clipPath(clip, stroke=0, fill=0)
    image_w, image_h = tower_background.getSize()
    image_scale = max(field_w / image_w, field_h / image_h)
    image_draw_h = image_h * image_scale
    c.drawImage(tower_background, field_x, scene_y - (image_draw_h - field_h) * 0.46,
                width=image_w * image_scale, height=image_draw_h)
    c.setFillColor(ui_bg)
    c.setFillAlpha(0.73)
    c.rect(field_x, scene_y, field_w, field_h, fill=1, stroke=0)
    c.restoreState()
    fill_rect(scene_x, scene_y, rail_w, field_h, ui_header)
    fill_rect(scene_x, scene_top - 34, scene_w, 34, ui_header)
    outline(scene_x, scene_y, scene_w, scene_h)
    rule(scene_x, scene_top - 34, scene_w, ui_rule)

    label("◆", scene_x + 14, scene_top - 21, 8.5, ui_gold)
    label("타워", scene_x + 28, scene_top - 21, 12, ui_ink, bold=True)
    label("입장권", scene_x + scene_w - 188, scene_top - 21, 9, ui_muted)
    label("6장", scene_x + scene_w - 154, scene_top - 21, 9, ui_ink, bold=True)
    label("시즌", scene_x + scene_w - 115, scene_top - 21, 9, ui_muted)
    label("종료까지 8일", scene_x + scene_w - 18, scene_top - 21, 9, ui_ink, bold=True, align="right")

    rail_center = scene_x + rail_w / 2
    label("↑", rail_center, scene_top - 53, 12, ui_ink, align="center")
    for index, (floor, status, status_color) in enumerate((
        (17, "잠김", ui_muted),
        (16, "도전 가능", ui_gold),
        (15, "최근 클리어", ui_cool),
        (14, "클리어", ui_muted),
        (13, "클리어", ui_muted),
    )):
        row_y = scene_top - 91 - index * 31
        if floor == 16:
            fill_rect(scene_x + 10, row_y, rail_w - 20, 29, ui_selected)
        rule(scene_x + 10, row_y, rail_w - 20, ui_gold if floor == 16 else ui_rule)
        label(f"{floor}층", rail_center, row_y + 16, 9.2, ui_ink, bold=True, align="center")
        label(status, rail_center, row_y + 5, 7, status_color, align="center")
    label("↓", rail_center, scene_y + 10, 12, ui_ink, align="center")

    left = field_x + 20
    right = scene_x + scene_w - 20
    draw_portrait(c, squad_image, 2, left, scene_top - 74, 28)
    label("내 최고 기록", left + 37, scene_top - 57, 8.5, ui_muted)
    label("15층", left + 37, scene_top - 70, 10.5, ui_ink, bold=True)
    button("랭킹 보상", right - 88, scene_top - 68, 88)

    stage_y = scene_y + 90
    fill_rect(left, stage_y, 1.4, 60, ui_gold)
    label("도전 가능", left + 10, stage_y + 47, 9.5, ui_gold, bold=True)
    label("16층", left + 10, stage_y + 20, 24, ui_ink, bold=True)
    label("최초 보상 휘장 20개, 반복 보상 성장 재료 8개", left + 10, stage_y + 3, 10, ui_ink)

    budget_x = right - 226
    rule(budget_x, stage_y + 33, 226, ui_rule)
    label("시즌 성장 재료", budget_x, stage_y + 21, 9, ui_muted)
    label("68 / 100", right, stage_y + 21, 9.5, ui_gold, bold=True, align="right")
    fill_rect(budget_x, stage_y + 11, 226, 4, ui_rule)
    fill_rect(budget_x, stage_y + 11, 226 * 0.68, 4, ui_gold)
    label("이번 시즌 32개 더 획득 가능", budget_x, stage_y - 1, 8.5, ui_muted)

    rule(left, scene_y + 76, right - left, ui_rule)
    label("타워 강화 효과", left, scene_y + 62, 9.5, ui_ink, bold=True)
    label("1단계 적용 중", right, scene_y + 62, 8.5, ui_muted, align="right")
    gap = 6
    node_w = (right - left - gap * 3) / 4
    for index, floor in enumerate((10, 20, 30, 40)):
        node_x = left + index * (node_w + gap)
        if index == 0:
            fill_rect(node_x, scene_y + 29, node_w, 26, ui_selected)
        rule(node_x, scene_y + 29, node_w, ui_gold if index == 0 else ui_rule)
        label(f"{index + 1}단계", node_x + 5, scene_y + 44, 8.5, ui_ink, bold=True)
        label(f"{floor}층", node_x + node_w - 5, scene_y + 44, 8, ui_muted, align="right")
        label("적용 중" if index == 0 else "미획득", node_x + 5, scene_y + 33, 7.5,
              ui_gold if index == 0 else ui_muted)
    label("전투 입장권 1장 소모", left, scene_y + 12, 8.5, ui_muted)
    button("15층 반복 전투", right - 194, scene_y + 3, 94)
    button("16층 도전", right - 94, scene_y + 3, 94, primary=True)

    rule(MARGIN_X, 93, CONTENT_W, BORDER)
    label("상태 검증", MARGIN_X, 71, 10.5, INK, bold=True)
    label("검증 시나리오   기본 진행", MARGIN_X + 146, 71, 10, MUTED)
    label("이전 상태 복원    처음부터", PAGE_W - MARGIN_X, 71, 10, MUTED, align="right")
    c.showPage()

    header("02 / 전투와 강화 효과", "전투 보상과 미션 재도전",
           "프로토타입 예시에서는 전투 입장권 1장을 사용하며, 반복 보상 성장 재료에 시즌 한도 100개를 적용합니다.")
    popup(
        "타워 강화 효과", "20층 미션 보상, 공격력 +8%",
        ("단계", "조건", "효과", "상태"),
        (("1단계", "10층 미션", "공격력 +4%", "적용 중"),
         ("2단계", "20층 미션", "공격력 +8%", "미획득"),
         ("3단계", "30층 미션", "공격력 +12%", "미획득"),
         ("4단계", "40층 미션", "공격력 +16%", "미획득")),
        (16, 103, 190, 291), "획득한 효과 중 가장 높은 단계 하나가 적용됩니다.",
        jump="미션 층으로 이동",
    )
    flat_table(MARGIN_X + 416, 369, ["동작", "결과"], [
        ["층 선택", "1층부터 50층까지 탐색합니다. 입장권이 없거나 시즌이 끝나면 다음 층에 차단 사유를 표시합니다."],
        ["반복 전투", "가장 최근에 클리어한 층에서 진행합니다. 예시에서는 15층, 성장 재료 최대 8개입니다."],
        ["다음 층 도전", "다음 미클리어 층을 처음 클리어하면 휘장 20개와 성장 재료 최대 8개를 지급하고 기록을 갱신합니다."],
        ["재료 상한", "97개면 3개, 100개면 0개입니다. 상한 도달 후에도 최초 휘장과 미션 강화 효과를 받을 수 있습니다."],
        ["미션 재도전", "클리어한 층의 미완료 미션에 입장합니다. 20층 예시에서 공격력 +8%를 얻고 2단계가 적용됩니다."],
    ], [107, 325], row_padding=8)
    label("20층까지 클리어한 상태에서 2단계 강화 효과를 선택한 예시",
          MARGIN_X, 85, 9, MUTED)
    c.showPage()

    header("03 / 랭킹 보상", "시즌 종료와 보상 지급",
           "시즌이 끝나면 전투 입장이 닫히고 타워 재입장 버튼을 표시합니다.")
    popup(
        "랭킹 보상", "이전 시즌 42위, 보상 지급 대기 중입니다.<br/>타워에 다시 입장하면 받을 수 있습니다.",
        ("순위", "휘장", "메달"),
        (("1위", "200개", "20개"),
         ("2-10위", "150개", "15개"),
         ("11-100위", "100개", "10개"),
         ("그 외 기록 보유", "50개", "5개")),
        (16, 203, 296), "보유 휘장 0개, 메달 0개", caption="순위 구간과 보상 예시",
    )
    flat_table(MARGIN_X + 416, 369, ["상태", "화면과 처리"], [
        ["시즌 진행", "랭킹 보상 팝업에서 순위별 예시 보상과 보유 휘장, 메달을 확인합니다."],
        ["시즌 종료", "이전 시즌 42위 보상이 지급 대기로 표시됩니다. 전투 버튼은 숨겨집니다."],
        ["타워 재입장", "휘장 100개와 메달 10개를 한 번 지급합니다. 재입장 결과 팝업에서 지급량을 확인합니다."],
        ["새 시즌", "30일, 입장권 6장, 성장 재료 0/100, 강화 효과 없음으로 시작합니다. 기록은 없으며 1층을 선택합니다."],
        ["지급 확인", "랭킹 보상 팝업에 이전 시즌 42위 보상 지급 완료와 보유 재화를 표시합니다."],
    ], [107, 325], row_padding=8)
    label("이전 시즌 42위, 재입장 전 랭킹 보상 예시", MARGIN_X, 85, 9, MUTED)
    c.showPage()

    header("04 / 상태 검증", "검증 시나리오와 문자열 키",
           "시나리오를 바꿔 확인하고, 이전 상태 복원으로 시나리오 선택 또는 초기화 직전 상태를 되돌립니다.")
    bottom = flat_table(MARGIN_X, 379, ["검증 시나리오", "확인 내용"], [
        ["기본 진행", "16층 첫 클리어 시 휘장 20개, 성장 재료 8개, 17층 개방."],
        ["재료 상한 직전", "97/100에서 반복 전투 시 성장 재료 3개 지급."],
        ["재료 상한 도달", "성장 재료 0개, 첫 클리어 휘장은 20개 지급."],
        ["미션 재도전 가능", "20층 미션 완료 시 공격력 +8% 적용."],
        ["강화 효과 전부 획득", "모든 단계 획득, 4단계 공격력 +16%만 적용."],
        ["입장권 부족", "다음 층에 입장권 부족 표시, 전투 버튼 비활성화."],
        ["시즌 종료, 보상 대기", "다음 층에 시즌 종료 표시. 재입장 시 42위 보상 지급."],
        ["이전 시즌 보상 지급 완료", "휘장 100개, 메달 10개 보유 및 지급 완료 표시."],
    ], [151, 267], row_padding=7)
    keys_bottom = flat_table(MARGIN_X + 450, 379, ["문자열 키", "표본 용어"], [
        ["ui_tower_title", "타워"],
        ["ui_tower_floor_label", "선택 층"],
        ["ui_tower_rank_reward_open", "랭킹 보상"],
        ["ui_tower_season_remaining", "초기화까지 남은 시간"],
        ["ui_tower_repeat", "반복 전투"],
        ["ui_tower_next_attempt", "다음 층 도전"],
        ["ui_tower_effect_open", "타워 강화 효과"],
        ["ui_tower_effect_retry", "미션 재도전"],
        ["ui_tower_effect_complete", "타워 효과 전부 획득"],
    ], [203, 195], row_padding=6)

    check_top = min(bottom, keys_bottom) - 18
    label("재료 상한에서 전투 보상 확인", MARGIN_X, check_top, 10.5, INK, bold=True)
    label("재료 상한 직전 선택, 재료 97/100, 최고 기록 15층", MARGIN_X, check_top - 16, 9.5, MUTED)
    label("15층 반복 전투, 성장 재료 3개 지급, 재료 100/100", MARGIN_X, check_top - 31, 9.5, MUTED)
    label("결과를 닫고 16층 도전, 최초 보상 휘장 20개, 성장 재료 0개", MARGIN_X, check_top - 46, 9.5, MUTED)
    label("처음부터를 누르면 기본 진행 상태로 돌아갑니다.", MARGIN_X + 450, check_top, 9, MUTED)
    c.showPage()


def add_tower_resource_spec(c: canvas.Canvas, theme: str) -> None:
    accent = HexColor("#EBC576")
    marker_ink = HexColor("#3A2B16")
    prose = ParagraphStyle(
        "TowerResourceNote", fontName=FONT_REG, fontSize=11, leading=16, textColor=MUTED, wordWrap="CJK",
    )
    total = 6

    def label(text, x, y, size, color=INK, *, bold=False):
        c.setFont(FONT_BOLD if bold else FONT_REG, size)
        c.setFillColor(color)
        c.drawString(x, y, text)

    def line(x1, y, x2):
        c.setStrokeColor(BORDER)
        c.setLineWidth(.6)
        c.line(x1, y, x2, y)

    def marker(number, x, y):
        c.setFillColor(accent)
        c.circle(x, y, 8, stroke=0, fill=1)
        c.setFont(FONT_BOLD, 9)
        c.setFillColor(marker_ink)
        c.drawCentredString(x, y - 3.1, str(number))

    def header(case, title):
        if theme == "light":
            c.setFillColor(colors.white)
            c.rect(0, 0, PAGE_W, PAGE_H, stroke=0, fill=1)
        else:
            draw_background(c)
        label("타워 UI 리소스 기획서", MARGIN_X, 496, 23, bold=True)
        label(f"케이스 {case:02d} / {total:02d}", 783, 498, 10.5, MUTED, bold=True)
        line(MARGIN_X, 477, PAGE_W - MARGIN_X)
        label(title, MARGIN_X, 439, 18, bold=True)
        draw_footer(c, case, total)

    def screenshot(name, x, top, width, pins):
        image = ImageReader(str(TOWER_UI_SPEC_IMAGES / f"{name}.jpg"))
        native_w, native_h = image.getSize()
        height = width * native_h / native_w
        c.drawImage(image, x, top - height, width=width, height=height)
        for number, rel_x, rel_y, side in pins:
            target_x = x + rel_x * width
            target_y = top - rel_y * height
            badge_x = x - 14 if side == "left" else x + width + 14
            c.setStrokeColor(accent)
            c.setLineWidth(1.1)
            c.line(badge_x, target_y, target_x, target_y)
            c.setFillColor(accent)
            c.circle(target_x, target_y, 2.2, stroke=0, fill=1)
            marker(number, badge_x, target_y)
        return top - height

    def notes(title, note_rows, *, x=571, top=402, width=333, spacing=6, min_y=47):
        if title:
            label(title, x, top, 11, BLUE, bold=True)
            top -= 13
        for number, name, description in note_rows:
            line(x, top, x + width)
            marker(number, x + 9, top - 13)
            label(name, x + 26, top - 15.5, 11.5, bold=True)
            body = paragraph(description, prose)
            _, body_height = body.wrap(width - 26, PAGE_H)
            top -= 18 + body_height
            body.drawOn(c, x + 26, top)
            top -= spacing
        if top < min_y:
            raise ValueError(f"Tower UI resource notes cross their bottom margin: {top:.1f}")
        line(x, top, x + width)

    def card(case, title, image, caption, pins, rows, *, width, x, top=389, spacing=6):
        header(case, title)
        label(caption, x, top + 12, 10.5, MUTED, bold=True)
        screenshot(image, x, top, width, pins)
        notes("UI 요소 및 동작", rows, spacing=spacing)
        c.showPage()

    card(1, "타워 메인 화면", "overview", "16층 도전 가능", (
        (1, .7584, .0324, "right"), (2, .0138, .327, "left"), (3, .1671, .1567, "left"),
        (4, .9581, .1669, "right"), (5, .1646, .4562, "left"), (6, .9649, .5234, "right"),
        (7, .1719, .7638, "left"), (8, .9598, .8832, "right"),
    ), (
        (1, "입장권, 시즌", "보유 입장권과 시즌 종료까지 남은 시간을 표시합니다."),
        (2, "층 선택 목록", "층을 선택하면 상세를 갱신합니다. 화살표는 표시할 층을 이동합니다."),
        (3, "내 최고 기록", "이번 시즌에 클리어한 가장 높은 층을 표시합니다."),
        (4, "랭킹 보상 버튼", "순위별 보상과 지급 상태를 확인합니다."),
        (5, "선택 층 상세", "선택한 층의 상태, 최초 휘장과 반복 재료를 표시합니다."),
        (6, "시즌 성장 재료", "누적 수량, 시즌 상한, 추가 획득 가능량을 표시합니다."),
        (7, "강화 효과", "적용 중인 단계와 획득 상태를 표시합니다. 단계를 누르면 상세를 엽니다."),
        (8, "전투 버튼", "최고 기록 층 반복 전투 또는 다음 층 도전을 시작합니다."),
    ), width=456, x=75, spacing=4.5)

    header(2, "전투 결과")
    label("반복 전투, 재료 97/100", 111, 402, 10.5, MUTED, bold=True)
    screenshot("battle-result", 111, 390, 364, (
        (1, .038, .0949, "left"), (2, .9133, .4729, "right"),
    ))
    label("다음 층 최초 클리어, 재료 100/100", 111, 235, 10.5, MUTED, bold=True)
    screenshot("first-clear-cap", 111, 223, 364, (
        (3, .9133, .3989, "right"), (4, .9321, .8381, "right"), (5, .9594, .0754, "right"),
    ))
    notes("UI 요소 및 동작", (
        (1, "결과 제목", "실제로 전투를 진행한 층을 표시합니다."),
        (2, "반복 보상", "시즌 재료가 97/100이면 남은 한도만큼 3개를 표시합니다."),
        (3, "최초 클리어 보상", "성장 재료가 100/100이어도 최초 휘장 20개를 표시합니다. 성장 재료는 0개로 표시합니다."),
        (4, "보상 안내", "시즌 상한의 영향을 받은 경우 남은 한도만큼 지급했다는 문구를 표시합니다."),
        (5, "닫기", "결과 창을 닫고 선택한 층, 입장권, 재료가 갱신된 타워 화면으로 돌아갑니다."),
    ), spacing=11)
    c.showPage()

    card(3, "타워 강화 효과", "effects", "20층 미완료 미션", (
        (1, .9415, .1913, "right"), (2, .9368, .3032, "right"), (3, .9415, .7827, "right"),
        (4, .9227, .8751, "right"), (5, .9594, .0414, "right"),
    ), (
        (1, "선택한 효과", "선택한 미션 층과 보상 효과를 표시합니다. 20층의 예시 보상은 공격력 +8%입니다."),
        (2, "단계별 목록", "단계, 조건, 효과, 획득 상태를 표시합니다. 상태는 적용 중, 획득, 미획득으로 나뉩니다."),
        (3, "효과 적용 안내", "획득한 효과 가운데 가장 높은 단계 하나만 적용합니다."),
        (4, "미션 층으로 이동", "클리어한 층의 미완료 미션이고 시즌 진행 중일 때 표시합니다. 누르면 해당 층을 선택합니다."),
        (5, "닫기", "팝업을 닫고 팝업을 연 강화 효과 버튼으로 초점을 돌려줍니다."),
    ), width=354, x=116, spacing=10)

    card(4, "랭킹 보상", "rank", "이전 시즌 42위, 지급 대기", (
        (1, .9415, .1974, "right"), (2, .9368, .3698, "right"),
        (3, .9415, .9099, "right"), (4, .9594, .041, "right"),
    ), (
        (1, "보상 지급 상태", "시즌 진행 중에는 순위 확정 시점을 안내합니다. 종료 후에는 지급 대기 또는 지급 완료를 표시합니다."),
        (2, "순위 구간 보상", "순위별 휘장과 메달을 표시합니다. 예시 순위 42위는 11~100위 구간입니다."),
        (3, "보유 재화", "현재 보유 중인 휘장, 메달 수량을 표시합니다. 이전 시즌 보상은 타워 재입장 시 반영합니다."),
        (4, "닫기", "랭킹 보상 창을 닫고 타워 화면으로 돌아갑니다."),
    ), width=354, x=116, spacing=14)

    card(5, "타워 재입장 보상", "reentry-result", "이전 시즌 보상 지급", (
        (1, .0393, .0731, "left"), (2, .9133, .3859, "right"),
        (3, .9321, .8285, "right"), (4, .9594, .0754, "right"),
    ), (
        (1, "결과 제목", "시즌 종료 후 처음 재입장할 때 이전 시즌 보상 결과를 엽니다."),
        (2, "지급 재화", "42위 예시 보상인 휘장 100개와 메달 10개를 표시합니다. 같은 보상은 다시 지급하지 않습니다."),
        (3, "새 시즌 안내", "보상 지급 완료와 1층 도전을 안내합니다. 새 시즌은 30일, 입장권 6장, 재료 0/100으로 시작합니다."),
        (4, "닫기", "팝업을 닫으면 새 시즌 화면의 1층과 전투 버튼을 확인할 수 있습니다."),
    ), width=408, x=89, top=375, spacing=14)

    header(6, "전투 입장 제한")
    label("입장권 부족", 75, 402, 10.5, MUTED, bold=True)
    label("시즌 종료, 보상 지급 대기", 514, 402, 10.5, MUTED, bold=True)
    screenshot("blocked-ticket", 75, 388, 371, (
        (1, .0423, .3919, "left"), (2, .9512, .8741, "right"),
    ))
    screenshot("blocked-season", 514, 388, 371, (
        (3, .0455, .3919, "left"), (4, .9581, .8741, "right"),
    ))
    notes("", (
        (1, "층 상태", "입장권이 부족하다는 안내를 선택 층에 표시합니다."),
        (2, "전투 버튼", "반복 전투와 다음 층 도전 버튼을 비활성화합니다."),
    ), x=75, top=136, width=371, spacing=5, min_y=44)
    notes("", (
        (3, "층 상태", "시즌이 종료되었다는 안내를 선택 층에 표시합니다."),
        (4, "재입장 버튼", "기존 전투 버튼을 숨기고 타워 재입장 버튼을 표시합니다."),
    ), x=514, top=136, width=371, spacing=5, min_y=44)
    c.showPage()


def generate_one(output_path: Path, kind: str, theme: str) -> None:
    set_theme(theme)
    styles = build_styles()
    titles = {
        "battle": ("전투 모듈 테이블", "전투 효과 데이터의 대표 항목과 처리 규칙"),
        "combat-presentation": ("캐릭터 연출", "이기어검 제자리 공격, 전투 상태와 상태이상 연출"),
        "tactical": ("턴 제한 피해 측정 콘텐츠", "일일 피해 측정과 보상 정산 규칙"),
        "tower": ("타워", "층 진행, 보상, 미션, 시즌 정산과 UI"),
        "tower-ui": ("타워 UI 리소스 기획서", "화면별 UI 요소, 표시 조건과 버튼 동작"),
    }
    title, subject = titles[kind]
    output_path.parent.mkdir(parents=True, exist_ok=True)
    c = canvas.Canvas(str(output_path), pagesize=(PAGE_W, PAGE_H), pageCompression=1)
    c.setTitle(title)
    c.setAuthor("이남경")
    c.setSubject(subject)
    c.setKeywords("게임 기획, 전투 데이터, 콘텐츠 규칙")
    if kind == "battle":
        add_battle_pages(c, styles)
    elif kind == "combat-presentation":
        add_combat_presentation_pages(c, styles)
    elif kind == "tactical":
        add_tactical_pages(c, styles)
    elif kind == "tower":
        add_tower_pages(c, styles)
    elif kind == "tower-ui":
        add_tower_resource_spec(c, theme)
    else:
        raise ValueError(f"Unknown document kind: {kind}")
    c.save()


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate the technical portfolio PDFs in two themes.")
    parser.add_argument("output_dir", type=Path, help="Directory for the generated PDFs")
    args = parser.parse_args()
    register_fonts()
    output_dir = args.output_dir.resolve()
    for theme in ("dark", "light"):
        theme_dir = output_dir / theme
        generate_one(theme_dir / "combat-module-table.pdf", "battle", theme)
        generate_one(theme_dir / "combat-presentation.pdf", "combat-presentation", theme)
        generate_one(theme_dir / "turn-limit-damage-measure.pdf", "tactical", theme)
        generate_one(theme_dir / "tower.pdf", "tower", theme)
        generate_one(theme_dir / "tower-ui.pdf", "tower-ui", theme)


if __name__ == "__main__":
    main()
