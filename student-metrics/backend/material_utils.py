import os
import mimetypes
from typing import Dict, Any, Optional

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
    if "drive.google.com/file/d/" in file_url:
        return "VTUAdda_Resource.pdf"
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
    is_drive = bool(file_url and "drive.google.com/" in file_url)
    if is_drive:
        return {
            "original_filename": "VTUAdda PDF",
            "file_size": 0,
            "file_size_label": "Cloud PDF",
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
