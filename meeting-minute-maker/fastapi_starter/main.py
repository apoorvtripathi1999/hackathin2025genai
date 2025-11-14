from fastapi import FastAPI, UploadFile, File, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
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

class MeetingMetadata(BaseModel):
    id: str
    user_id: str
    title: Optional[str] = None
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    participants: Optional[List[str]] = []
    audio_s3_path: Optional[str] = None
    transcript_s3_path: Optional[str] = None
    status: str
    created_at: str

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

class MeetingDetailResponse(BaseModel):
    meeting: MeetingMetadata
    summary: Optional[MeetingSummary] = None

class CreateMeetingRequest(BaseModel):
    object_key: str
    title: Optional[str] = None
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    participants: Optional[List[str]] = []

class PresignedUploadRequest(BaseModel):
    filename: str
    content_type: str

class PresignedUploadResponse(BaseModel):
    upload_url: str
    fields: dict
    object_key: str

class QueryRequest(BaseModel):
    question: str

class QuerySource(BaseModel):
    chunk_index: int
    timestamp: str
    excerpt: str

class QueryResponse(BaseModel):
    answer: str
    sources: List[QuerySource] = []

# --- In-memory stores for demo purposes ---
MEETINGS = {}
SUMMARIES = {}

# --- Endpoints ---
@app.post('/api/upload-signed-url', response_model=PresignedUploadResponse)
def upload_signed_url(req: PresignedUploadRequest):
    filename = req.filename
    if not filename:
        raise HTTPException(status_code=400, detail='filename required')

    object_key = f"uploads/{uuid.uuid4().hex}_{filename}"
    upload_path = os.path.join(DATA_DIR, object_key.replace('/', os.sep))
    os.makedirs(os.path.dirname(upload_path), exist_ok=True)

    return PresignedUploadResponse(
        upload_url=f"/api/process-local?path={object_key}",
        fields={},  # empty form fields for demo
        object_key=object_key
    )

@app.post('/api/process', response_model=MeetingDetailResponse)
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
    return {
        "meeting": MEETINGS[meeting_id],
        "summary": SUMMARIES[meeting_id]
    }


@app.post('/api/meetings', response_model=MeetingMetadata)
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

@app.get('/api/meetings', response_model=List[MeetingMetadata])
def list_meetings(
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
):
    # For now, we ignore filters and just return all meetings
    return list(MEETINGS.values())

@app.get('/api/meetings/{meeting_id}', response_model=MeetingDetailResponse)
def get_meeting(meeting_id: str):
    if meeting_id not in MEETINGS:
        raise HTTPException(status_code=404, detail='not found')
    return {"meeting": MEETINGS[meeting_id], "summary": SUMMARIES.get(meeting_id)}


@app.post('/api/meetings/{meeting_id}/ask', response_model=QueryResponse)
def ask_meeting(meeting_id: str, req: QueryRequest):
    # Dummy RAG: return a canned response referencing meeting_id
    if meeting_id not in MEETINGS:
        raise HTTPException(status_code=404, detail='meeting not found')
    answer = f"Demo answer to '{req.question}' for meeting {meeting_id}."
return QueryResponse(
    answer=answer,
    sources=[]   # still empty for now, but schema is correct
)

@app.post('/api/webhook/processing-complete')
def webhook_processing_complete(payload: dict):
    # Demo: accept any payload
    return {"status": "acknowledged"}


@app.get('/api/users/me', response_model=User)
def me():
    return User(id='demo-user', email='demo@example.com', name='Demo User', created_at=datetime.utcnow())
