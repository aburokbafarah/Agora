"""Vercel entrypoint: /api/* is rewritten here (vercel.json) and served by the FastAPI app."""
from backend.app import app
