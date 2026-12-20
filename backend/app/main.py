from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
# ... (keep all your other imports here)

app = FastAPI(...)   # <-- Find this line

# <-- Paste / replace the CORSMiddleware block RIGHT HERE:
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ... (keep all your app.include_router(...) and route lines below)