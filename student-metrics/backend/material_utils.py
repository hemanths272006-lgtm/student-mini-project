import os
import re
import mimetypes
from typing import Dict, Any, Optional, Tuple

BACKEND_DIR = os.path.abspath(os.path.dirname(__file__))
UPLOAD_DIR = os.path.abspath(os.path.join(BACKEND_DIR, "uploads"))

# Exact original filenames for the 6 integrated BCS501 Software Engineering PDFs
CANONICAL_MATERIAL_FILENAMES: Dict[str, str] = {
    "/uploads/materials/BCS501_Module_1_Intro_and_Process_Models.pdf": "BCS501-module-1-pdf.pdf",
    "/uploads/materials/BCS501_Module_1_Pressman_Ch1_Ch2.pdf": "BCS501-module-1-textbook.pdf",
    "/uploads/materials/BCS501_Module_2_Requirements_and_Classes.pdf": "BCS501-module-2-pdf(1).pdf",
    "/uploads/materials/BCS501_Module_2_Pressman_Ch5_to_Ch7.pdf": "BCS501-module-2-textbook.pdf",
    "/uploads/materials/BCS501_Module_3_Agile_and_Principles.pdf": "BCS501-module-3-pdf.pdf",
    "/uploads/materials/BCS501_Module_3_Pressman_Ch3_Ch4.pdf": "BCS501-module-3-textbook.pdf",
}

# Verified VTUAdda Cloud PDFs (file_id -> (filename, size_bytes))
CLOUD_DRIVE_METADATA: Dict[str, Tuple[str, int]] = {
    "1udAdiunrS9eJLwrVz0jXRCHYS2ZP98WZ": ("04_Module-4.pdf", 5953970),
    "17tvA4FrZHGGxA9Rdm5-gMXLgZt3-u1jj": ("05_Module-5.pdf", 2572201),
    "1o0inQQgCoc7fUMvSbn4gETtC1221mSST": ("01_BCS501-Complete-Notes.pdf", 24410470),
    "1bh8B4iIvqS2AtnKJED5t0jvA7OYk-wrg": ("01_BCS502-Module-1.pdf", 9021335),
    "1XmMDI-bAdgsv4LpaHjh1Tb2wPbkirFQY": ("02_BCS502-Module-2.pdf", 10166864),
    "1pJ5gnCCpC4AvN4i6FJrhOYldi4xgf3Mz": ("02_CN-Module-3.pdf", 5335679),
    "1xqaXR3ngAa2vV-k0nr30d37WYT1p2LWa": ("03_CN-Module-4.pdf", 8218056),
    "1Q6tiV37yNwhVqPpdBn6ZDA1dggtjJ-En": ("04_CN-Module-5.pdf", 3945638),
    "1S1ppsx6pcVSVG53sb5tkhReAyfgRqomF": ("01_CN-Complete-Notes.pdf", 54318539),
    "1mPkfWZ3pMTDH6YtnrTCiWI5ykJnpieNq": ("01_Module-1-Finite-Automata.pdf", 10091124),
    "1gYW1HxVIgXYaRCB-sqX9EB_p_e7YtmLO": ("01_Module-2.pdf", 3292085),
    "1gy4SbtC3CgZ83mvD-dDMbjen8Ry3xwSw": ("03_Module-3-CFG.pdf", 13840328),
    "1cI5_MPMsCfxxEy0c9qw8a1K0OP6YjadG": ("04_Module-4-Normal-Forms.pdf", 9125909),
    "1PWO9aqQsuxYyIrmSd0SWXTK20BGWsh0P": ("05_Module-5-TuringMachine.pdf", 10370037),
    "1RcD5xYP9IuQsYpNZHaM3xd5b3OPPfCCP": ("01_TOC-Full-Notes.pdf", 38565776),
    "1-IiRTDQia62Qibtbz0Z6vhqTfrq82fkF": ("01_Module-1-AnithaCS.pdf", 3201766),
    "1xZo5etGM1jMlYM6eyjMOC-oTGha4PLkp": ("02_Module-2-AnithaCS.pdf", 3910539),
    "1i7g9I8CL_tJ7TV7PpcJMW7U3BkX2V00c": ("03_Module-3-AnithaCS.pdf", 7178454),
    "1-RnaYKIRpEAM5KGUF1VvvtQd9mzHoY7M": ("04_Module-4-AnithaCS.pdf", 4459196),
    "1kf-fzZy1J6k4_iCMapvipK7U7lhuW6FK": ("05_Module-5-AnithaCS.pdf", 4149872),
    "1dpPdN0SB4EOHvvQESRKEPTNRN1VqEyWA": ("01_Research-Methodology.pdf", 16142256),
    "1rpsYH-EQ1A4wIsowssfPruvwTsRtArzT": ("BAI515A-module-1.pdf", 901812),
    "1bKVh3IOmDw3JLsMzZyur-_RD2ZD3F6NS": ("BAI515A-module-2.pdf", 461478),
    "1Pu-UB40MGdcAercpqPIISqYimmxeESkh": ("BAI515A-module-3.pdf", 2589299),
    "1d89AEMurZ0kYBQOl45gw-R231mZDnHmS": ("BAI515A-module-4.pdf", 1356379),
    "1DbrzWcOHrLBgaWUqotYCmohasp9eRc2a": ("BAI515A-module-5.pdf", 645181),
    "1p9nVEERNlBucDIQqOlcwLsHOhpMUOJCJ": ("BAIL504-Data-Visualization-Manual.pdf", 8100192),
}


def extract_drive_file_id(file_url: Optional[str]) -> Optional[str]:
    """Extract Google Drive file ID from a /file/d/<ID>/... URL."""
    if not file_url or "drive.google.com" not in file_url:
        return None
    m = re.search(r"drive\.google\.com/file/d/([A-Za-z0-9_-]+)", file_url)
    return m.group(1) if m else None


def resolve_upload_path(file_url: Optional[str]) -> Optional[str]:
    """Safely resolve a /uploads/... URL to an existing local file path inside UPLOAD_DIR."""
    if not file_url or not file_url.startswith("/uploads/"):
        return None
    rel_path = file_url.lstrip("/").replace("/", os.sep)
    abs_path = os.path.abspath(os.path.join(BACKEND_DIR, rel_path))
    if not abs_path.startswith(UPLOAD_DIR) or not os.path.isfile(abs_path):
        return None
    return abs_path


def format_file_size(size_bytes: int) -> str:
    """Format byte size into a compact human-readable label."""
    if not size_bytes or size_bytes <= 0:
        return "External Link"
    if size_bytes < 1024:
        return f"{size_bytes} B"
    if size_bytes < 1024 * 1024:
        return f"{size_bytes / 1024:.1f} KB"
    return f"{size_bytes / (1024 * 1024):.2f} MB"


def get_display_filename(file_url: Optional[str]) -> str:
    """Return the human/canonical filename for display and downloads."""
    if not file_url:
        return "material.pdf"
    if file_url in CANONICAL_MATERIAL_FILENAMES:
        return CANONICAL_MATERIAL_FILENAMES[file_url]
    fid = extract_drive_file_id(file_url)
    if fid:
        if fid in CLOUD_DRIVE_METADATA:
            return CLOUD_DRIVE_METADATA[fid][0]
        return f"VTUAdda_{fid[:8]}.pdf"
    raw_name = os.path.basename(file_url.split("?")[0])
    # Strip 8- or 10-char hex prefix added by /api/upload if present (e.g. a1b2c3d4e5_notes.pdf)
    parts = raw_name.split("_", 1)
    if len(parts) == 2 and len(parts[0]) in (8, 10) and all(c in "0123456789abcdefABCDEF" for c in parts[0]):
        return parts[1]
    return raw_name or "material.pdf"


def get_file_metadata(file_url: Optional[str]) -> Dict[str, Any]:
    """Compute file_format, original_filename, file_size, and file_size_label for a material/paper."""
    display_name = get_display_filename(file_url)
    ext = os.path.splitext(display_name)[1].lstrip(".").upper()
    abs_path = resolve_upload_path(file_url)
    size_bytes = os.path.getsize(abs_path) if abs_path else 0
    fid = extract_drive_file_id(file_url)
    if fid:
        known_size = CLOUD_DRIVE_METADATA.get(fid, (display_name, 0))[1]
        return {
            "original_filename": display_name,
            "file_size": known_size,
            "file_size_label": format_file_size(known_size) if known_size > 0 else "Cloud PDF",
            "file_format": "PDF",
        }
    if not abs_path and file_url and not file_url.startswith("/uploads/"):
        file_format = ext if ext in ("PDF", "PPT", "PPTX", "DOC", "DOCX") else "LINK"
    else:
        file_format = ext or "PDF"
    return {
        "original_filename": display_name,
        "file_size": size_bytes,
        "file_size_label": format_file_size(size_bytes) if abs_path else "External URL",
        "file_format": file_format,
    }


def guess_media_type(abs_path: str) -> str:
    """Guess MIME type, ensuring PDFs are always served as application/pdf."""
    if abs_path.lower().endswith(".pdf"):
        return "application/pdf"
    mime, _ = mimetypes.guess_type(abs_path)
    return mime or "application/octet-stream"
