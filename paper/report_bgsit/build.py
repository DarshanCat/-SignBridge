"""Builds paper/report_bgsit/SignBridge_Phase2_Report.docx in the layout of the BGSIT Phase-1 report (chapter pages, numbered sections in capitals, a header with the
project title and the academic year, a footer with the department and the page number, "Fig 4.1:" captions below figures, tables with captions above).

    python paper/report_bgsit/build.py            build the Word file, then update its fields (contents, lists of figures and tables) with Word and export a PDF.
                                                   Needs python-docx; Word only for the field update (use --no-word to skip it).

Content markup in paper/report_bgsit/content/*.md (lines):
    # TITLE        chapter (numbered automatically: CHAPTER 1, TITLE)       #! TITLE   unnumbered chapter-like page (Abstract, References, Appendix)
    ## Title      section (1.1 TITLE)         ### Title   subsection (1.1.1 TITLE)
    plain lines    paragraph (consecutive lines are joined)       - item   bullet       1. item   numbered item (typed numbers)
    ```            fenced code block
    ![Caption](relative/path.png){w=5.8}        figure from the repository root, caption below as "Fig 4.1: Caption"
    Table: Caption                               followed by a pipe table (header, separator, rows); caption above as "Table 4.1: Caption"
    <<<PB>>>       page break           [[text]]   highlighted placeholder to fill in
    Inline: **bold**  *italic*  `code`
Rule checked at build time: no em dash and no double hyphen outside code blocks.
"""
import re
import subprocess
import sys
from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK, WD_TAB_ALIGNMENT, WD_COLOR_INDEX
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

HERE = Path(__file__).parent
ROOT = HERE.parents[1]
CONTENT = HERE / "content"
OUT = HERE / "SignBridge_Phase2_Report.docx"
OUT_APP = HERE / "SignBridge_Phase2_Appendices.docx"
TITLE = "SignBridge: Bidirectional Indian Sign Language Translation System Using MediaPipe, Deep Sequence Models and 3D Avatar Animation"
YEAR = "2026-27"
REPORT_KIND = "PHASE-2 PROJECT REPORT"
USE_WORD = "--no-word" not in sys.argv
FONT = "Times New Roman"


# ------------------------------------------------------------------ low level helpers
def shade(cell, color):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), color)
    tcPr.append(shd)


def add_field(par, instr, placeholder=""):
    def mk(kind):
        r = par.add_run()
        c = OxmlElement("w:fldChar")
        c.set(qn("w:fldCharType"), kind)
        r._r.append(c)
        return r

    mk("begin")
    r = par.add_run()
    t = OxmlElement("w:instrText")
    t.set(qn("xml:space"), "preserve")
    t.text = f" {instr} "
    r._r.append(t)
    mk("separate")
    par.add_run(placeholder)
    mk("end")


def border(par, side, size=6):
    pPr = par._p.get_or_add_pPr()
    b = OxmlElement("w:pBdr")
    e = OxmlElement(f"w:{side}")
    e.set(qn("w:val"), "single")
    e.set(qn("w:sz"), str(size))
    e.set(qn("w:space"), "4")
    e.set(qn("w:color"), "000000")
    b.append(e)
    pPr.append(b)


def page_numbering(section, fmt, start):
    sectPr = section._sectPr
    for old in sectPr.findall(qn("w:pgNumType")):
        sectPr.remove(old)
    p = OxmlElement("w:pgNumType")
    p.set(qn("w:fmt"), fmt)
    p.set(qn("w:start"), str(start))
    sectPr.append(p)


def style_font(style, size, bold=False, italic=False):
    style.font.name = FONT
    style.font.size = Pt(size)
    style.font.bold = bold
    style.font.italic = italic
    style.font.color.rgb = RGBColor(0, 0, 0)
    rpr = style.element.get_or_add_rPr()
    rf = rpr.find(qn("w:rFonts"))
    if rf is None:
        rf = OxmlElement("w:rFonts")
        rpr.append(rf)
    for a in ("w:ascii", "w:hAnsi", "w:eastAsia", "w:cs"):
        rf.set(qn(a), FONT)
    for a in ("w:asciiTheme", "w:hAnsiTheme", "w:eastAsiaTheme", "w:cstheme"):  # theme fonts would override the names above
        if rf.get(qn(a)) is not None:
            del rf.attrib[qn(a)]


def setup_styles(doc):
    st = doc.styles
    n = st["Normal"]
    style_font(n, 12)
    n.paragraph_format.line_spacing = 1.4
    n.paragraph_format.space_after = Pt(6)
    n.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    for name, size, before, after in (("Heading 1", 16, 0, 12), ("Heading 2", 14, 12, 6), ("Heading 3", 12, 10, 4)):
        s = st[name]
        style_font(s, size, bold=True)
        s.paragraph_format.space_before = Pt(before)
        s.paragraph_format.space_after = Pt(after)
        s.paragraph_format.keep_with_next = True
        s.paragraph_format.line_spacing = 1.15
        s.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER if name == "Heading 1" else WD_ALIGN_PARAGRAPH.LEFT
    from docx.enum.style import WD_STYLE_TYPE
    for name in ("Figure Caption", "Table Caption"):
        s = st.add_style(name, WD_STYLE_TYPE.PARAGRAPH)
        s.base_style = st["Normal"]
        style_font(s, 11, bold=True)
        s.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
        s.paragraph_format.line_spacing = 1.15
        s.paragraph_format.space_before = Pt(4)
        s.paragraph_format.space_after = Pt(10)
        s.paragraph_format.keep_with_next = name == "Table Caption"
    for name in ("TOC 1", "TOC 2", "TOC 3"):
        if name in [x.name for x in st]:
            style_font(st[name], 12)
            st[name].paragraph_format.line_spacing = 1.15
            st[name].paragraph_format.space_after = Pt(3)
            st[name].paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT
    code = st.add_style("Code Block", WD_STYLE_TYPE.PARAGRAPH)
    code.base_style = st["Normal"]
    code.font.name = "Courier New"
    code.font.size = Pt(9.5)
    code.paragraph_format.line_spacing = 1.0
    code.paragraph_format.space_after = Pt(0)
    code.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT


INLINE = re.compile(r"(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|`[^`]+`|\[\[[^\]]+\]\])")


def add_inline(par, text, size=None, bold=False):
    for part in INLINE.split(text):
        if not part:
            continue
        if part.startswith("**") and part.endswith("**"):
            r = par.add_run(part[2:-2])
            r.bold = True
        elif part.startswith("`") and part.endswith("`"):
            r = par.add_run(part[1:-1])
            r.font.name = "Courier New"
            r.font.size = Pt((size or 12) - 1.5)
        elif part.startswith("[[") and part.endswith("]]"):
            r = par.add_run("[" + part[2:-2] + "]")
            r.bold = True
            r.font.highlight_color = WD_COLOR_INDEX.YELLOW
        elif part.startswith("*") and part.endswith("*") and len(part) > 2:
            r = par.add_run(part[1:-1])
            r.italic = True
        else:
            r = par.add_run(part)
        if bold:
            r.bold = True
        if size:
            r.font.size = Pt(size)


# ------------------------------------------------------------------ document assembly
class Builder:
    def __init__(self):
        self.doc = Document()
        setup_styles(self.doc)
        s = self.doc.sections[0]
        s.page_width, s.page_height = Cm(21.0), Cm(29.7)
        s.top_margin, s.bottom_margin = Cm(2.8), Cm(2.5)
        s.left_margin, s.right_margin = Cm(3.0), Cm(2.5)
        self.chapter = 0
        self.sec = 0
        self.sub = 0
        self.fig = 0
        self.tab = 0
        self.placeholders = 0

    # ---- front matter
    def centered(self, text, size=12, bold=True, before=0, after=6, italic=False):
        p = self.doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_before = Pt(before)
        p.paragraph_format.space_after = Pt(after)
        p.paragraph_format.line_spacing = 1.15
        for part in INLINE.split(text):
            if not part:
                continue
            if part.startswith("[[") and part.endswith("]]"):
                r = p.add_run("[" + part[2:-2] + "]")
                r.font.highlight_color = WD_COLOR_INDEX.YELLOW
                self.placeholders += 1
            else:
                r = p.add_run(part)
            r.bold = bold
            r.italic = italic
            r.font.size = Pt(size)
        return p

    def title_page(self):
        self.centered("[[Affiliating university name]]", 14, True, 0, 4)
        self.centered("BGS INSTITUTE OF TECHNOLOGY (BGSIT), B G NAGARA", 15, True, 0, 4)
        self.centered("DEPARTMENT OF COMPUTER SCIENCE AND ENGINEERING", 13, True, 0, 30)
        self.centered(REPORT_KIND, 15, True, 0, 18)
        self.centered("on", 12, False, 0, 14, True)
        self.centered(TITLE.upper(), 16, True, 0, 30)
        self.centered("Submitted in partial fulfilment of the requirements for the award of the degree of", 12, False, 0, 4, True)
        self.centered("BACHELOR OF ENGINEERING IN COMPUTER SCIENCE AND ENGINEERING", 12, True, 0, 26)
        self.centered("Submitted by", 12, False, 0, 6, True)
        self.centered("[[Student 1 name, USN]]", 12, True, 0, 2)
        self.centered("[[Student 2 name, USN]]", 12, True, 0, 2)
        self.centered("[[Student 3 name, USN]]", 12, True, 0, 2)
        self.centered("[[Student 4 name, USN]]", 12, True, 0, 24)
        self.centered("Under the guidance of", 12, False, 0, 6, True)
        self.centered("[[Guide name, designation, department]]", 12, True, 0, 26)
        self.centered(f"Academic year {YEAR}", 13, True, 0, 0)
        self.doc.add_page_break()

    def simple_page(self, heading, paragraphs, signatures=False):
        self.centered(heading, 16, True, 0, 14)
        for t in paragraphs:
            p = self.doc.add_paragraph()
            add_inline(p, t)
        if signatures:
            self.doc.add_paragraph()
            t = self.doc.add_table(rows=1, cols=3)
            t.alignment = WD_TABLE_ALIGNMENT.CENTER
            for c, txt in zip(t.rows[0].cells, ("[[Guide name]]\nProject guide", "[[HOD name]]\nHead of the Department", "[[Principal name]]\nPrincipal")):
                c.paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.CENTER
                for i, line in enumerate(txt.split("\n")):
                    q = c.paragraphs[0] if i == 0 else c.add_paragraph()
                    q.alignment = WD_ALIGN_PARAGRAPH.CENTER
                    add_inline(q, line, size=11, bold=(i == 0))
        self.doc.add_page_break()

    def toc_page(self, heading, instr, brk=True):
        self.centered(heading, 16, True, 0, 14)
        p = self.doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        add_field(p, instr, "Right-click and choose Update field (the list is filled when the file is opened in Word).")
        if brk:
            self.doc.add_page_break()

    # ---- content
    def chapter_heading(self, title, numbered=True):
        if self.chapter > 0:
            self.doc.add_page_break()
        if numbered:
            self.chapter += 1
            self.sec = self.sub = self.fig = self.tab = 0
            p = self.doc.add_paragraph(style="Heading 1")
            p.add_run(f"CHAPTER {self.chapter}")
            p.add_run().add_break(WD_BREAK.LINE)
            p.add_run(title.upper())
        else:
            p = self.doc.add_paragraph(style="Heading 1")
            p.add_run(title.upper())

    def section_heading(self, title):
        self.sec += 1
        self.sub = 0
        self.doc.add_paragraph(f"{self.chapter}.{self.sec} {title.upper()}", style="Heading 2")

    def subsection_heading(self, title):
        self.sub += 1
        self.doc.add_paragraph(f"{self.chapter}.{self.sec}.{self.sub} {title.upper()}", style="Heading 3")

    def paragraph(self, text):
        p = self.doc.add_paragraph()
        add_inline(p, text)

    def bullet(self, text):
        p = self.doc.add_paragraph()
        p.paragraph_format.left_indent = Cm(1.0)
        p.paragraph_format.first_line_indent = Cm(-0.5)
        p.paragraph_format.space_after = Pt(3)
        p.add_run("•  ")
        add_inline(p, text)

    def numbered(self, num, text):
        p = self.doc.add_paragraph()
        p.paragraph_format.left_indent = Cm(1.0)
        p.paragraph_format.first_line_indent = Cm(-0.7)
        p.paragraph_format.space_after = Pt(3)
        p.add_run(f"{num}.  ")
        add_inline(p, text)

    def code(self, lines):
        for ln in lines:
            p = self.doc.add_paragraph(style="Code Block")
            p.paragraph_format.left_indent = Cm(0.8)
            p.add_run(ln if ln else " ")
        self.doc.add_paragraph().paragraph_format.space_after = Pt(2)

    def figure(self, caption, path, width):
        full = ROOT / path
        if not full.is_file():
            raise SystemExit(f"figure not found: {path}")
        self.fig += 1
        p = self.doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.keep_with_next = True
        p.paragraph_format.line_spacing = 1.0
        p.add_run().add_picture(str(full), width=Cm(width))
        c = self.doc.add_paragraph(style="Figure Caption")
        c.add_run(f"Fig {self.chapter}.{self.fig}: {caption}")

    def table(self, caption, rows):
        self.tab += 1
        c = self.doc.add_paragraph(style="Table Caption")
        c.add_run(f"Table {self.chapter}.{self.tab}: {caption}")
        ncols = len(rows[0])
        t = self.doc.add_table(rows=len(rows), cols=ncols)
        t.style = "Table Grid"
        t.alignment = WD_TABLE_ALIGNMENT.CENTER
        for i, row in enumerate(rows):
            for j, val in enumerate(row):
                cell = t.cell(i, j)
                par = cell.paragraphs[0]
                par.alignment = WD_ALIGN_PARAGRAPH.LEFT
                par.paragraph_format.line_spacing = 1.0
                par.paragraph_format.space_after = Pt(1)
                add_inline(par, val, size=10, bold=(i == 0))
                if i == 0:
                    shade(cell, "D9E2F3")
        sp = self.doc.add_paragraph()
        sp.paragraph_format.space_after = Pt(4)

    # ---- sections and numbering
    def start_main(self, front=True):
        if front:
            front_sec = self.doc.sections[-1]
            page_numbering(front_sec, "lowerRoman", 1)
            front_sec.different_first_page_header_footer = True
            fp = front_sec.footer.paragraphs[0]
            fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
            add_field(fp, "PAGE", "i")
            main = self.doc.add_section(WD_SECTION.NEW_PAGE)
        else:
            main = self.doc.sections[0]
        main.different_first_page_header_footer = False
        page_numbering(main, "decimal", 1)
        main.header.is_linked_to_previous = False
        main.footer.is_linked_to_previous = False
        hp = main.header.paragraphs[0]
        hp.text = ""
        hp.style = self.doc.styles["Normal"]
        hp.alignment = WD_ALIGN_PARAGRAPH.LEFT
        hp.paragraph_format.line_spacing = 1.0
        hp.paragraph_format.tab_stops.add_tab_stop(Cm(15.5), WD_TAB_ALIGNMENT.RIGHT)
        r = hp.add_run("Sign Bridge: Bidirectional Indian Sign Language Translation System Using MediaPipe, Deep Sequence Models and 3D Avatar Animation\t" + YEAR)
        r.font.size, r.font.name, r.bold = Pt(10), FONT, True
        border(hp, "bottom")
        fp = main.footer.paragraphs[0]
        fp.text = ""
        fp.style = self.doc.styles["Normal"]
        fp.alignment = WD_ALIGN_PARAGRAPH.LEFT
        fp.paragraph_format.line_spacing = 1.0
        fp.paragraph_format.tab_stops.add_tab_stop(Cm(15.5), WD_TAB_ALIGNMENT.RIGHT)
        border(fp, "top")
        r = fp.add_run("Dept. CS&E, BGSIT, BG Nagara\tPage ")
        r.font.size, r.font.name = Pt(10), FONT
        add_field(fp, "PAGE", "1")
        for run in fp.runs:
            run.font.size, run.font.name = Pt(10), FONT


# ------------------------------------------------------------------ content parsing
def check_rules(name, line, in_code):
    if in_code:
        return
    if "—" in line:
        raise SystemExit(f"{name}: em dash found: {line[:80]}")
    if "--" in line:
        raise SystemExit(f"{name}: double hyphen found: {line[:80]}")


def render(b: Builder, path: Path):
    lines = path.read_text(encoding="utf-8").split("\n")
    para: list[str] = []
    in_code = False
    code: list[str] = []
    i = 0

    def flush():
        if para:
            b.paragraph(" ".join(para))
            para.clear()

    while i < len(lines):
        raw = lines[i].rstrip()
        check_rules(path.name, raw, in_code)
        if raw.startswith("```"):
            if in_code:
                b.code(code)
                code = []
            else:
                flush()
            in_code = not in_code
        elif in_code:
            code.append(lines[i].rstrip("\n"))
        elif raw == "<<<PB>>>":
            flush()
            b.doc.add_page_break()
        elif raw.startswith("#! "):
            flush()
            b.chapter_heading(raw[3:], numbered=False)
        elif raw.startswith("# "):
            flush()
            b.chapter_heading(raw[2:])
        elif raw.startswith("## "):
            flush()
            b.section_heading(raw[3:])
        elif raw.startswith("### "):
            flush()
            b.subsection_heading(raw[4:])
        elif raw.startswith("!["):
            flush()
            m = re.match(r"!\[(.*?)\]\((.*?)\)(?:\{w=([\d.]+)\})?", raw)
            b.figure(m.group(1), m.group(2), float(m.group(3) or 14))
        elif raw.startswith("Table:"):
            flush()
            cap = raw[6:].strip()
            rows = []
            j = i + 1
            while j < len(lines) and lines[j].strip().startswith("|"):
                cells = [c.strip() for c in lines[j].strip().strip("|").split("|")]
                if not all(re.fullmatch(r":?-{2,}:?", c) or c == "---" for c in cells):
                    rows.append(cells)
                j += 1
            b.table(cap, rows)
            i = j - 1
        elif raw.startswith("- "):
            flush()
            b.bullet(raw[2:])
        elif re.match(r"^\d+\. ", raw):
            flush()
            n, rest = raw.split(". ", 1)
            b.numbered(n, rest)
        elif raw == "":
            flush()
        else:
            para.append(raw)
        i += 1
    flush()


def main():
    b = Builder()
    b.title_page()
    # certificate, declaration, acknowledgement (placeholders to fill)
    b.simple_page("CERTIFICATE", [
        "This is to certify that the project work entitled **" + TITLE + "** is a bonafide work carried out by [[Student names and USNs]] in partial fulfilment of the requirements for the award of the degree of Bachelor of Engineering in Computer Science and Engineering of [[affiliating university]] during the academic year " + YEAR + ". It is certified that all corrections and suggestions indicated for internal assessment have been incorporated in the report. The project report satisfies the academic requirements in respect of the project work prescribed for the degree.",
    ], signatures=True)
    b.simple_page("DECLARATION", [
        "We hereby declare that the project work entitled **" + TITLE + "** has been carried out by us under the guidance of [[guide name]], Department of Computer Science and Engineering, BGS Institute of Technology, and is submitted in partial fulfilment of the requirements for the degree of Bachelor of Engineering. The work is original, and the results have not been submitted to any other university or institution for any degree. The data and datasets used belong to their respective authors and are credited in the references.",
        "[[Student names, USNs and signatures]]",
    ])
    b.simple_page("ACKNOWLEDGEMENT", [
        "We express our sincere gratitude to our guide [[guide name]] for the guidance, encouragement and valuable suggestions during this project. We thank the Head of the Department, [[HOD name]], and the Principal, [[Principal name]], and the management of BGS Institute of Technology for providing the facilities needed to complete this work. We thank the authors of the INCLUDE dataset, whose public videos made this project possible, and the authors of the open-source tools used in it. We also thank our friends and family for their constant support.",
    ])
    for f in sorted(CONTENT.glob("00_abstract.md")):
        render(b, f)
    b.doc.add_page_break()
    b.toc_page("TABLE OF CONTENTS", 'TOC \\o "1-3" \\h \\z \\u')
    b.toc_page("LIST OF FIGURES", 'TOC \\h \\z \\t "Figure Caption,1"')
    b.toc_page("LIST OF TABLES", 'TOC \\h \\z \\t "Table Caption,1"', brk=False)
    b.start_main()
    for f in sorted(CONTENT.glob("*.md")):
        if f.name.startswith("00_") or f.name.startswith("09_"):  # the appendices are a separate file
            continue
        render(b, f)
    b.doc.core_properties.title = TITLE
    b.doc.core_properties.author = ""
    b.doc.save(OUT)
    print(f"wrote {OUT} (chapters {b.chapter}, placeholders on the title page {b.placeholders})")
    # appendices as their own short document with the same header and footer
    a = Builder()
    a.start_main(front=False)
    for f in sorted(CONTENT.glob("09_*.md")):
        render(a, f)
    a.doc.core_properties.title = TITLE + " (appendices)"
    a.doc.core_properties.author = ""
    a.doc.save(OUT_APP)
    print(f"wrote {OUT_APP}")
    if USE_WORD:
        ps = HERE.parent / "report" / "update_fields.ps1"
        for target in (OUT, OUT_APP):
            res = subprocess.run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", str(ps), str(target)], capture_output=True, text=True)
            print(res.stdout.strip() or res.stderr.strip())


if __name__ == "__main__":
    main()
