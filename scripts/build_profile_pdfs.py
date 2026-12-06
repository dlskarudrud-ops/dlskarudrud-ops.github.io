"""Build public profile PDFs from their HTML sources (lxml and ReportLab)."""

from __future__ import annotations

import argparse
import os
from pathlib import Path
import re
from tempfile import NamedTemporaryFile
from urllib.parse import unquote, urljoin, urlsplit
from xml.sax.saxutils import escape, quoteattr

from lxml import html
from reportlab.lib.colors import HexColor
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    BaseDocTemplate, CondPageBreak, Frame, HRFlowable, Image, PageBreak,
    PageTemplate, Paragraph, Spacer, Table, TableStyle,
)


ROOT = Path(__file__).resolve().parents[1]
SITE = "https://dlskarudrud-ops.github.io/"
SOURCES = {
    "resume": "resume.html",
    "career": "documents/career.html",
    "fire-vow": "projects/fire-vow.html",
    "unreleased-project": "projects/unreleased-project.html",
}
DEFAULT_DOCUMENTS = ("resume", "career", "unreleased-project")
PALETTES = {
    "dark": ("#15151A", "#202127", "#F4EDE3", "#C8BFB4", "#E2AC66", "#47413C"),
    "light": ("#F8F5EF", "#FFFDF8", "#24201C", "#514740", "#855316", "#D8CDBF"),
}
PROFILE_PALETTES = {
    "dark": ("#111419", "#161C24", "#ECF0F5", "#ADB9C8", "#79BCF2", "#344355"),
    "light": ("#FFFFFF", "#F3F7FC", "#17202D", "#4A5767", "#255C93", "#C9D5E2"),
}
SKIP = {"nav", "script", "style", "button", "video", "iframe", "canvas", "svg", "details"}
CARD_CLASSES = {"flow", "split", "pipeline", "pillars", "gallery", "stat-row", "fact-strip", "page-hero__figures"}
UI_CLASSES = {"page-hero__crumb", "case-footer", "case-toc-mobile"}
TRANSLATION = str.maketrans({"·": ",", "ㆍ": ",", "—": "-", "–": "-", "‑": "-"})


def clean(text):
    text = re.sub(r"\s+", " ", text.translate(TRANSLATION))
    return re.sub(r"\s+,\s*", ", ", text)


def classes(node):
    return set(node.get("class", "").split())


def source_text(node):
    return clean(" ".join(node.itertext())).strip()


def register_fonts(font_dir):
    pdfmetrics.registerFont(TTFont("Profile", font_dir / "malgun.ttf"))
    pdfmetrics.registerFont(TTFont("ProfileBold", font_dir / "malgunbd.ttf"))
    pdfmetrics.registerFontFamily("Profile", normal="Profile", bold="ProfileBold")


class Profile:
    def __init__(self, slug, theme):
        self.slug = slug
        self.source = ROOT / SOURCES[slug]
        self.url = urljoin(SITE, self.source.relative_to(ROOT).as_posix())
        self.theme = theme
        self.use_flat_rows = slug != "fire-vow"
        palettes = PROFILE_PALETTES if self.use_flat_rows else PALETTES
        self.background, self.surface, self.ink, self.muted, self.accent, self.rule = map(
            HexColor, palettes[theme]
        )
        self.portrait = slug == "resume"
        self.page_size = A4 if self.portrait else (960, 540)
        self.margin = 42 if self.portrait else 54
        self.width = self.page_size[0] - self.margin * 2
        self.styles = self.make_styles()
        self.title = ""
        self.author = ""

    def make_styles(self):
        size = 10.3 if self.portrait else 12 if self.slug == "unreleased-project" else 13
        return {
            name: ParagraphStyle(
                name, fontName="ProfileBold" if bold else "Profile",
                fontSize=font_size, leading=leading, textColor=color,
                spaceBefore=before, spaceAfter=after, keepWithNext=following,
                alignment=alignment, wordWrap="CJK",
            )
            for name, font_size, leading, color, bold, before, after, following, alignment in [
                ("h1", 34, 41, self.ink, True, 0, 6, True, 0),
                ("h2", 20 if self.portrait else 26, 27 if self.portrait else 34,
                 self.ink, True, 7, 6, True, 0),
                ("h3", size + 2, size + 5, self.ink, True, 4, 4, True, 0),
                ("h4", size + 1, size + 4, self.ink, True, 3, 4, True, 0),
                ("sub", 16, 22, self.accent, True, 0, 6, True, 0),
                ("lede", size + 1, size + 7, self.ink, False, 0, 11, False, 0),
                ("body", size, size + 4, self.ink, False, 0, 5, False, 0),
                ("bullet", size, size + 3, self.ink, False, 0, 2, False, 0),
                ("meta", size - 1, size + 3, self.muted, False, 0, 4, False, 0),
                ("date", size - 1, size + 5, self.muted, False, 0, 0, False, 0),
                ("eyebrow", size - 2, size + 2, self.accent, True, 2, 4, True, 0),
                ("cell", size - 0.7, size + 4, self.ink, False, 0, 0, False, 0),
                ("key", size - 0.7, size + 4, self.accent, True, 0, 0, False, 0),
                ("caption", size - 1, size + 4, self.muted, False, 0, 3, False, TA_CENTER),
            ]
        }

    def link(self, href):
        if not href or href.startswith("#"):
            return None
        url = urljoin(self.url, href)
        bits = urlsplit(url)
        if bits.path.lower().endswith(".pdf"):
            return None
        return url if bits.scheme in ("https", "http", "mailto", "tel") else None

    def inline(self, node):
        content = [escape(clean(node.text or ""))]
        for child in node:
            if not isinstance(child.tag, str):
                content.append(escape(clean(child.tail or "")))
                continue
            body = self.inline(child)
            if child.tag == "br":
                content.append("<br/>")
            elif child.tag in {"strong", "b", "code", "em"}:
                content.append(f"<b>{body}</b>")
            elif child.tag in {"a", "button"}:
                url = self.node_link(child)
                if url:
                    color = self.accent.hexval().replace("0x", "#")
                    content.append(f"<font color={quoteattr(color)}>{body}</font>")
                elif child.tag == "a" and not urlsplit(child.get("href", "")).path.lower().endswith(".pdf"):
                    content.append(body)
            elif child.tag not in SKIP:
                content.append(body)
            content.append(escape(clean(child.tail or "")))
        return "".join(content).strip()

    def paragraph(self, node, style="body"):
        return Paragraph(self.inline(node), self.styles[style])

    def image(self, node, width, max_height):
        src = urlsplit(node.get("src", ""))
        if src.scheme or src.netloc or not src.path:
            raise ValueError(f"Expected a local figure in {self.source.name}: {node.get('src')}")
        path = (self.source.parent / unquote(src.path)).resolve()
        if not path.is_relative_to(ROOT / "assets"):
            raise ValueError(f"Figure must be a public asset: {src.path}")
        natural_width, natural_height = ImageReader(str(path)).getSize()
        scale = min(width / natural_width, max_height / natural_height)
        result = Image(str(path), width=natural_width * scale, height=natural_height * scale)
        result.hAlign = "CENTER"
        return result

    def figure(self, node, width, height):
        illustrations = [self.image(img, width, height) for img in node.iter("img")]
        caption = node.find("figcaption")
        if caption is not None:
            illustrations += [Spacer(1, 5), self.paragraph(caption, "caption")]
        return illustrations

    def card_row(self, cards, width, ordered=False):
        if not cards:
            return []
        gap = 18 if ordered else 9
        card_width = (width - gap * (len(cards) - 1)) / len(cards)
        cells = []
        for card in cards:
            if cells:
                cells.append(Paragraph("→", self.styles["key"]) if ordered else "")
            cells.append(card)
        column_widths = [gap if index % 2 else card_width for index in range(len(cells))]
        commands = [
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("ALIGN", (0, 0), (-1, -1), "CENTER"),
            ("TOPPADDING", (0, 0), (-1, -1), 9),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
            ("LEFTPADDING", (0, 0), (-1, -1), 10),
            ("RIGHTPADDING", (0, 0), (-1, -1), 10),
        ]
        if self.use_flat_rows:
            commands.extend([
                ("LINEABOVE", (0, 0), (-1, 0), .55, self.rule),
                ("LEFTPADDING", (0, 0), (-1, 0), 0),
            ])
        else:
            for index in range(0, len(cells), 2):
                commands.extend([
                    ("BACKGROUND", (index, 0), (index, 0), self.surface),
                    ("BOX", (index, 0), (index, 0), .6, self.rule),
                    ("LINEABOVE", (index, 0), (index, 0), 1.2, self.accent),
                ])
        for index in range(1, len(cells), 2):
            commands.extend([
                ("VALIGN", (index, 0), (index, 0), "MIDDLE"),
                ("LEFTPADDING", (index, 0), (index, 0), 3 if ordered else 0),
                ("RIGHTPADDING", (index, 0), (index, 0), 0),
            ])
        table = Table([cells], colWidths=column_widths)
        table.setStyle(TableStyle(commands))
        return [table, Spacer(1, 10)]

    def definition(self, node):
        return [self.paragraph(c, "key" if c.tag == "dt" else "meta")
                for c in node if c.tag in {"dt", "dd"}]

    def ruled_rows(self, rows, width, label_width, padding=7):
        if not rows:
            return []
        table = Table(rows, colWidths=[label_width, width - label_width], hAlign="LEFT")
        table.setStyle(TableStyle([
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("LEFTPADDING", (0, 0), (-1, -1), 0),
            ("RIGHTPADDING", (0, 0), (0, -1), 12),
            ("RIGHTPADDING", (1, 0), (1, -1), 0),
            ("TOPPADDING", (0, 0), (-1, -1), padding),
            ("BOTTOMPADDING", (0, 0), (-1, -1), padding),
            ("LINEABOVE", (0, 0), (-1, -1), .55, self.rule),
            ("LINEBELOW", (0, -1), (-1, -1), .55, self.rule),
        ]))
        return [table, Spacer(1, 9)]

    def definitions(self, node, width, columns=None):
        groups = [
            self.definition(c) for c in node if c.tag == "div" and c.find("dt") is not None
        ]
        if not groups:
            entries = self.definition(node)
            groups = [entries[index:index + 2] for index in range(0, len(entries), 2)]
        if self.use_flat_rows:
            label_width = min(width * .29, 150)
            rows = [(group[0], group[1:]) for group in groups if group]
            return self.ruled_rows(rows, width, label_width, padding=4 if self.portrait else 7)
        if columns:
            column_count = columns
        elif self.portrait:
            column_count = 2
        elif "deflist" in classes(node):
            column_count = 3 if self.slug == "unreleased-project" else 2
        else:
            column_count = min(len(groups), 5)
        result = []
        if column_count:
            for index in range(0, len(groups), column_count):
                result.extend(self.card_row(groups[index:index + column_count], width))
        return result

    def table(self, node, width):
        rows = node.xpath("./tr | ./thead/tr | ./tbody/tr | ./tfoot/tr")
        if not rows:
            return []
        row_width = max(sum(int(c.get("colspan", 1)) for c in row) for row in rows)
        sizes = [1] * row_width
        if row_width == 2:
            sizes = [0.25, 0.75]
        elif row_width == 4:
            sizes = [0.24, 0.16, 0.11, 0.49]
        data, spans = [], []
        for y, row in enumerate(rows):
            cells = []
            for cell in row:
                span = int(cell.get("colspan", 1))
                if span > 1:
                    spans.append(("SPAN", (len(cells), y), (len(cells) + span - 1, y)))
                cells.extend([self.paragraph(cell, "key" if cell.tag == "th" else "cell")] + [""] * (span - 1))
            data.append(cells)
        header_rows = len(node.xpath("./thead/tr"))
        table = Table(data, colWidths=[width * ratio / sum(sizes) for ratio in sizes], repeatRows=header_rows)
        commands = [
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("LEFTPADDING", (0, 0), (-1, -1), 10),
            ("RIGHTPADDING", (0, 0), (-1, -1), 10),
            ("LINEBELOW", (0, 0), (-1, -1), .5, self.rule),
        ] + spans
        if not self.use_flat_rows:
            commands.append(("BOX", (0, 0), (-1, -1), .6, self.rule))
        if header_rows:
            commands.append(("LINEABOVE", (0, 0), (-1, 0), .55, self.rule) if self.use_flat_rows
                            else ("BACKGROUND", (0, 0), (-1, header_rows - 1), self.surface))
        table.setStyle(TableStyle(commands))
        caption = node.find("caption")
        return ([self.paragraph(caption, "eyebrow")] if caption is not None else []) + [table, Spacer(1, 10)]

    def hero(self, node, related_links=()):
        heading = node.find(".//h1")
        self.title = source_text(heading)
        title = self.paragraph(heading, "h1")
        eyebrow = node.xpath(".//*[contains(concat(' ',normalize-space(@class),' '),' eyebrow ')]")
        subtitle = node.find(".//p[@class='page-hero__sub']")
        lede = node.find(".//p[@class='page-hero__lede']")
        upper = [self.paragraph(eyebrow[0], "eyebrow")] if eyebrow else []
        upper.append(title)
        if subtitle is not None:
            upper.append(self.paragraph(subtitle, "sub"))
        for metadata in node.xpath(".//p[contains(concat(' ', normalize-space(@class), ' '), ' meta ')]"):
            upper.append(self.paragraph(metadata, "meta"))
        if lede is not None:
            upper.append(self.paragraph(lede, "lede"))
        figure = node.find(".//figure")
        for stats in node.xpath(".//dl[contains(@class,'page-hero__figures')]"):
            upper += self.definitions(stats, self.width * .56 - 13 if figure is not None else self.width)

        links = self.hero_links(node, related_links)
        if figure is not None and not self.portrait:
            row = Table([[upper, self.figure(figure, self.width * .44 - 14, 240) + [Spacer(1, 8)] + links]],
                        colWidths=[self.width * .56, self.width * .44])
            row.setStyle(TableStyle([
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (0, 0), 0),
                ("RIGHTPADDING", (0, 0), (0, 0), 13),
                ("TOPPADDING", (0, 0), (-1, -1), 0),
            ]))
            upper = [row, Spacer(1, 12)]
            links = []

        for group in node.xpath(".//dl[not(contains(@class,'page-hero__figures'))]"):
            upper += self.definitions(group, self.width)
        return upper + links

    def hero_links(self, node, related_links):
        anchors = [anchor for anchor in node.iter("a", "button")
                   if "btn" in classes(anchor) and self.node_link(anchor)
                   and not any(parent.tag == "nav" for parent in anchor.iterancestors())]
        links_by_url = {self.node_link(anchor): self.inline(anchor)
                        for anchor in [*anchors, *related_links]}
        links = list(links_by_url.values())
        if not links:
            return []
        return [
            Paragraph(" &nbsp; &nbsp; ".join(links), self.styles["key"]), Spacer(1, 9)
        ]

    def node_link(self, element):
        return self.link(element.get("href") or element.get("data-pdf-href"))

    def resume_entries(self, entries, width):
        label_width = width * .23
        rows = []
        for entry in entries:
            header = entry.find("div[@class='resume-entry__head']")
            date = header.find("span[@class='resume-entry__meta']")
            body = [self.paragraph(header.find("h3"), "h3")]
            for node in entry:
                if node is not header:
                    body.extend(self.blocks(node, width - label_width))
            rows.append((self.paragraph(date, "date"), body))
        return self.ruled_rows(rows, width, label_width, padding=5)

    def note(self, node, width):
        if self.use_flat_rows:
            return [
                HRFlowable(width="100%", thickness=.55, color=self.rule, spaceBefore=5, spaceAfter=7),
                self.paragraph(node, "meta"),
            ]
        return self.card_row([[self.paragraph(node)]], width)

    def blocks(self, node, width):
        if not isinstance(node.tag, str):
            return []
        kind, labels = node.tag, classes(node)
        if kind == "button" and self.node_link(node):
            return [self.paragraph(node, "key")]
        if kind in SKIP or labels & UI_CLASSES or node.get("hidden") is not None:
            return []
        if "print-hide" in labels and (kind == "section" or not any(self.node_link(a) for a in node.iter("a", "button"))):
            return []
        if node.get("aria-hidden") == "true":
            return []

        if kind in {"h2", "h3", "h4", "h5", "h6"}:
            return [self.paragraph(node, kind if kind in self.styles else "h4")]
        if kind == "p":
            if not self.inline(node):
                return []
            if "callout" in labels:
                return self.note(node, width)
            if labels & {"case-section__lede", "pullquote"}:
                return [self.paragraph(node, "lede")]
            if "meta" in labels or any("doc-block__label" in classes(parent) for parent in node.iterancestors()):
                return [self.paragraph(node, "meta")]
            return [self.paragraph(node)]
        if kind == "span":
            if "pillars__num" in labels and source_text(node).isdigit():
                return []
            return [self.paragraph(node, "eyebrow" if labels & {
                "eyebrow", "pillars__num", "pipeline__label"
            } else "meta")] if source_text(node) else []
        if kind == "a":
            return [self.paragraph(node, "key")] if self.node_link(node) else []
        if kind == "blockquote":
            return self.note(node, width)
        if kind in {"ul", "ol"}:
            items = []
            for index, item in enumerate(node.findall("li"), 1):
                marker = f"{index}." if kind == "ol" else "-"
                items.append(Paragraph(f"{marker} &nbsp;{self.inline(item)}", self.styles["bullet"]))
            return items + [Spacer(1, 4)]
        if kind == "dl":
            return self.definitions(node, width)
        if kind == "table":
            return self.table(node, width)
        if kind == "figure":
            return self.figure(node, width, 228) + [Spacer(1, 8)]
        if kind == "img":
            return [self.image(node, width, 228), Spacer(1, 8)]
        if labels & CARD_CLASSES:
            cards = self.cards(node, width)
            if cards:
                return cards
        if "resume-entry" in labels:
            return self.resume_entries([node], width)
        if node.get("id") == "scope" and self.slug == "unreleased-project":
            heading = node.find(".//h2")
            body = node.find("div[@class='doc-block__body']")
            if heading is not None and body is not None:
                return [self.paragraph(heading, "h3")] + self.children(body, width)
        if "doc-block" in labels or "case-section" in labels:
            return [CondPageBreak(103)] + self.children(node, width)
        if kind in {"strong", "b", "small", "code", "time"} or (
            kind == "div" and not len(node) and source_text(node)
        ):
            return [self.paragraph(node, "meta")]
        return self.children(node, width)

    def cards(self, node, width):
        entries = [entry for entry in node if isinstance(entry.tag, str)]
        if not entries or len(entries) > 5:
            return []
        columns = len(entries)
        ordered = bool(classes(node) & {"flow", "pipeline"}) and not any(
            ancestor.get("id") == "balance" for ancestor in node.iterancestors()
        )
        gap = 18 if ordered else 9
        inner_width = (width - gap * (columns - 1)) / columns - 20
        cells = [self.figure(entry, inner_width, 226) if entry.tag == "figure"
                 else self.children(entry, inner_width) for entry in entries]
        return self.card_row(cells, width, ordered=ordered)

    def children(self, node, width):
        return [block for child in node for block in self.blocks(child, width)]

    def decorate(self, canvas, document):
        width, height = self.page_size
        margin = self.margin
        canvas.saveState()
        canvas.setFillColor(self.background)
        canvas.rect(0, 0, width, height, stroke=0, fill=1)
        canvas.setFillColor(self.muted if self.use_flat_rows else self.accent)
        canvas.setFont("ProfileBold", 9)
        if self.use_flat_rows and document.page > 1:
            canvas.drawString(margin, height - 31, self.title)
        elif not self.use_flat_rows:
            canvas.rect(margin, height - 28, 23, 2, stroke=0, fill=1)
            canvas.drawString(margin + 31, height - 31, self.title)
        canvas.setStrokeColor(self.rule)
        canvas.setLineWidth(.6)
        canvas.line(margin, 33, width - margin, 33)
        canvas.setFont("Profile", 8.5)
        canvas.setFillColor(self.muted)
        canvas.drawRightString(width - margin, 18, f"{document.page:02}")
        canvas.restoreState()

    def fire_section(self, section):
        story = [PageBreak()]
        section_id = section.get("id")
        for child in section:
            if section_id == "balance" and (
                child.get("id") == "daily-survival-budget"
                or (child.tag == "header" and child.find("h3") is not None)
            ):
                story.append(PageBreak())
            if section_id == "world" and child.tag == "figure":
                story.extend(self.figure(child, self.width, 227) + [Spacer(1, 10)])
            elif section_id == "world" and child.tag == "dl":
                story.extend(self.definitions(child, self.width, 4))
            else:
                if section_id == "world" and child.tag == "h3":
                    story.append(PageBreak())
                    story.append(self.paragraph(child, "h2"))
                    continue
                story.extend(self.blocks(child, self.width))
        return story

    def resume_sections(self, sections):
        experience = next((section for section in sections if section.get("id") == "experience"), None)
        story = []
        for section in sections:
            if section is experience:
                label = section.find("div[@class='doc-block__label']")
                if label is not None:
                    story.extend(self.blocks(label, self.width))
                story.extend(self.resume_entries(list(section.iter("article")), self.width))
                continue
            story.extend(self.blocks(section, self.width))
        return story

    def document_story(self, main):
        hero = next((section for section in main.iter("section") if "page-hero" in classes(section)), None)
        if hero is None:
            raise ValueError(f"{self.source.name} has no page hero")
        if self.slug == "fire-vow":
            footer = main.xpath(".//*[contains(concat(' ', normalize-space(@class), ' '), ' case-footer ')]")
            links = [a for element in footer for a in element.iter("a")
                     if urlsplit(a.get("href", "")).netloc == "store.steampowered.com"]
            story = self.hero(hero, links)
            for section in main.xpath(".//article[contains(@class,'case-body')]/section"):
                story.extend(self.fire_section(section))
        else:
            story = self.hero(hero)
            sections = [section for section in main.iter("section") if section is not hero]
            top_sections = [section for section in sections
                            if not any(parent in sections for parent in section.iterancestors())]
            if self.slug == "career":
                for section in top_sections:
                    if section.get("id") not in {"live", "contact"}:
                        story.append(PageBreak())
                    story.extend(self.blocks(section, self.width))
            elif self.slug == "resume":
                story.extend(self.resume_sections(top_sections))
            elif top_sections:
                for section in top_sections:
                    if section.get("id") == "structure":
                        story.append(PageBreak())
                    story.extend(self.blocks(section, self.width))
            else:
                for child in main:
                    if child is not hero:
                        story.extend(self.blocks(child, self.width))
        return story

    def build(self, output):
        tree = html.fromstring(self.source.read_text(encoding="utf-8"), base_url=self.url)
        main = tree.find(".//main")
        author = tree.xpath(".//meta[@name='author']/@content")
        self.author = clean(author[0]) if author else "이남경"
        story = self.document_story(main)
        width, height = self.page_size
        frame = Frame(self.margin, 48, self.width, height - 97, leftPadding=0,
                      bottomPadding=0, rightPadding=0, topPadding=0)
        frames = PageTemplate(id="Profile", frames=[frame], onPage=self.decorate)
        output.parent.mkdir(parents=True, exist_ok=True)
        with NamedTemporaryFile(suffix=".pdf", dir=output.parent, delete=False) as temporary:
            staged = Path(temporary.name)
        try:
            document = BaseDocTemplate(str(staged), pageTemplates=[frames], pagesize=(width, height),
                                       title=self.title, author=self.author, invariant=1, pageCompression=1)
            document.build(story)
            staged.replace(output)
        finally:
            staged.unlink(missing_ok=True)
        return document.page


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("documents", nargs="*", metavar="DOCUMENT",
                        help="default: " + ", ".join(DEFAULT_DOCUMENTS))
    parser.add_argument("--theme", choices=PALETTES, action="append")
    parser.add_argument("--font-dir", type=Path, default=Path(os.environ.get("WINDIR", "C:/Windows")) / "Fonts")
    parser.add_argument("--output-dir", type=Path, default=ROOT / "pdf")
    args = parser.parse_args()
    for slug in args.documents:
        if slug not in SOURCES:
            parser.error(f"Unknown document: {slug}")
    register_fonts(args.font_dir)
    for slug in args.documents or DEFAULT_DOCUMENTS:
        for theme in args.theme or PALETTES:
            output = args.output_dir / theme / f"{slug}.pdf"
            count = Profile(slug, theme).build(output)
            print(f"{output} - {count} pages")


if __name__ == "__main__":
    main()
