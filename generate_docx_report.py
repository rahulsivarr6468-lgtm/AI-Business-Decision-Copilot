import os
import re
import docx
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn

def set_cell_background(cell, fill_hex):
    tcPr = cell._tc.get_or_add_tcPr()
    tcPr.append(parse_xml(f'<w:shd {nsdecls("w")} w:fill="{fill_hex}"/>'))

def set_cell_margins(cell, top=100, bottom=100, left=150, right=150):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = OxmlElement('w:tcMar')
    for m, val in [('top', top), ('bottom', bottom), ('left', left), ('right', right)]:
        node = OxmlElement(f'w:{m}')
        node.set(qn('w:w'), str(val))
        node.set(qn('w:type'), 'dxa')
        tcMar.append(node)
    tcPr.append(tcMar)

def set_table_borders(table, color="CCCCCC", sz="4", val="single"):
    tblPr = table._tbl.tblPr
    borders = parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        f'  <w:top w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'  <w:bottom w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'  <w:left w:val="none"/>'
        f'  <w:right w:val="none"/>'
        f'  <w:insideH w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'  <w:insideV w:val="none"/>'
        f'</w:tblBorders>'
    )
    tblPr.append(borders)

def build_docx_report():
    doc = Document()

    # Page Margins
    for section in doc.sections:
        section.top_margin = Inches(1.0)
        section.bottom_margin = Inches(1.0)
        section.left_margin = Inches(1.25)
        section.right_margin = Inches(1.0)
        section.different_first_page_header_footer = True

        # Add Page Numbering in Footer
        footer = section.footer
        f_p = footer.paragraphs[0]
        f_p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        f_run = f_p.add_run("AI Business Decision Copilot — Project Report")
        f_run.font.name = "Calibri"
        f_run.font.size = Pt(9)
        f_run.font.color.rgb = RGBColor(140, 150, 160)

    # Base Styles
    style_normal = doc.styles['Normal']
    style_normal.font.name = 'Times New Roman'
    style_normal.font.size = Pt(12)
    style_normal.font.color.rgb = RGBColor(30, 41, 59)
    style_normal.paragraph_format.line_spacing = 1.25
    style_normal.paragraph_format.space_after = Pt(6)

    # Read Markdown source
    md_path = r"c:\Users\RAHUL S\Documents\Project\AI_Business_Decision_Copilot_Project_Report.md"
    with open(md_path, "r", encoding="utf-8") as f:
        lines = f.readlines()

    # State tracking
    in_code_block = False
    code_lines = []
    in_table = False
    table_lines = []

    def flush_table(lines):
        if not lines:
            return
        # Parse table lines
        header_line = lines[0].strip()
        body_lines = [l.strip() for l in lines[2:] if l.strip()] # skip separator line

        headers = [c.strip() for c in header_line.strip('|').split('|')]
        rows_data = []
        for bl in body_lines:
            row = [c.strip().replace('<br>', '\n') for c in bl.strip('|').split('|')]
            if len(row) == len(headers):
                rows_data.append(row)
            elif len(row) < len(headers):
                row.extend([''] * (len(headers) - len(row)))
                rows_data.append(row)
            else:
                rows_data.append(row[:len(headers)])

        tbl = doc.add_table(rows=len(rows_data) + 1, cols=len(headers))
        tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
        tbl.autofit = False
        set_table_borders(tbl, color="CBD5E1", sz="6")

        # Header Row
        hdr_cells = tbl.rows[0].cells
        for idx, h_text in enumerate(headers):
            hdr_cells[idx].text = re.sub(r'\*\*(.*?)\*\*', r'\1', h_text)
            set_cell_background(hdr_cells[idx], "1E293B")
            set_cell_margins(hdr_cells[idx], top=120, bottom=120, left=150, right=150)
            p = hdr_cells[idx].paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            for run in p.runs:
                run.font.name = "Calibri"
                run.font.size = Pt(10.5)
                run.font.bold = True
                run.font.color.rgb = RGBColor(255, 255, 255)

        # Body Rows
        for r_idx, r_data in enumerate(rows_data):
            row_cells = tbl.rows[r_idx + 1].cells
            bg_color = "F8FAFC" if r_idx % 2 == 1 else "FFFFFF"
            for c_idx, val in enumerate(r_data):
                set_cell_background(row_cells[c_idx], bg_color)
                set_cell_margins(row_cells[c_idx], top=100, bottom=100, left=150, right=150)
                row_cells[c_idx].text = ""
                p = row_cells[c_idx].paragraphs[0]
                p.alignment = WD_ALIGN_PARAGRAPH.LEFT
                p.paragraph_format.line_spacing = 1.15
                p.paragraph_format.space_after = Pt(2)

                # Check for formatting (bold/italic)
                val_clean = val.replace('\\$', '$')
                add_formatted_runs(p, val_clean, base_font="Calibri", base_size=Pt(10))

        doc.add_paragraph().paragraph_format.space_after = Pt(6)

    def flush_code(lines):
        if not lines:
            return
        code_text = "".join(lines)
        tbl = doc.add_table(rows=1, cols=1)
        tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
        cell = tbl.rows[0].cells[0]
        set_cell_background(cell, "F1F5F9")
        set_cell_margins(cell, top=140, bottom=140, left=200, right=200)
        set_table_borders(tbl, color="CBD5E1", sz="4")
        cell.text = ""
        p = cell.paragraphs[0]
        p.paragraph_format.line_spacing = 1.05
        p.paragraph_format.space_after = Pt(0)
        run = p.add_run(code_text.strip())
        run.font.name = "Consolas"
        run.font.size = Pt(9.5)
        run.font.color.rgb = RGBColor(15, 23, 42)
        doc.add_paragraph().paragraph_format.space_after = Pt(6)

    def add_formatted_runs(paragraph, text, base_font="Times New Roman", base_size=Pt(11.5), bold_all=False):
        # Parses bold **text**, italic *text*, math $...$
        tokens = re.split(r'(\*\*.*?\*\*|\*.*?\*|\$.*?\$|`.*?`)', text)
        for token in tokens:
            if not token:
                continue
            run = paragraph.add_run()
            run.font.name = base_font
            run.font.size = base_size
            run.font.bold = bold_all

            if token.startswith('**') and token.endswith('**'):
                run.text = token[2:-2]
                run.font.bold = True
            elif token.startswith('*') and token.endswith('*'):
                run.text = token[1:-1]
                run.font.italic = True
            elif token.startswith('`') and token.endswith('`'):
                run.text = token[1:-1]
                run.font.name = "Consolas"
                run.font.size = Pt(10)
                run.font.color.rgb = RGBColor(194, 65, 12)
            elif token.startswith('$') and token.endswith('$'):
                run.text = token[1:-1]
                run.font.italic = True
                run.font.name = "Cambria Math"
            else:
                run.text = token.replace('\\$', '$')

    # Process line by line
    idx = 0
    while idx < len(lines):
        line = lines[idx]
        stripped = line.strip()

        # Code block handling
        if stripped.startswith("```"):
            if in_code_block:
                in_code_block = False
                flush_code(code_lines)
                code_lines = []
            else:
                in_code_block = True
                code_lines = []
            idx += 1
            continue

        if in_code_block:
            code_lines.append(line)
            idx += 1
            continue

        # Table handling
        if stripped.startswith("|") and stripped.endswith("|"):
            in_table = True
            table_lines.append(line)
            idx += 1
            continue
        else:
            if in_table:
                in_table = False
                flush_table(table_lines)
                table_lines = []

        # Empty lines
        if not stripped:
            idx += 1
            continue

        # Check for Page Breaks before Major Chapters
        if stripped.startswith("# CHAPTER") or stripped.startswith("# Chapter") or stripped.startswith("## TABLE OF CONTENTS") or stripped.startswith("## ABSTRACT") or stripped.startswith("# APPENDICES"):
            doc.add_page_break()

        # Headings
        if stripped.startswith("# "):
            title_text = stripped[2:].strip()
            p = doc.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER if "PROJECT REPORT" in title_text or "BACHELOR" in title_text else WD_ALIGN_PARAGRAPH.LEFT
            p.paragraph_format.space_before = Pt(16)
            p.paragraph_format.space_after = Pt(10)
            p.paragraph_format.keep_with_next = True
            add_formatted_runs(p, title_text, base_font="Arial", base_size=Pt(16), bold_all=True)
            idx += 1
            continue

        if stripped.startswith("## "):
            h2_text = stripped[3:].strip()
            p = doc.add_paragraph()
            p.paragraph_format.space_before = Pt(14)
            p.paragraph_format.space_after = Pt(6)
            p.paragraph_format.keep_with_next = True
            add_formatted_runs(p, h2_text, base_font="Arial", base_size=Pt(13.5), bold_all=True)
            idx += 1
            continue

        if stripped.startswith("### "):
            h3_text = stripped[4:].strip()
            p = doc.add_paragraph()
            p.paragraph_format.space_before = Pt(10)
            p.paragraph_format.space_after = Pt(4)
            p.paragraph_format.keep_with_next = True
            add_formatted_runs(p, h3_text, base_font="Arial", base_size=Pt(12), bold_all=True)
            idx += 1
            continue

        if stripped.startswith("#### "):
            h4_text = stripped[5:].strip()
            p = doc.add_paragraph()
            p.paragraph_format.space_before = Pt(8)
            p.paragraph_format.space_after = Pt(3)
            p.paragraph_format.keep_with_next = True
            add_formatted_runs(p, h4_text, base_font="Arial", base_size=Pt(11), bold_all=True)
            idx += 1
            continue

        # Horizontal Rule
        if stripped in ["---", "***", "___"]:
            # Horizontal divider line via thin table
            t_sep = doc.add_table(rows=1, cols=1)
            t_sep.alignment = WD_TABLE_ALIGNMENT.CENTER
            set_cell_background(t_sep.rows[0].cells[0], "E2E8F0")
            t_sep.rows[0].cells[0].paragraphs[0].paragraph_format.space_after = Pt(1)
            p_space = doc.add_paragraph()
            p_space.paragraph_format.space_after = Pt(4)
            idx += 1
            continue

        # Bullet List Items
        if stripped.startswith("- ") or stripped.startswith("* "):
            bullet_text = stripped[2:].strip()
            p = doc.add_paragraph(style='List Bullet')
            p.paragraph_format.space_after = Pt(3)
            p.paragraph_format.line_spacing = 1.15
            add_formatted_runs(p, bullet_text, base_font="Times New Roman", base_size=Pt(11.5))
            idx += 1
            continue

        # Numbered List Items
        match_num = re.match(r'^(\d+)\.\s+(.*)', stripped)
        if match_num:
            num_val = match_num.group(1)
            num_text = match_num.group(2)
            p = doc.add_paragraph(style='List Number')
            p.paragraph_format.space_after = Pt(3)
            p.paragraph_format.line_spacing = 1.15
            add_formatted_runs(p, num_text, base_font="Times New Roman", base_size=Pt(11.5))
            idx += 1
            continue

        # Figure Caption
        if stripped.startswith("*Figure ") or stripped.startswith("_Figure "):
            fig_text = stripped.strip("*_ ")
            p = doc.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p.paragraph_format.space_before = Pt(4)
            p.paragraph_format.space_after = Pt(10)
            run = p.add_run(fig_text)
            run.font.name = "Arial"
            run.font.size = Pt(10)
            run.font.bold = True
            run.font.italic = True
            run.font.color.rgb = RGBColor(71, 85, 105)
            idx += 1
            continue

        # Standard Paragraph
        p = doc.add_paragraph()
        p.paragraph_format.line_spacing = 1.25
        p.paragraph_format.space_after = Pt(6)
        # Check if text is centered (like cover page titles)
        if "Submitted in partial fulfillment" in stripped or "BACHELOR OF ENGINEERING" in stripped:
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        add_formatted_runs(p, stripped, base_font="Times New Roman", base_size=Pt(11.5))
        idx += 1

    # Final check on open table or code
    if in_table:
        flush_table(table_lines)
    if in_code_block:
        flush_code(code_lines)

    # Save Document
    out_docx_path = r"c:\Users\RAHUL S\Documents\Project\AI_Business_Decision_Copilot_Project_Report.docx"
    doc.save(out_docx_path)
    print(f"Successfully generated DOCX report at: {out_docx_path}")

if __name__ == "__main__":
    build_docx_report()
