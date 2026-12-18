"""Generate Yash_Apar_Resume.pdf from portfolio data.

Recreates public/files/Yash_Apar_Resume.pdf from local-sync/content.json when
available, falling back to built-in portfolio defaults. Re-run after edits:
    python scripts/generate_resume.py
"""
import json
import os

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (
    BaseDocTemplate,
    Frame,
    HRFlowable,
    Paragraph,
    PageTemplate,
    Spacer,
    Table,
    TableStyle,
)

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(BASE, "public", "files", "Yash_Apar_Resume.pdf")
SYNC_JSON = os.path.join(BASE, "local-sync", "content.json")

# --- defaults ---
NAME = "Yash Apar"
TITLE = "Information Technology Engineering Student"
CONTACT = "yash.apar@aecc.ac.in | +91 83081 92748 | Chikhli, Maharashtra, India"
LINKS = "github.com/rajkumar70 | linkedin.com/in/yashapar"

CATEGORY_LABELS = {
    "languages": "Programming Languages",
    "frontend": "Frontend",
    "backend": "Backend",
    "databases": "Databases",
    "analytics": "Data Analytics",
    "tools": "Tools",
}

SKILLS = {
    "Programming Languages": [
        ("Python", "Intermediate"), ("C", "Intermediate"), ("C++", "Intermediate"),
        ("Java", "Intermediate"), ("JavaScript", "Intermediate"), ("TypeScript", "Beginner"),
    ],
    "Frontend": [("HTML", "Intermediate"), ("CSS", "Intermediate"), ("React.js", "Beginner"), ("JSX", "Beginner")],
    "Backend": [("Node.js", "Beginner"), ("Express.js", "Beginner")],
    "Databases": [("SQL", "Intermediate"), ("MySQL", "Intermediate"), ("MongoDB", "Beginner")],
    "Data Analytics": [("Power BI", "Intermediate"), ("Microsoft Excel", "Intermediate"), ("Data Analytics", "Intermediate")],
    "Tools": [("Git", "Intermediate"), ("GitHub", "Intermediate")],
}

PROJECTS = [
    {
        "title": "ACET Attendance Management System",
        "meta": "Full-Stack Developer | 2024",
        "points": [
            "Developed full-stack attendance web application (Python, Django, SQLite) for Anuradha College of Engineering and Technology",
            "Built student registration, course management, attendance tracking and reporting modules",
        ],
        "tech": "Python, Django, HTML, CSS, JavaScript, SQLite",
    },
    {
        "title": "Next-Gen College Website - Royal Imperial College",
        "meta": "Frontend Developer & UI Designer | 2023",
        "points": [
            "Built responsive college website with modern UI/UX and dynamic content management",
            "Designed comprehensive navigation and course information architecture for institutional showcase",
        ],
        "tech": "React.js, Node.js, Express.js, HTML, CSS, JavaScript",
    },
    {
        "title": "OpenAI Gemini - API Integration Project",
        "meta": "Backend Developer & AI Integration | 2024",
        "points": [
            "Integrated OpenAI Gemini API with custom prompt engineering and response optimization",
            "Built Flask backend service for AI API interactions",
        ],
        "tech": "Python, OpenAI API, Gemini API, Flask, JavaScript",
    },
]

EDUCATION = [
    {
        "title": "Bachelor of Engineering (B.E.) - Information Technology",
        "meta": "Anuradha College of Engineering & Technology, Chikhli | 2024-2028",
        "points": [
            "Third-year B.E. (IT) student; strong foundation in software development, web technologies and programming",
            "Active in academic projects, technical events and lab administration",
        ],
    },
    {
        "title": "ITI - Computer Operator and Programming Assistant (COPA)",
        "meta": "Government Industrial Training Institute (GITI), Buldhana | Completed",
        "points": [
            "Vocational training in programming fundamentals, operating systems and office automation",
            "Hands-on computer hardware troubleshooting, data management and networking basics",
        ],
    },
]

CERTIFICATIONS = [
    ("Technology Job Simulation", "Deloitte / Forage"),
    ("Python Essentials 1", "Cisco Networking Academy"),
    ("Fundamentals of Cybersecurity I", "Cisco Networking Academy"),
    ("MongoDB Basics for Students", "MongoDB University"),
    ("MongoDB Overview: Core Concepts and Architecture", "MongoDB University"),
    ("Introduction to Gen AI", "Unstop"),
    ("Cloud Computing with AI", "Unstop"),
    ("Node JS", "Unstop"),
    ("30 Days Power BI Micro Course", "SkillCourse"),
]


def load_from_sync():
    global NAME, TITLE, CONTACT, LINKS, SKILLS, PROJECTS, EDUCATION, CERTIFICATIONS
    if not os.path.exists(SYNC_JSON):
        return
    try:
        with open(SYNC_JSON, "r", encoding="utf-8") as fh:
            data = json.load(fh)
    except Exception:
        return

    profile = data.get("profile") or {}
    contact = data.get("contact") or {}
    if profile.get("name"):
        NAME = profile["name"]
    if profile.get("title"):
        TITLE = profile["title"]
    if contact:
        CONTACT = " | ".join(
            x for x in [contact.get("email"), contact.get("phone"), contact.get("location")] if x
        )
        LINKS = " | ".join(x for x in [contact.get("github"), contact.get("linkedin")] if x)

    if isinstance(data.get("skills"), list) and data["skills"]:
        grouped = {}
        for sk in data["skills"]:
            cat = CATEGORY_LABELS.get(sk.get("category", ""), sk.get("category", "Other").title())
            lvl = (sk.get("level") or "intermediate").title()
            grouped.setdefault(cat, []).append((sk.get("name", ""), lvl))
        SKILLS = grouped

    if isinstance(data.get("projects"), list) and data["projects"]:
        PROJECTS = [
            {
                "title": p.get("title", ""),
                "meta": " | ".join(x for x in [p.get("role"), p.get("timeframe")] if x),
                "points": p.get("achievements") or ([p.get("description")] if p.get("description") else []),
                "tech": ", ".join(p.get("technologies") or []),
            }
            for p in data["projects"]
        ]

    if isinstance(data.get("education"), list) and data["education"]:
        EDUCATION = [
            {
                "title": f"{e.get('degree', '')} - {e.get('branch', '')}".strip(" -"),
                "meta": " | ".join(x for x in [e.get("institution"), e.get("duration")] if x),
                "points": e.get("achievements") or [],
            }
            for e in data["education"]
        ]

    if isinstance(data.get("certifications"), list) and data["certifications"]:
        CERTIFICATIONS = [(c.get("title", ""), c.get("issuer", "")) for c in data["certifications"]]


ACCENT = colors.HexColor("#4F46E5")
DARK = colors.HexColor("#111827")
GRAY = colors.HexColor("#6B7280")
LINE = colors.HexColor("#D1D5DB")

S_NAME = ParagraphStyle("name", fontName="Helvetica-Bold", fontSize=22, textColor=DARK, leading=26)
S_TITLE = ParagraphStyle("title", fontName="Helvetica", fontSize=11, textColor=ACCENT, leading=15)
S_CONTACT = ParagraphStyle("contact", fontName="Helvetica", fontSize=9, textColor=GRAY, leading=13)
S_SECTION = ParagraphStyle("section", fontName="Helvetica-Bold", fontSize=11, textColor=DARK, leading=14,
                            spaceBefore=4)
S_BODY = ParagraphStyle("body", fontName="Helvetica", fontSize=9.5, textColor=DARK, leading=13)
S_META = ParagraphStyle("meta", fontName="Helvetica-Oblique", fontSize=8.5, textColor=GRAY, leading=12)
S_CELL = ParagraphStyle("cell", fontName="Helvetica", fontSize=9, textColor=DARK, leading=12)


def section_header(label):
    return [
        Paragraph(label.upper(), S_SECTION),
        HRFlowable(width="100%", thickness=0.8, color=LINE, spaceAfter=4, spaceBefore=0),
    ]


def build():
    load_from_sync()
    story = [
        Paragraph(NAME, S_NAME),
        Paragraph(TITLE, S_TITLE),
        Spacer(1, 2),
        Paragraph(CONTACT, S_CONTACT),
        Paragraph(LINKS, S_CONTACT),
    ]

    story += section_header("Skills")
    rows = []
    for category, items in SKILLS.items():
        rows.append([Paragraph(f"<b>{category}</b>", S_CELL),
                     Paragraph("   ".join(f"{n} ({lvl})" for n, lvl in items), S_CELL)])
    t = Table(rows, colWidths=[38 * mm, 129 * mm])
    t.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("TOPPADDING", (0, 0), (-1, -1), 2.5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 2.5),
        ("TEXTCOLOR", (0, 0), (0, -1), DARK),
    ]))
    story += [t, Spacer(1, 6)]

    story += section_header("Projects")
    for p in PROJECTS:
        story.append(Paragraph(p["title"], S_BODY))
        if p["meta"]:
            story.append(Paragraph(p["meta"], S_META))
        for pt in p["points"]:
            story.append(Paragraph(f"- {pt}", ParagraphStyle("li", parent=S_BODY, leftIndent=8)))
        if p["tech"]:
            story.append(Paragraph(f"<font color='#6B7280'><i>{p['tech']}</i></font>", S_BODY))
        story.append(Spacer(1, 4))

    story += section_header("Education")
    for e in EDUCATION:
        story.append(Paragraph(e["title"], S_BODY))
        if e["meta"]:
            story.append(Paragraph(e["meta"], S_META))
        for pt in e["points"]:
            story.append(Paragraph(f"- {pt}", ParagraphStyle("li2", parent=S_BODY, leftIndent=8)))
        story.append(Spacer(1, 4))

    story += section_header("Certifications")
    cert_rows = []
    for i in range(0, len(CERTIFICATIONS), 2):
        chunk = CERTIFICATIONS[i:i + 2]
        cells = [Paragraph(f"{c[0]} - {c[1]}", S_CELL) for c in chunk]
        if len(cells) == 1:
            cells.append("")
        cert_rows.append(cells)
    ct = Table(cert_rows, colWidths=[88 * mm, 88 * mm])
    ct.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("TOPPADDING", (0, 0), (-1, -1), 1.5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 1.5),
        ("LINEBELOW", (0, 0), (-1, -2), 0.3, colors.HexColor("#F3F4F6")),
    ]))
    story.append(ct)

    frame = Frame(15 * mm, 15 * mm, A4[0] - 30 * mm, A4[1] - 30 * mm, id="resume")
    doc = BaseDocTemplate(OUT, pagesize=A4, title=f"{NAME} - Resume",
                          author=NAME, subject="Resume")
    doc.addPageTemplates([PageTemplate("resume", [frame])])
    doc.build(story)
    print(f"wrote {OUT} ({os.path.getsize(OUT)} bytes)")


if __name__ == "__main__":
    build()
