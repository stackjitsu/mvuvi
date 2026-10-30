from __future__ import annotations

from pathlib import Path
from typing import Iterable

from PIL import Image
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_CONNECTOR, MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Inches, Pt

ROOT = Path(__file__).resolve().parents[1]
PRESENTATION_DIR = ROOT / "docs" / "presentations"
ASSETS = PRESENTATION_DIR / "assets"
OUTPUT = PRESENTATION_DIR / "Mvuvi-Hackathon-Presentation.pptx"

# Mvuvi's existing coastal palette, tuned for a light 16:9 presentation.
NAVY = "083B4C"
DEEP = "0A3C4B"
TEAL = "0F766E"
LAGOON = "DDF3ED"
PAPER = "F4FAF8"
WHITE = "FFFFFF"
INK = "153A43"
MUTED = "526C72"
BORDER = "C8D9D8"
SAND = "FFF4DF"
AMBER = "A75A16"
BLUE = "DCEEF4"
FONT = "Aptos"

SLIDE_W = 13.333
SLIDE_H = 7.5


def rgb(hex_color: str) -> RGBColor:
    return RGBColor.from_string(hex_color)


def set_background(slide, color: str) -> None:
    fill = slide.background.fill
    fill.solid()
    fill.fore_color.rgb = rgb(color)


def box(slide, x, y, w, h, fill, line=None, radius=True):
    shape_type = MSO_SHAPE.ROUNDED_RECTANGLE if radius else MSO_SHAPE.RECTANGLE
    shape = slide.shapes.add_shape(
        shape_type, Inches(x), Inches(y), Inches(w), Inches(h)
    )
    shape.fill.solid()
    shape.fill.fore_color.rgb = rgb(fill)
    shape.line.fill.background() if line is None else None
    if line:
        shape.line.color.rgb = rgb(line)
        shape.line.width = Pt(0.8)
    if radius:
        try:
            shape.adjustments[0] = 0.12
        except (IndexError, AttributeError):
            pass
    return shape


def line(slide, x1, y1, x2, y2, color=BORDER, width=1.0):
    shape = slide.shapes.add_connector(
        MSO_CONNECTOR.STRAIGHT,
        Inches(x1),
        Inches(y1),
        Inches(x2),
        Inches(y2),
    )
    shape.line.color.rgb = rgb(color)
    shape.line.width = Pt(width)
    return shape


def text(
    slide,
    value: str,
    x,
    y,
    w,
    h,
    size=16,
    color=INK,
    bold=False,
    font=FONT,
    align=PP_ALIGN.LEFT,
    valign=MSO_ANCHOR.TOP,
    margin=0,
    italic=False,
    hyperlink: str | None = None,
):
    shape = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = shape.text_frame
    tf.clear()
    tf.word_wrap = True
    tf.margin_left = Inches(margin)
    tf.margin_right = Inches(margin)
    tf.margin_top = Inches(margin)
    tf.margin_bottom = Inches(margin)
    tf.vertical_anchor = valign
    p = tf.paragraphs[0]
    p.alignment = align
    p.space_after = Pt(0)
    run = p.add_run()
    run.text = value
    run.font.name = font
    run.font.size = Pt(size)
    run.font.bold = bold
    run.font.italic = italic
    run.font.color.rgb = rgb(color)
    if hyperlink:
        run.hyperlink.address = hyperlink
    return shape


def add_rich_line(slide, parts, x, y, w, h, size=15, color=INK):
    shape = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = shape.text_frame
    tf.clear()
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = Inches(0)
    tf.margin_top = tf.margin_bottom = Inches(0)
    p = tf.paragraphs[0]
    p.space_after = Pt(0)
    for content, bold, part_color in parts:
        run = p.add_run()
        run.text = content
        run.font.name = FONT
        run.font.size = Pt(size)
        run.font.bold = bold
        run.font.color.rgb = rgb(part_color or color)
    return shape


def pill(slide, label, x, y, w, fill=LAGOON, color=TEAL, size=9.5, h=0.32):
    box(slide, x, y, w, h, fill, radius=True)
    text(
        slide,
        label,
        x + 0.09,
        y + 0.015,
        w - 0.18,
        h - 0.03,
        size=size,
        color=color,
        bold=True,
        valign=MSO_ANCHOR.MIDDLE,
    )


def bullet(
    slide,
    heading,
    body,
    x,
    y,
    w,
    color=TEAL,
    heading_size=16,
    body_size=12.2,
    heading_color=INK,
    body_color=MUTED,
):
    dot = slide.shapes.add_shape(
        MSO_SHAPE.OVAL, Inches(x), Inches(y + 0.08), Inches(0.12), Inches(0.12)
    )
    dot.fill.solid()
    dot.fill.fore_color.rgb = rgb(color)
    dot.line.fill.background()
    text(slide, heading, x + 0.25, y, w - 0.25, 0.28, size=heading_size, color=heading_color, bold=True)
    text(slide, body, x + 0.25, y + 0.33, w - 0.25, 0.68, size=body_size, color=body_color)


def card(slide, title, body, x, y, w, h, accent=TEAL, fill=WHITE, title_size=15, body_size=11.5):
    box(slide, x, y, w, h, fill, line=BORDER)
    box(slide, x, y, 0.07, h, accent, radius=False)
    text(slide, title, x + 0.24, y + 0.2, w - 0.44, 0.42, size=title_size, color=INK, bold=True)
    text(slide, body, x + 0.24, y + 0.72, w - 0.44, h - 0.9, size=body_size, color=MUTED)


def add_header(slide, eyebrow, title_value, subtitle=None, dark=False):
    fg = WHITE if dark else NAVY
    muted = "D7E8E9" if dark else MUTED
    text(slide, eyebrow.upper(), 0.62, 0.42, 6.0, 0.22, size=9.2, color=TEAL if not dark else "8FE0CF", bold=True)
    text(slide, title_value, 0.62, 0.76, 12.0, 0.62, size=28, color=fg, bold=True)
    if subtitle:
        text(slide, subtitle, 0.64, 1.46, 11.9, 0.52, size=13.2, color=muted)


def footer(slide, page, note="Mvuvi · Hackathon prototype"):
    line(slide, 0.62, 7.06, 12.72, 7.06, BORDER, 0.7)
    text(slide, note, 0.65, 7.12, 10.9, 0.19, size=8.3, color=MUTED)
    text(slide, f"{page:02d}", 12.0, 7.1, 0.6, 0.22, size=9, color=TEAL, bold=True, align=PP_ALIGN.RIGHT)


def contain_picture(slide, path: Path, x, y, w, h, border=True):
    with Image.open(path) as image:
        iw, ih = image.size
    ratio = iw / ih
    box_ratio = w / h
    if ratio >= box_ratio:
        draw_w = w
        draw_h = w / ratio
    else:
        draw_h = h
        draw_w = h * ratio
    px = x + (w - draw_w) / 2
    py = y + (h - draw_h) / 2
    if border:
        box(slide, x - 0.06, y - 0.06, w + 0.12, h + 0.12, WHITE, line=BORDER)
    return slide.shapes.add_picture(str(path), Inches(px), Inches(py), width=Inches(draw_w), height=Inches(draw_h))


def crop_asset(source: Path, target: Path, aspect: float, focus_x=0.5, focus_y=0.5):
    with Image.open(source) as original:
        image = original.convert("RGB")
    width, height = image.size
    current = width / height
    if current > aspect:
        crop_w = int(height * aspect)
        center = int(width * focus_x)
        left = max(0, min(width - crop_w, center - crop_w // 2))
        bounds = (left, 0, left + crop_w, height)
    else:
        crop_h = int(width / aspect)
        center = int(height * focus_y)
        top = max(0, min(height - crop_h, center - crop_h // 2))
        bounds = (0, top, width, top + crop_h)
    image.crop(bounds).save(target, quality=92)
    return target


def number_step(slide, number, title_value, body, x, y, w, h, fill=WHITE):
    box(slide, x, y, w, h, fill, line=BORDER)
    circle = slide.shapes.add_shape(
        MSO_SHAPE.OVAL, Inches(x + 0.22), Inches(y + 0.2), Inches(0.45), Inches(0.45)
    )
    circle.fill.solid()
    circle.fill.fore_color.rgb = rgb(TEAL)
    circle.line.fill.background()
    text(slide, str(number), x + 0.22, y + 0.2, 0.45, 0.45, size=14, color=WHITE, bold=True, align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE)
    if h < 1:
        text(slide, title_value, x + 0.82, y + 0.11, w - 1.02, 0.25, size=13.5, bold=True)
        text(slide, body, x + 0.82, y + 0.4, w - 1.02, max(0.18, h - 0.43), size=9.7, color=MUTED)
    else:
        text(slide, title_value, x + 0.82, y + 0.18, w - 1.02, 0.35, size=15, bold=True)
        text(slide, body, x + 0.82, y + 0.58, w - 1.02, h - 0.72, size=11.2, color=MUTED)


def add_slide(prs, bg=PAPER):
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    set_background(slide, bg)
    return slide


def build_deck():
    ASSETS.mkdir(parents=True, exist_ok=True)
    prs = Presentation()
    prs.slide_width = Inches(SLIDE_W)
    prs.slide_height = Inches(SLIDE_H)
    prs.core_properties.title = "Mvuvi — Community-powered coastal intelligence"
    prs.core_properties.subject = "Hackathon prototype presentation"
    prs.core_properties.author = "Mvuvi project team"
    prs.core_properties.keywords = "Mvuvi, coastal, fisheries, community reporting, prototype"

    # Cropped screenshots are presentation assets; originals remain available for audit.
    map_crop = crop_asset(ASSETS / "reviewer-map-synthetic.png", ASSETS / "reviewer-map-slide-crop.jpg", 1.30, focus_y=0.67)
    agency_crop = crop_asset(ASSETS / "agency-workload-synthetic.png", ASSETS / "agency-workload-slide-crop.jpg", 1.20, focus_y=0.52)
    demo_crop = crop_asset(ASSETS / "judge-demo-1440-synthetic.png", ASSETS / "judge-demo-slide-crop.jpg", 1.10, focus_y=0.52)
    reporter_crop = crop_asset(ASSETS / "reporter-coastal-brief-synthetic.png", ASSETS / "reporter-coastal-brief-slide-crop.jpg", 1.32, focus_y=0.52)

    # 1 — Cover
    slide = add_slide(prs, DEEP)
    # Soft tide-like circles create depth without external art.
    for x, y, d, color in [(9.6, 0.6, 2.8, "0D5260"), (10.7, 2.0, 2.0, "0F6470"), (8.7, 3.4, 3.3, "0B4C5A")]:
        shape = slide.shapes.add_shape(MSO_SHAPE.OVAL, Inches(x), Inches(y), Inches(d), Inches(d))
        shape.fill.solid()
        shape.fill.fore_color.rgb = rgb(color)
        shape.fill.transparency = 30
        shape.line.fill.background()
    logo = ROOT / "public" / "icons" / "mvuvi-192.png"
    slide.shapes.add_picture(str(logo), Inches(0.68), Inches(0.55), width=Inches(0.62), height=Inches(0.62))
    text(slide, "MVUVI", 1.42, 0.65, 2.3, 0.35, size=19, color=WHITE, bold=True)
    pill(slide, "HACKATHON PROTOTYPE", 0.72, 1.72, 2.3, fill="DDF3ED", color=TEAL)
    text(slide, "Coastal observations\ninto shared intelligence.", 0.72, 2.25, 7.45, 1.75, size=37, color=WHITE, bold=True)
    text(slide, "A community-powered concept for private reporting, ocean context, and human-led review.", 0.76, 4.22, 6.5, 0.8, size=18, color="D7E8E9")
    line(slide, 0.76, 5.35, 7.0, 5.35, "62B9AD", 1.5)
    text(slide, "Interactive judge demo", 0.76, 5.62, 2.2, 0.25, size=11, color="A9E3D8", bold=True)
    text(slide, "Open the public demo hub at /demo — no sign-in required.", 0.76, 5.98, 6.2, 0.35, size=14, color=WHITE)
    text(slide, "Prototype, not deployment · no live sensor, USSD gateway, satellite imagery, or agency partner integration.", 0.76, 6.78, 11.8, 0.25, size=9.2, color="C4D9DC")
    text(slide, "Mvuvi · Hackathon presentation", 10.1, 7.08, 2.4, 0.18, size=8.3, color="C4D9DC", align=PP_ALIGN.RIGHT)

    # 2 — Problem framing
    slide = add_slide(prs)
    add_header(slide, "Why Mvuvi", "The coast has knowledge. The challenge is making it usable.", "Concept focus: selected Mombasa coastal communities. No quantified baseline or deployed pilot is claimed.")
    card(slide, "Information is fragmented", "Fishers need relevant marine and environmental context. Official safety guidance must remain authoritative and easy to reach.", 0.68, 2.32, 3.82, 2.1, accent=TEAL)
    card(slide, "Observations are hard to reuse", "Waste, hazards, and species observations can be valuable, but need structured capture, provenance, and privacy safeguards.", 4.76, 2.32, 3.82, 2.1, accent="3D9B93")
    card(slide, "Response needs trust", "Reviewers and future institutions need evidence, clear decision states, and agreed access—not unverified model alerts.", 8.84, 2.32, 3.82, 2.1, accent=AMBER)
    box(slide, 0.68, 4.88, 11.98, 1.05, DEEP)
    text(slide, "Useful information for fishers. Structured local knowledge for coastal stewardship.", 1.02, 5.12, 11.25, 0.5, size=19, color=WHITE, bold=True, align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE)
    text(slide, "Source: Mvuvi Net concept note. No baseline prevalence, impact, or pilot statistics are asserted.", 0.72, 6.28, 11.8, 0.35, size=9.5, color=MUTED)
    footer(slide, 2)

    # 3 — Concept loop
    slide = add_slide(prs)
    add_header(slide, "The product idea", "A two-way intelligence loop—with human decisions kept distinct.", "Fishers can receive coarse context while voluntary observations may support better-informed review.")
    steps = [
        ("Observe", "Photo-based waste report or a separate field observation."),
        ("Assist", "A beta model can suggest a waste label; it does not verify."),
        ("Review", "An authorized reviewer records a separate human decision."),
        ("Aggregate", "Only privacy-thresholded cells are shown on the reviewer map."),
    ]
    xs = [0.68, 3.78, 6.88, 9.98]
    for i, (title_value, body) in enumerate(steps, 1):
        number_step(slide, i, title_value, body, xs[i - 1], 2.5, 2.67, 1.85)
        if i < 4:
            line(slide, xs[i - 1] + 2.72, 3.43, xs[i] - 0.12, 3.43, "75B9AE", 2.0)
    box(slide, 1.04, 4.92, 5.35, 0.92, LAGOON)
    text(slide, "Fishers receive broad-area forecast context", 1.27, 5.16, 4.9, 0.35, size=16, color=NAVY, bold=True, align=PP_ALIGN.CENTER)
    box(slide, 6.92, 4.92, 5.35, 0.92, SAND)
    text(slide, "Institutional response is a simulation—not dispatch", 7.12, 5.16, 4.95, 0.35, size=15, color=AMBER, bold=True, align=PP_ALIGN.CENTER)
    text(slide, "Forecasts never create report hotspots. AI suggestions never become human verification automatically.", 1.0, 6.25, 11.2, 0.35, size=12.2, color=MUTED, align=PP_ALIGN.CENTER)
    footer(slide, 3)

    # 4 — Current product
    slide = add_slide(prs)
    add_header(slide, "Prototype today", "One product surface. Three clear work areas.", "Implemented workflows are not the same as hosted acceptance or live institutional operations.")
    card(slide, "Reporter PWA", "• Private photo-based waste reporting\n• Optional, confirmed location\n• Offline draft workspace\n• Separate observations and personal catch/sales notes\n• Bilingual English / Kiswahili UI", 0.68, 2.3, 3.82, 3.35, accent=TEAL, body_size=12.2)
    card(slide, "Authorized reviewer", "• Private report queue and human decisions\n• AI suggestion stays separate\n• Monthly 1 km issue cells\n• Minimum 5 distinct reporters per cell/layer\n• In-app-only notice for newly eligible cells", 4.76, 2.3, 3.82, 3.35, accent="3D9B93", body_size=12.2)
    card(slide, "Public judge demo", "• No sign-in at /demo\n• Interactive USSD menu\n• Cycling fictional water readings\n• Three-case agency workload\n• Schematic GIS layer explorer", 8.84, 2.3, 3.82, 3.35, accent=AMBER, body_size=12.2)
    pill(slide, "AI SUGGESTION ≠ HUMAN DECISION", 4.72, 6.0, 3.9, fill=DEEP, color=WHITE, size=10)
    footer(slide, 4)

    # 5 — Reporter screenshot and model context
    slide = add_slide(prs)
    add_header(slide, "Fisher-facing experience", "A coastal briefing with source and safety limits visible.", "A manually selected broad-area model brief complements—not replaces—official local guidance.")
    contain_picture(slide, reporter_crop, 0.62, 2.12, 8.0, 4.42)
    pill(slide, "SYNTHETIC BROWSER FIXTURE", 0.82, 2.25, 2.62, fill=SAND, color=AMBER, size=8.8)
    bullet(slide, "What the prototype shows", "Hourly wave and weather context, source/model names, valid/checked times, and KMD bulletin links.", 8.98, 2.4, 3.55, heading_size=14.5, body_size=11.2)
    bullet(slide, "What powers it", "Server-side Open-Meteo calls for fixed broad areas: ECMWF WAM waves + ECMWF IFS weather.", 8.98, 3.78, 3.55, color="3D9B93", heading_size=14.5, body_size=11.2)
    bullet(slide, "What it is not", "Not a measurement, KMD forecast, navigation aid, or safety alert. Prototype approval is non-commercial only.", 8.98, 5.16, 3.55, color=AMBER, heading_size=14.5, body_size=11.2)
    text(slide, "Screenshot values shown are fixture data for UI testing—not current observations or forecasts.", 0.72, 6.68, 11.75, 0.2, size=8.8, color=AMBER, bold=True)
    footer(slide, 5)

    # 6 — Public demo hub
    slide = add_slide(prs)
    add_header(slide, "Judge interaction", "A judge can try the concept without an account.", "Four local demo stations; each interaction stays in the browser and resets on reload.")
    contain_picture(slide, demo_crop, 0.68, 2.16, 5.05, 4.62)
    bullet(slide, "Feature-phone journey", "Choose pollution or hazard, select a coarse area, and see a demo confirmation—no USSD request or report is sent.", 6.25, 2.35, 6.0, heading_size=15, body_size=12)
    bullet(slide, "Fisheries station", "Cycle deterministic synthetic pH, temperature, oxygen, and salinity profiles. They are not sensor readings or safety guidance.", 6.25, 3.58, 6.0, color="3D9B93", heading_size=15, body_size=12)
    bullet(slide, "GIS layer explorer", "Toggle schematic report/context layers. The scene is explicitly not satellite imagery or real report data.", 6.25, 4.81, 6.0, color=AMBER, heading_size=15, body_size=12)
    box(slide, 6.25, 6.1, 5.9, 0.48, DEEP)
    text(slide, "Try it: open /demo from the public landing page", 6.42, 6.2, 5.55, 0.22, size=12, color=WHITE, bold=True)
    footer(slide, 6)

    # 7 — Agency workload
    slide = add_slide(prs)
    add_header(slide, "Institutional workflow concept", "A richer workload simulation—without pretending to dispatch.", "The public demo uses invented cases; the reviewer response route remains role-protected.")
    contain_picture(slide, agency_crop, 0.62, 2.12, 6.45, 4.58)
    pill(slide, "ALL CASES + COUNTS ARE SYNTHETIC", 0.85, 2.26, 3.25, fill=SAND, color=AMBER, size=8.8)
    bullet(slide, "Triage", "Select a fictional case and see its local status. Queue counters are derived from the demo's in-memory state.", 7.48, 2.53, 5.05, heading_size=15, body_size=11.6)
    bullet(slide, "Route + act", "Choose a generic simulated public-agency or conservation desk and record a proposed next action.", 7.48, 3.92, 5.05, color="3D9B93", heading_size=15, body_size=11.6)
    bullet(slide, "Track + reset", "Move a case through acknowledge → action → close. Nothing is stored, notified, or sent to a partner.", 7.48, 5.31, 5.05, color=AMBER, heading_size=15, body_size=11.6)
    footer(slide, 7)

    # 8 — Reviewer GIS
    slide = add_slide(prs)
    add_header(slide, "Reviewer GIS", "Separate report evidence from environmental context.", "Privacy-thresholded cells are the only source of report hotspots; forecasts never change their counts.")
    contain_picture(slide, map_crop, 0.62, 2.08, 6.4, 4.65)
    pill(slide, "SYNTHETIC API FIXTURE", 0.84, 2.22, 2.38, fill=SAND, color=AMBER, size=8.8)
    bullet(slide, "Privacy rule", "Monthly 1 km cells; at least 5 distinct reporters per issue layer. Exact coordinates and identities are not returned.", 7.45, 2.42, 5.0, heading_size=14.5, body_size=11.2)
    bullet(slide, "Separate context", "Four broad-area Open-Meteo summaries are shown apart from report counts. A session-only in-app notice is not a public alert.", 7.45, 3.78, 5.0, color="3D9B93", heading_size=14.5, body_size=11.2)
    bullet(slide, "Satellite status", "GEE/Sentinel scenes are not connected. The current basemap is Stadia/OpenStreetMap—not satellite imagery.", 7.45, 5.14, 5.0, color=AMBER, heading_size=14.5, body_size=11.2)
    text(slide, "Map screenshot data (including the example cell/count) is synthetic test fixture content.", 0.72, 6.79, 11.8, 0.18, size=8.8, color=AMBER, bold=True)
    footer(slide, 8)

    # 9 — AI and evidence boundaries
    slide = add_slide(prs)
    add_header(slide, "Trust and model boundaries", "Useful assistance is not the same as verified truth.", "The MVP is designed to preserve human accountability and evidence provenance.")
    card(slide, "Waste model", "Asynchronous beta detector suggests the single `waste` label. Dataset provenance/credits still need confirmation; no accuracy or field-performance claim is made.", 0.68, 2.28, 5.82, 1.62, accent=TEAL, body_size=11.4)
    card(slide, "Human reviewer", "A separate, reasoned reviewer decision has its own state/history. Verified does not mean cleanup, enforcement, or incident resolution.", 6.82, 2.28, 5.82, 1.62, accent="3D9B93", body_size=11.4)
    card(slide, "Fish image demo", "36-class whole-image species suggestion. Not validated for schools, mixed catches, or local field identification; no per-fish localization yet.", 0.68, 4.2, 5.82, 1.62, accent=AMBER, body_size=11.4)
    card(slide, "Voluntary field records", "Catch/sales notes are personal records—not effort-normalized stock analytics, market-price feeds, or an overfishing determination.", 6.82, 4.2, 5.82, 1.62, accent=NAVY, body_size=11.4)
    text(slide, "No model output creates a report, species observation, reward, or human verification automatically.", 0.9, 6.25, 11.55, 0.35, size=13, color=NAVY, bold=True, align=PP_ALIGN.CENTER)
    footer(slide, 9)

    # 10 — Capability truth table
    slide = add_slide(prs)
    add_header(slide, "Honest readiness", "Three states. No blurred lines.", "The demo feels live because it is interactive—not because simulated data is presented as real.")
    card(slide, "IN THE PROTOTYPE", "Private photo report flow\nOptional confirmed location + offline drafts\nSeparate human review workflow\nBilingual reporter/reviewer UI\nCoarse model forecast context", 0.68, 2.25, 3.82, 3.3, accent=TEAL, body_size=12.0)
    card(slide, "INTERACTIVE SIMULATION", "USSD menu and fictional points\nCycling synthetic water profiles\nThree-case agency workload\nSchematic GIS layer explorer\nAll state local; no API submission", 4.76, 2.25, 3.82, 3.3, accent="3D9B93", body_size=12.0)
    card(slide, "NOT CONNECTED / NOT APPROVED", "GEE/Sentinel imagery or climate data\nPhysical sensors / water-quality API\nUSSD gateway or telecom service\nReal agency/partner case routing\nProduction/commercial forecast use", 8.84, 2.25, 3.82, 3.3, accent=AMBER, fill=SAND, body_size=12.0)
    text(slide, "Open-Meteo forecast integration is approved for this non-commercial prototype only; reassess terms before wider use.", 0.82, 6.05, 11.65, 0.42, size=11.6, color=AMBER, bold=True, align=PP_ALIGN.CENTER)
    footer(slide, 10)

    # 11 — Next validation gates
    slide = add_slide(prs)
    add_header(slide, "From demo to responsible pilot", "Next steps are gates—not promises or dates.", "Each step needs the right people, permissions, evidence, and operational owner.")
    roadmap = [
        ("Co-design", "Test workflows, Kiswahili language, accessibility, and low-end/offline behavior with coastal users."),
        ("Approve data", "Choose an approved GEE project/source or alternative imagery provider; define AOI, collection, terms, and limits."),
        ("Validate models", "Build locally relevant fish-school data/annotations; measure detection and per-fish classification separately."),
        ("Prove operations", "Agree agency permissions, review/response states, audit, safety escalation, and partner obligations."),
        ("Pilot deliberately", "Evaluate completeness, privacy, usability, and response readiness before making impact claims."),
    ]
    for i, (heading, body) in enumerate(roadmap):
        y = 2.18 + i * 0.82
        number_step(slide, i + 1, heading, body, 0.78, y, 11.78, 0.68, fill=WHITE)
    text(slide, "No pilot outcomes, agency commitments, satellite scenes, or live sensor measurements are claimed today.", 0.9, 6.55, 11.55, 0.28, size=11.2, color=AMBER, bold=True, align=PP_ALIGN.CENTER)
    footer(slide, 11)

    # 12 — Ask + sources
    slide = add_slide(prs, DEEP)
    add_header(slide, "Join the next step", "Help us turn a careful prototype into a trusted coastal pilot.", "We are looking for feedback and approvals—not claiming partnerships already exist.", dark=True)
    box(slide, 0.68, 2.28, 6.05, 3.08, "0E5260", line="2C727A")
    bullet(slide, "Community co-design", "Fishers and coastal users to test the reporting and information workflows.", 0.98, 2.62, 5.4, color="8FE0CF", heading_size=14, body_size=10.8, heading_color=WHITE, body_color="D7E8E9")
    bullet(slide, "Data + access decisions", "Approved imagery/weather sources, consent, privacy, and realistic device/gateway requirements.", 0.98, 3.58, 5.4, color="8FE0CF", heading_size=14, body_size=10.8, heading_color=WHITE, body_color="D7E8E9")
    bullet(slide, "Operational design", "Reviewers and potential institutions to define permissions and response obligations before routing real cases.", 0.98, 4.54, 5.4, color="8FE0CF", heading_size=14, body_size=10.8, heading_color=WHITE, body_color="D7E8E9")
    text(slide, "Explore the interactive prototype", 7.3, 2.55, 4.9, 0.4, size=17, color="8FE0CF", bold=True)
    text(slide, "Open /demo — public, no sign-in, and synthetic by design.", 7.3, 3.05, 5.1, 0.58, size=14, color=WHITE)
    text(slide, "Core idea", 7.3, 4.18, 2.0, 0.25, size=10, color="8FE0CF", bold=True)
    text(slide, "Ocean intelligence for fishers.\nCommunity knowledge for the coast.", 7.3, 4.55, 5.25, 0.95, size=22, color=WHITE, bold=True)
    line(slide, 0.76, 5.82, 12.55, 5.82, "4C7B82", 0.8)
    text(slide, "Sources: Mvuvi Concept Note; Mvuvi product-scope and GIS data-readiness notes; Open-Meteo Marine/Forecast APIs and terms; ECMWF WAM/IFS; Kenya Meteorological Department marine bulletins; iNaturalist/FishBase species references. UI screenshots are synthetic browser fixtures. Full links and demo limitations are in the accompanying presenter notes.", 0.78, 6.05, 11.7, 0.72, size=8.3, color="C4D9DC")
    text(slide, "12", 12.0, 7.1, 0.6, 0.22, size=9, color="8FE0CF", bold=True, align=PP_ALIGN.RIGHT)

    prs.save(OUTPUT)
    print(f"Wrote {OUTPUT}")
    print(f"Slides: {len(prs.slides)}")


if __name__ == "__main__":
    build_deck()
