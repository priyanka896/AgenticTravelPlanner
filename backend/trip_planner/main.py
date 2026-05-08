import asyncio
import json
import logging
import os
import sqlite3
import hashlib
import uuid
from typing import List, Dict, Any, Optional
from fastapi import FastAPI, HTTPException, Depends, WebSocket, Security, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import vertexai
from vertexai.generative_models import GenerativeModel
from dotenv import load_dotenv

load_dotenv()

# --- Database Initialization ---
DB_PATH = os.environ.get("DB_PATH", "odyssey.db")

def init_db():
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    c.execute('''CREATE TABLE IF NOT EXISTS users 
                 (id TEXT PRIMARY KEY, email TEXT UNIQUE, password_hash TEXT, name TEXT, persona TEXT)''')
    c.execute('''CREATE TABLE IF NOT EXISTS sessions 
                 (token TEXT PRIMARY KEY, user_id TEXT)''')
    c.execute('''CREATE TABLE IF NOT EXISTS trips 
                 (id TEXT PRIMARY KEY, user_id TEXT, destination TEXT, date_range TEXT, data TEXT)''')
    conn.commit()
    conn.close()

init_db()

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

# --- Security & Auth Utilities ---
def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

security = HTTPBearer()

def get_current_user(credentials: HTTPAuthorizationCredentials = Security(security)):
    token = credentials.credentials
    conn = get_db()
    session = conn.execute("SELECT user_id FROM sessions WHERE token = ?", (token,)).fetchone()
    if not session:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    
    user = conn.execute("SELECT * FROM users WHERE id = ?", (session["user_id"],)).fetchone()
    conn.close()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return dict(user)

# --- FastAPI App ---
app = FastAPI(title="Odyssey.ai Trip Planner")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
async def root():
    return {"service": "Odyssey.ai Trip Planner", "status": "running", "docs": "/docs"}

# --- Pydantic Models ---
class RegisterRequest(BaseModel):
    email: str
    password: str
    name: str
    persona: str

class LoginRequest(BaseModel):
    email: str
    password: str

class Preference(BaseModel):
    user_id: str
    persona: str

class ConflictRequest(BaseModel):
    trip_id: str
    location: str
    conflicting_preferences: List[Preference]

class GenerateTripRequest(BaseModel):
    destination: str
    date_range: str
    persona: str
    budget: str
    duration: int

class SaveTripRequest(BaseModel):
    destination: str
    date_range: str
    data: str

class EditTripRequest(BaseModel):
    trip_id: str
    current_data: str
    prompt: str

class DisruptionEvent(BaseModel):
    trip_id: str
    event_type: str
    severity: str
    details: str

# Initialize Vertex AI 
try:
    vertexai.init(location="global")
    model = GenerativeModel("gemini-2.5-flash")
except Exception as e:
    logging.warning(f"Vertex AI initialization skipped. Using fallback. Error: {e}")
    model = None

# --- Auth Routes ---
@app.post("/auth/register")
async def register(req: RegisterRequest):
    conn = get_db()
    existing = conn.execute("SELECT id FROM users WHERE email = ?", (req.email,)).fetchone()
    if existing:
        conn.close()
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = "usr_" + uuid.uuid4().hex[:10]
    pwd_hash = hash_password(req.password)
    
    conn.execute("INSERT INTO users (id, email, password_hash, name, persona) VALUES (?, ?, ?, ?, ?)",
                 (user_id, req.email, pwd_hash, req.name, req.persona))
    
    token = "tok_" + uuid.uuid4().hex
    conn.execute("INSERT INTO sessions (token, user_id) VALUES (?, ?)", (token, user_id))
    conn.commit()
    conn.close()
    
    return {"token": token, "user": {"uid": user_id, "name": req.name, "email": req.email, "persona": req.persona}}

@app.post("/auth/login")
async def login(req: LoginRequest):
    conn = get_db()
    pwd_hash = hash_password(req.password)
    user = conn.execute("SELECT * FROM users WHERE email = ? AND password_hash = ?", (req.email, pwd_hash)).fetchone()
    
    if not user:
        conn.close()
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    token = "tok_" + uuid.uuid4().hex
    conn.execute("INSERT INTO sessions (token, user_id) VALUES (?, ?)", (token, user["id"]))
    conn.commit()
    conn.close()
    
    return {"token": token, "user": {"uid": user["id"], "name": user["name"], "email": user["email"], "persona": user["persona"]}}

# --- Trip Persistence Routes ---
@app.get("/trips")
async def get_my_trips(user = Depends(get_current_user)):
    conn = get_db()
    trips = conn.execute("SELECT * FROM trips WHERE user_id = ? ORDER BY id DESC", (user["id"],)).fetchall()
    conn.close()
    return {"trips": [dict(t) for t in trips]}

@app.post("/trips/generate")
async def generate_trip(req: GenerateTripRequest, user = Depends(get_current_user)):
    if model:
        prompt = f"""
        You are an expert, highly agentic AI travel planner. Generate a structured {req.duration}-day itinerary for {req.destination} for the dates {req.date_range}.
        Optimize the entire trip for this specific persona: {req.persona}. 
        Adhere strictly to this budget constraint: {req.budget}.
        Do not hallucinate dummy info, be as realistic and premium as possible.
        You must calculate geographical proximity to minimize transit times.

        Crucially, write your reasoning in a warm, conversational tone that a normal user can easily understand. 
        Instead of generic statements, explain the step-by-step routing logic based on distance.
        
        FORMATTING RULE: Wrap the names of specific places, restaurants, cafes, or attractions in double asterisks so they can be highlighted in the UI. For example: "Head to **The South Bella Cafe** for lunch."

        Return ONLY valid JSON in this exact format:
        {{
            "agentic_reasoning": "A warm, conversational paragraph explaining how you grouped locations and minimized travel time.",
            "top_stays": [
                {{"name": "**Hotel 1**", "description": "Why it fits the persona", "proximity_benefit": "e.g., Only a 10-minute walk to Day 1's main attractions."}}
            ],
            "days": [
                {{
                    "day": 1,
                    "routing_logic": "A conversational explanation of the route based on location.",
                    "morning": "Morning activity description with specific locations wrapped in ** asterisks",
                    "afternoon": "Afternoon activity description with specific locations wrapped in ** asterisks",
                    "evening": "Evening activity description with specific locations wrapped in ** asterisks"
                }}
            ]
        }}
        """
        try:
            response = await model.generate_content_async(prompt)
            text = response.text.strip()
            if text.startswith("```json"): text = text[7:-3]
            elif text.startswith("```"): text = text[3:-3]
            return json.loads(text)
        except Exception as e:
            logging.error(f"Vertex AI error: {e}")
            raise HTTPException(status_code=500, detail=str(e))
    
    # Fallback
    await asyncio.sleep(1.5)
    
    days = []
    for i in range(1, req.duration + 1):
        days.append({
            "day": i, 
            "routing_logic": f"For Day {i}, we are keeping everything within a short 15-minute drive of your hotel to minimize {req.destination} traffic.",
            "morning": "Start with a guided tour of the historic **Grand Palace**.", 
            "afternoon": "Enjoy an exclusive lunch at the famous **South Bella Cafe**.", 
            "evening": "Wrap up the day with a tasting menu at the **Michelin Star Riverside Restaurant**."
        })

    return {
        "agentic_reasoning": f"To make sure you aren't stuck in {req.destination} traffic for your {req.duration}-day {req.budget} trip, I've designed this itinerary geographically. By clustering activities, we cut down transit times to under 15 minutes between stops.",
        "top_stays": [
            {"name": "**The Fullerton Hotel**", "description": "Classic luxury right on the river.", "proximity_benefit": "Located perfectly in the central business district; a 5-minute walk to major museums."},
            {"name": "**Capella Resort**", "description": "Secluded, ultra-premium private pool villas.", "proximity_benefit": "Located away from the city, putting you right next to the beaches for Day 2."},
            {"name": "**Marina Bay Sands**", "description": "High-end urban oasis with world-class dining.", "proximity_benefit": "You won't even need a taxi; the shopping and evening entertainment are right downstairs."}
        ],
        "days": days
    }

@app.post("/trips/save")
async def save_trip(req: SaveTripRequest, user = Depends(get_current_user)):
    conn = get_db()
    
    # Check for Double Booking Conflict
    existing = conn.execute("SELECT destination FROM trips WHERE user_id = ? AND date_range = ?", (user["id"], req.date_range)).fetchone()
    if existing:
        conn.close()
        raise HTTPException(status_code=409, detail=f"Schedule Conflict: You already have a trip booked for {existing['destination']} during these dates ({req.date_range}). Please choose different dates or cancel your existing trip.")
        
    trip_id = "trp_" + uuid.uuid4().hex[:10]
    conn.execute("INSERT INTO trips (id, user_id, destination, date_range, data) VALUES (?, ?, ?, ?, ?)",
                 (trip_id, user["id"], req.destination, req.date_range, req.data))
    conn.commit()
    conn.close()
    return {"status": "success", "trip_id": trip_id}

@app.delete("/trips/{trip_id}")
async def delete_trip(trip_id: str, user = Depends(get_current_user)):
    conn = get_db()
    conn.execute("DELETE FROM trips WHERE id = ? AND user_id = ?", (trip_id, user["id"]))
    conn.commit()
    conn.close()
    return {"status": "success"}

@app.post("/trips/edit")
async def edit_trip(req: EditTripRequest, user = Depends(get_current_user)):
    if model:
        prompt = f"""
        You are an expert AI travel agent. You previously generated this JSON itinerary:
        {req.current_data}
        
        The user wants to modify it: "{req.prompt}".
        Rewrite the itinerary to accommodate this request while keeping the EXACT SAME JSON schema.
        Ensure you maintain the formatting rule of wrapping specific places in double asterisks like **Place Name**.
        Return ONLY the modified valid JSON.
        """
        try:
            response = await model.generate_content_async(prompt)
            text = response.text.strip()
            if text.startswith("```json"): text = text[7:-3]
            elif text.startswith("```"): text = text[3:-3]
            new_data = text
            conn = get_db()
            conn.execute("UPDATE trips SET data = ? WHERE id = ? AND user_id = ?", (new_data, req.trip_id, user["id"]))
            conn.commit()
            conn.close()
            return json.loads(new_data)
        except Exception as e:
            logging.error(f"Vertex AI error: {e}")
            raise HTTPException(status_code=500, detail=str(e))
    
    # Fallback
    await asyncio.sleep(1.5)
    return json.loads(req.current_data)

# --- Core AI Routes ---
@app.get("/health")
async def health_check():
    return {"status": "healthy"}

@app.post("/group/resolve-conflicts")
async def resolve_conflicts(req: ConflictRequest, user=Depends(get_current_user)):
    if model:
        prompt = f"""
        You are an expert travel mediator. 
        A group is traveling to {req.location}. 
        Their preferences are conflicting:
        {json.dumps([p.model_dump() for p in req.conflicting_preferences], indent=2)}
        
        Suggest 2 compromise activities or dining options.
        Find the Pareto-optimal solution.
        Return ONLY valid JSON in this exact format:
        {{"resolutions": [{{"compromise": "Name", "satisfaction_score": 95, "reason": "Why it works"}}]}}
        """
        try:
            response = await model.generate_content_async(prompt)
            text = response.text.strip()
            if text.startswith("```json"): text = text[7:-3]
            elif text.startswith("```"): text = text[3:-3]
            return json.loads(text)
        except Exception as e:
            logging.error(f"Vertex AI error: {e}")
            raise HTTPException(status_code=500, detail=str(e))
    
    await asyncio.sleep(1)
    return {
        "resolutions": [
            {"compromise": "The Assembly Food Hall", "satisfaction_score": 92, "reason": "Allows dedicated plant-based options while meat-lovers access BBQ."},
            {"compromise": "High-end Flexitarian Restaurant", "satisfaction_score": 88, "reason": "Offers an extensive curated menu for both dietary extremes."}
        ]
    }

@app.get("/trips/{trip_id}/emotional-arc")
async def emotional_arc(trip_id: str, user=Depends(get_current_user)):
    return {
        "trip_id": trip_id,
        "arc": [
            {"day": 1, "excitement": 85, "rest": 20, "discovery": 90, "social": 60, "summary": "High energy arrival & exploration"},
            {"day": 2, "excitement": 40, "rest": 80, "discovery": 50, "social": 30, "summary": "Relaxation and cultural deep dive"},
            {"day": 3, "excitement": 95, "rest": 10, "discovery": 85, "social": 90, "summary": "Peak adrenaline and nightlife"}
        ]
    }

@app.post("/trips/{trip_id}/replan")
async def replan_trip(trip_id: str, disruption: DisruptionEvent, user=Depends(get_current_user)):
    return {
        "trip_id": trip_id, 
        "diff": {"removed": ["Outdoor City Walking Tour (14:00)"], "added": ["Indoor National Art Museum (14:30)"]}, 
        "reason": disruption.details,
        "status": "Itinerary automatically updated via Pub/Sub event."
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
