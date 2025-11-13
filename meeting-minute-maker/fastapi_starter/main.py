from fastapi import FastAPI, UploadFile, File, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
import shutil
import os
from datetime import datetime

app = FastAPI(title="Meeting Minute Maker - Starter")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DATA_DIR = os.path.join(os.path.dirname(__file__), "data")
os.makedirs(DATA_DIR, exist_ok=True)

# --- Pydantic models (simplified from openapi.yaml) ---
class User(BaseModel):
    id: str
    email: str
    name: Optional[str] = None
    created_at: datetime

class Topic(BaseModel):
    topic: str
    summary: str

class Decision(BaseModel):
    decision: str
    owner: Optional[str] = None
    timestamp: Optional[datetime] = None
    context: Optional[str] = None

class ActionItem(BaseModel):
    title: str
    owner: Optional[str] = None
    due_date: Optional[str] = None
    notes: Optional[str] = None
    timestamp: Optional[datetime] = None

class MeetingSummary(BaseModel):
    meeting_id: str
    title: Optional[str] = None
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    attendees: Optional[List[str]] = []
    topics: Optional[List[Topic]] = []
    decisions: Optional[List[Decision]] = []
    action_items: Optional[List[ActionItem]] = []
    weekly_goals: Optional[List[str]] = []

class CreateMeetingRequest(BaseModel):
    object_key: str
    title: Optional[str] = None
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    participants: Optional[List[str]] = []

class QueryRequest(BaseModel):
    question: str

class QueryResponse(BaseModel):
    answer: str
    sources: Optional[List[dict]] = []

# --- In-memory stores for demo purposes ---
MEETINGS = {}
SUMMARIES = {}

# --- Endpoints ---
@app.post('/api/upload-signed-url')
def upload_signed_url(payload: dict):
    # Demo: return a local file path to upload to (not a real presigned URL)
    filename = payload.get('filename')
    if not filename:
        raise HTTPException(status_code=400, detail='filename required')
    object_key = f"uploads/{uuid.uuid4().hex}_{filename}"
    upload_path = os.path.join(DATA_DIR, object_key.replace('/', os.sep))
    os.makedirs(os.path.dirname(upload_path), exist_ok=True)
    # For demo, return the local path (client should POST to /api/process in this starter)
    return {"upload_url": f"/api/process-local?path={object_key}", "object_key": object_key}


@app.post('/api/process')
def process_upload(file: UploadFile = File(...)):
    # Accept file and save locally; mimic processing and return meeting_id + summary stub
    object_key = f"uploads/{uuid.uuid4().hex}_{file.filename}"
    save_path = os.path.join(DATA_DIR, object_key.replace('/', os.sep))
    os.makedirs(os.path.dirname(save_path), exist_ok=True)
    with open(save_path, 'wb') as out:
        shutil.copyfileobj(file.file, out)
    meeting_id = uuid.uuid4().hex
    MEETINGS[meeting_id] = {
        'id': meeting_id,
        'user_id': 'demo-user',
        'title': file.filename,
        'start_time': datetime.utcnow().isoformat(),
        'end_time': None,
        'participants': [],
        'audio_s3_path': save_path,
        'transcript_s3_path': None,
        'status': 'done',
        'created_at': datetime.utcnow().isoformat()
    }
    # Create a fake summary for demo
    summary = MeetingSummary(
        meeting_id=meeting_id,
        title=file.filename,
        start_time=datetime.utcnow(),
        attendees=['alice@example.com','bob@example.com'],
        topics=[Topic(topic='Demo topic', summary='Short demo summary')],
        decisions=[Decision(decision='Demo decision', owner='alice@example.com')],
        action_items=[ActionItem(title='Demo task', owner='bob@example.com', due_date=None)],
        weekly_goals=['Demo goal']
    )
    SUMMARIES[meeting_id] = summary.dict()
    return {"meeting_id": meeting_id, "summary": SUMMARIES[meeting_id]}


@app.post('/api/meetings')
def create_meeting(req: CreateMeetingRequest):
    meeting_id = uuid.uuid4().hex
    MEETINGS[meeting_id] = {
        'id': meeting_id,
        'user_id': 'demo-user',
        'title': req.title or 'Untitled',
        'start_time': req.start_time.isoformat() if req.start_time else None,
        'end_time': req.end_time.isoformat() if req.end_time else None,
        'participants': req.participants,
        'audio_s3_path': req.object_key,
        'transcript_s3_path': None,
        'status': 'uploaded',
        'created_at': datetime.utcnow().isoformat()
    }
    return MEETINGS[meeting_id]


@app.get('/api/meetings')
def list_meetings():
    return list(MEETINGS.values())


@app.get('/api/meetings/{meeting_id}')
def get_meeting(meeting_id: str):
    if meeting_id not in MEETINGS:
        raise HTTPException(status_code=404, detail='not found')
    return {"meeting": MEETINGS[meeting_id], "summary": SUMMARIES.get(meeting_id)}


@app.post('/api/meetings/{meeting_id}/ask')
def ask_meeting(meeting_id: str, req: QueryRequest):
    # Dummy RAG: return a canned response referencing meeting_id
    if meeting_id not in MEETINGS:
        raise HTTPException(status_code=404, detail='meeting not found')
    answer = f"Demo answer to '{req.question}' for meeting {meeting_id}."
    return QueryResponse(answer=answer, sources=[])


@app.post('/api/webhook/processing-complete')
def webhook_processing_complete(payload: dict):
    # Demo: accept any payload
    return {"status": "acknowledged"}


@app.get('/api/users/me')
def me():
    return User(id='demo-user', email='demo@example.com', name='Demo User', created_at=datetime.utcnow())
