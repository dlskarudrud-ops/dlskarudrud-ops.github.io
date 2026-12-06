"""Build the Fire Vow, Taimanin Squad and postmortem PDFs from their public HTML."""

from __future__ import annotations

import argparse
import os
from pathlib import Path
from xml.sax.saxutils import escape

from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import PageBreak, Paragraph, Spacer

from build_profile_pdfs import PALETTES, ROOT, SOURCES, Profile, classes, register_fonts


PROJECTS = {
    "fire-vow": "projects/fire-vow.html",
    "project-taimanin-squad": "projects/project-taimanin-squad.html",
    "postmortem": "documents/postmortem.html",
}


class ProjectDetail(Profile):
    def __init__(self, slug, theme):
        super().__init__(slug, theme)
        if slug == "postmortem":
            for key, defaults in [("body", (11, 14)), ("meta", (10, 13)), ("key", (10.8, 13.5))]:
                self.styles[key] = ParagraphStyle(
                    key, parent=self.styles[key], fontSize=defaults[0], leading=defaults[1],
                )

    def label(self, text):
        return Paragraph(escape(text), self.styles["eyebrow"])

    def definitions(self, node, width, columns=None):
        labels = classes(node)
        if labels & {"page-hero__figures", "fact-strip"} or self.slug == "project-taimanin-squad":
            groups = [self.definition(child) for child in node if child.tag == "div"]
            if groups:
                return self.card_row(groups, width)
        return super().definitions(node, width, columns)

    def cards(self, node, width):
        labels = classes(node)
        if "gallery" in labels and self.slug == "project-taimanin-squad":
            entries = node.findall("figure")
            figure_width = (width - 18) / len(entries) - 20
            return self.card_row([self.figure(figure, figure_width, 157) for figure in entries], width)
        if len(node) > 5 and (labels & {"pillars", "flow"}):
            ordered = "flow" in labels
            columns = 3 if ordered else 5
            gap = 18 if ordered else 9
            inner_width = (width - gap * (columns - 1)) / columns - 20
            entries = list(node)
            return [
                block
                for start in range(0, len(entries), columns)
                for block in self.card_row(
                    [self.children(entry, inner_width) for entry in entries[start:start + columns]],
                    width,
                    ordered=ordered,
                )
            ]
        return super().cards(node, width)

    def blocks(self, node, width):
        labels = classes(node)
        if node.tag == "figure" and "print-hide" in labels:
            return self.figure(node, width, 170)
        if "pm-case" in labels:
            rows = []
            label_width = width * .18
            for row in node:
                key, value = row
                words = [self.paragraph(part, "key" if part.tag == "b" else "meta") for part in key]
                rows.append((words, [self.paragraph(value)]))
            return self.ruled_rows(rows, width, label_width, padding=4)
        return super().blocks(node, width)

    def contact_line(self, main):
        footer = main.getroottree().find(".//footer")
        if footer is None:
            return []
        contact = [link.text_content().strip() for link in footer.iter("a")
                   if link.get("href", "").startswith(("mailto:", "tel:"))]
        return [self.label(", ".join(contact))] if contact else []

    def fire_story(self, main):
        story = []
        sections = main.xpath(".//article[contains(@class,'case-body')]/section")
        for section in sections:
            if section.get("id") == "production":
                story.append(PageBreak())
                for child in section:
                    if "pullquote" in classes(child):
                        story += [PageBreak(), self.label("Fire Vow: Dark Fantasy")]
                        story.append(self.paragraph(child, "h1"))
                    else:
                        story.extend(self.blocks(child, self.width))
                cover = main.find(".//figure[@class='page-hero__visual']")
                story.extend(self.figure(cover, self.width, 210))
                store = next(link for link in main.iter("a")
                             if "store.steampowered.com/app/4928070" in link.get("href", ""))
                story += [Spacer(1, 9), self.label(store.text_content().strip())]
                story.extend(self.contact_line(main))
            else:
                story.extend(self.fire_section(section))
        return story

    def taimanin_story(self, main):
        story = []
        for section in main.xpath(".//article[contains(@class,'case-body')]/section"):
            section_id = section.get("id")
            story.append(PageBreak())
            for child in section:
                labels = classes(child)
                if section_id == "content" and "table-wrap" in labels:
                    story += [PageBreak(), self.label("07, Content Systems")]
                if section_id == "pipeline" and "pullquote" in labels:
                    story.append(PageBreak())
                    story.append(self.paragraph(child, "h1"))
                else:
                    story.extend(self.blocks(child, self.width))
        return story + self.contact_line(main)

    def postmortem_story(self, main):
        story = []
        for section in main.xpath(".//section[contains(@class,'doc-block')]"):
            section_id = section.get("id")
            if section_id == "contact":
                story.extend([Spacer(1, 8), self.label("Contact"), *self.contact_line(main)])
                continue
            story.append(PageBreak())
            if section_id not in {"case-02", "case-03"}:
                story.extend(self.children(section, self.width))
                continue

            label, body = section
            story.extend(self.children(label, self.width))
            for child in body:
                if section_id == "case-02" and child.tag == "h4":
                    story += [PageBreak(), self.label("Case 02, Project_Taimanin Squad")]
                elif section_id == "case-03" and "split" in classes(child):
                    story += [PageBreak(), self.label("Case 03, 다음 원칙")]
                story.extend(self.blocks(child, self.width))
        return story

    def document_story(self, main):
        hero = next(section for section in main.iter("section") if "page-hero" in classes(section))
        story = [self.label(f"{self.author}, Content & Systems Designer"), *self.hero(hero)]
        if self.slug == "fire-vow":
            return story + self.fire_story(main)
        if self.slug == "project-taimanin-squad":
            return story + self.taimanin_story(main)
        return story + self.postmortem_story(main)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("documents", nargs="*", metavar="DOCUMENT")
    parser.add_argument("--theme", choices=PALETTES, action="append")
    parser.add_argument("--font-dir", type=Path, default=Path(os.environ.get("WINDIR", "C:/Windows")) / "Fonts")
    parser.add_argument("--output-dir", type=Path, default=ROOT / "pdf")
    args = parser.parse_args()
    SOURCES.update(PROJECTS)
    register_fonts(args.font_dir)
    for slug in args.documents or PROJECTS:
        if slug not in PROJECTS:
            parser.error(f"Unknown project detail: {slug}")
        for theme in args.theme or PALETTES:
            output = args.output_dir / theme / f"{slug}.pdf"
            count = ProjectDetail(slug, theme).build(output)
            print(f"{output} - {count} pages")


if __name__ == "__main__":
    main()
