"""Build a concise, substantive eight-slide Mvuvi pitch in judging order."""
from pathlib import Path

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.util import Inches, Pt

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "docs/presentations/Mvuvi-Pitch-Final.pptx"
NAVY, TEAL, PAPER, WHITE, MUTED = "083B4C", "0F766E", "F4FAF8", "FFFFFF", "526C72"


def text(slide, value, x, y, w, h, size, color, bold=False):
    shape = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    frame = shape.text_frame
    frame.word_wrap = True
    frame.margin_left = frame.margin_right = 0
    frame.margin_top = frame.margin_bottom = 0
    for i, line in enumerate(value.split("\n")):
        p = frame.paragraphs[0] if i == 0 else frame.add_paragraph()
        p.text = line
        p.space_after = Pt(10)
        p.font.name = "Aptos"
        p.font.size = Pt(size)
        p.font.bold = bold
        p.font.color.rgb = RGBColor.from_string(color)
    return shape


SLIDES = [
    {
        "section": "Introduction",
        "title": "MVUVI | Make coastal observations usable.",
        "cards": [
            ("The reporting pain", "A waste photo needs context: what, where, and when."),
            ("The access pain", "Reporting must work around weak connectivity and language barriers."),
            ("The trust pain", "Reviewers need evidence—not an AI label presented as fact."),
        ],
        "caption": "For coastal reporters and reviewers. Starting with waste reporting.",
        "notes": "OPENING: A coastal waste photo is only the beginning. To review it responsibly, someone needs the observation, its context, and a clear decision trail. Mvuvi targets three design problems: usable evidence, accessible reporting, and trust. These are target pains motivating the prototype—not findings from interviews or a field pilot. Kenyan research documents coastal litter and participatory fisheries information needs, but does not validate our product. Source: Okuku et al. (2020), doi:10.1016/j.marpolbul.2020.111497; Wanyonyi et al. (2018), doi:10.1080/10871209.2018.1488304. No adoption, impact or deployment claimed.",
    },
    {
        "section": "Group Members",
        "title": "The team behind Mvuvi",
        "cards": [
            ("[Name]", "[Actual role and contribution]"),
            ("[Name]", "[Actual role and contribution]"),
            ("[Name]", "[Actual role and contribution]"),
        ],
        "caption": "",
        "notes": "Replace all bracketed names and contributions with actual team members before presenting. Add/remove members as needed; these are editable placeholders, not invented team composition. Rebuilding overwrites manual edits.",
    },
    {
        "section": "Introduction",
        "title": "Our solution: a report-to-review workflow",
        "cards": [
            ("1 / Capture", "Photo + description; optional confirmed location. Save a draft offline."),
            ("2 / Assist", "The waste detector suggests a label. It does not verify the report."),
            ("3 / Review", "An authorized person records a decision, reason, and review history."),
        ],
        "caption": "English / Kiswahili • Precise locations stay private • No automatic dispatch",
        "notes": "Walk one hypothetical example: a community reporter photographs waste, adds a description and optionally confirms a location. Without connectivity, they save an account-bound draft and explicitly submit later. The backend stores the private report, queues ML assistance, and keeps that output separate from an authorized reviewer's decision. The report remains useful even if model inference fails. Human verification is not cleanup, enforcement or incident resolution. The current photo-required flow is not replaced by a live USSD flow. This is implemented prototype behavior, not evidence of community acceptance.",
    },
    {
        "section": "Technical Complexity",
        "title": "Different tasks need different models.",
        "cards": [
            ("Waste / YOLO11s", "Fine-tuned object detector. One waste class; validation-only results."),
            ("Fish / BioCLIP", "Image embeddings + logistic regression. 36-class, single-fish demo; not locally validated."),
            ("Application", "Next.js + PostgreSQL + FastAPI. Offline drafts, background jobs, role-based access."),
        ],
        "caption": "Key challenge: local data and evaluation—not just connecting an AI API.",
        "notes": "WASTE: YOLO11s fine-tuned from Mvuvi V3, not trained from scratch: 640px, batch 8, AdamW, seed 42, 40-epoch maximum, patience 10; recorded epochs 0–19. Best recorded validation row by mAP50–95, epoch 9: precision .77846, recall .63023, mAP50 .70569, mAP50–95 .39478. Not an untouched test or local field score. Exact training split/provenance needs confirmation. Separate earlier eight-photo V3 baseline failed and is not this fine-tune. FISH: frozen BioCLIP creates 512-dimensional embeddings; logistic regression C=10 ranks 36 classes from 288 selected licensed iNaturalist photos. Prior head top-1 .681/top-3 .875 does not evaluate the current head refit on all images including former test images. Not schools/mixed-catch detection: localize individual fish before crop classification. Neither model estimates catch quantities or fish stocks. Models are not coastal field-validated. Tool references: github.com/Imageomics/bioclip; docs.ultralytics.com/models/yolo11/. App also uses Prisma, React/TypeScript and a separate classification worker.",
    },
    {
        "section": "Potential Impact",
        "title": "Who benefits—and how we would prove it",
        "cards": [
            ("Community", "Keep a report draft despite poor signal. Measure successful submissions."),
            ("Reviewers", "Review photo, context, and history together. Measure review time and agreement."),
            ("Coastal stewards", "Explore coarse report patterns without publishing exact locations. Test usefulness."),
        ],
        "caption": "Pilot goals—not measured outcomes. No pollution-reduction or safety claim.",
        "notes": "The impact hypothesis is less reporting friction and more usable review evidence, not AI solving coastal pollution. In a co-designed approved pilot measure task completion, draft recovery, report completeness, reviewer time/agreement, accessibility and trust. Compare against the actual current workflow rather than assuming it fails. Aggregates use monthly 1 km cells and at least five distinct reporters per layer; sparse areas will be suppressed. They represent reports/observations, not confirmed incidents. No catch/stock inference, income improvement, agency response benefit or environmental improvement has been measured. Forecast context never changes report hotspots.",
    },
    {
        "section": "Creativity",
        "title": "The innovation is the trust loop.",
        "cards": [
            ("Not just a detector", "Connect the photo to a private report, human decision, and review trail."),
            ("Designed for access", "Bilingual screens and offline drafts—not a permanently connected-only experience."),
            ("Evidence stays distinct", "Reports, AI suggestions, fish records, and forecast context are not interchangeable."),
        ],
        "caption": "A workflow hypothesis to test with communities—not a claim of global uniqueness.",
        "notes": "Our contribution is the combination of a low-connectivity-oriented reporting experience, optional confirmed location, separate AI/human states, and privacy-thresholded context. Fish classification is a separate demo; voluntary catch/effort records are entered by people, not inferred. Related citizen-science litter tools and fisheries systems such as Peskas exist. Do not claim first/only or superiority without comparison. Public /demo explores USSD and institutional response as explicitly synthetic local interactions, not live services. Reference: Peskas, doi:10.1016/j.softx.2024.102028; citizen-science review, doi:10.1016/j.marpolbul.2022.114011.",
    },
    {
        "section": "Execution",
        "title": "What works now. What comes next.",
        "cards": [
            ("Built", "Photo reporting, offline drafts, separate human review, and bilingual screens."),
            ("Demonstrable", "Waste/fish model endpoints; public synthetic demo. 374 unit + 29 contract tests passed."),
            ("Next gate", "Co-design with users; annotate local photos; evaluate models; run an approved pilot."),
        ],
        "caption": "USSD, sensors, agency dispatch, and satellite imagery are NOT connected.",
        "notes": "Published engineering checks: 374 unit tests passed / one skipped and 29 contract tests passed. These are software checks, not user/field acceptance or security certification. Public /demo is synthetic, local-only and resettable; no real reports, rewards, sensor readings or agency actions. Live USSD, sensors, agency routing and GEE/Sentinel imagery are disconnected. Optional 20-second demo here. Fixed-area Open-Meteo/ECMWF forecast context is approved only for a non-commercial prototype: not measurement, official KMD output, navigation advice or safety alerts. KMD remains official safety reference: meteo.go.ke. Terms: open-meteo.com/en/terms. Main unresolved challenges: waste-data provenance, local annotations and representative evaluation, physical-device/hosted acceptance and operational/source permissions. No field pilot complete.",
    },
    {
        "section": "Business Potential / Revenue Model",
        "title": "Keep reporting accessible. Test institutional value.",
        "cards": [
            ("Potential buyers", "County waste teams and conservation NGOs needing structured reporting and review tools."),
            ("Proposed revenue", "Organizational subscriptions, plus setup, training, and support—not personal-data sales."),
            ("Prove the economics", "Validate willingness to pay. Track review costs and cost per usable report."),
        ],
        "caption": "Seeking co-design and pilot collaborators—not claiming revenue. Thank you. Questions?",
        "notes": "Proposed business hypothesis only: no contracted buyer, partner, current commercial offer, validated pricing or revenue is claimed. Interview potential organizational buyers to establish workflow need, willingness to pay, procurement, operating ownership and support burden. Keeping community reporting accessible is a proposed direction, not an existing funded free tier. Costs include hosting, photo storage, inference, human review, support and data stewardship. Do not invent a monetary ROI; assess attributable benefits and full costs before calculating it. Do not sell personal records or precise locations. Production/commercial provider use needs separate terms and operational review; current forecast approval is non-commercial-prototype-only. CLOSE: We have built the workflow. The next proof is whether coastal communities and reviewers find it useful. Help us co-design and validate it. Thank you—questions? Fuller sources and limitations are in Hackathon-Evidence-and-Defense-Guide.md.",
    },
]


def build_deck():
    prs = Presentation()
    prs.slide_width, prs.slide_height = Inches(13.333), Inches(7.5)
    prs.core_properties.title = "Mvuvi — From coastal observations to usable evidence"
    prs.core_properties.author = "Mvuvi team"
    for i, data in enumerate(SLIDES, 1):
        s = prs.slides.add_slide(prs.slide_layouts[6])
        dark = i in (1, 8)
        fg, accent = (WHITE, "A9E4D7") if dark else (NAVY, TEAL)
        s.background.fill.solid()
        s.background.fill.fore_color.rgb = RGBColor.from_string(NAVY if dark else PAPER)
        text(s, data["section"].upper(), .7, .45, 11.9, .55, 16, accent, True)
        text(s, data["title"], .7, 1.22, 11.9, 1.15, 35, fg, True)
        for j, (heading, body) in enumerate(data["cards"]):
            x = .7 + j * 4.07
            shape = s.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x), Inches(2.85), Inches(3.8), Inches(3.15))
            shape.fill.solid()
            shape.fill.fore_color.rgb = RGBColor.from_string("104F5E" if dark else WHITE)
            shape.line.fill.background()
            text(s, heading, x + .22, 3.12, 3.36, .85, 23, accent, True)
            text(s, body, x + .22, 4.15, 3.36, 1.65, 21, fg if dark else MUTED)
        if data["caption"]:
            text(s, data["caption"], .75, 6.35, 11.85, .55, 17, accent)
        text(s, "Mvuvi · Hackathon prototype", .75, 7.08, 10, .22, 10, accent)
        text(s, f"{i:02}", 12, 7.08, .6, .22, 10, accent)
        s.notes_slide.notes_text_frame.text = data["notes"]
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    prs.save(OUTPUT)
    print(f"Wrote {OUTPUT}\nSlides: {len(prs.slides)}")


if __name__ == "__main__":
    build_deck()
