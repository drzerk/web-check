from fastapi import FastAPI, APIRouter, WebSocket, WebSocketDisconnect, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone
import asyncio
import json

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ============= Models =============

class ChannelBase(BaseModel):
    name: str
    description: Optional[str] = ""
    avatar_url: Optional[str] = ""

class ChannelCreate(ChannelBase):
    pass

class Channel(ChannelBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    is_live: bool = False
    current_stream_id: Optional[str] = None

class StreamBase(BaseModel):
    title: str
    description: Optional[str] = ""
    channel_id: str
    thumbnail_url: Optional[str] = ""
    stream_url: Optional[str] = ""  # RTMP/HLS URL
    stream_key: Optional[str] = ""

class StreamCreate(StreamBase):
    pass

class StreamUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    thumbnail_url: Optional[str] = None
    stream_url: Optional[str] = None

class Stream(StreamBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    started_at: Optional[str] = None
    ended_at: Optional[str] = None
    is_live: bool = False
    viewer_count: int = 0

class ChatMessageCreate(BaseModel):
    stream_id: str
    username: str
    message: str
    avatar_url: Optional[str] = ""

class ChatMessage(ChatMessageCreate):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    timestamp: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class RecordingBase(BaseModel):
    stream_id: str
    channel_id: str
    title: str
    description: Optional[str] = ""
    thumbnail_url: Optional[str] = ""
    video_url: str
    duration: int = 0  # in seconds

class Recording(RecordingBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class NotificationSubscription(BaseModel):
    channel_id: str
    email: Optional[str] = ""
    enabled: bool = True

class Notification(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    channel_id: str
    channel_name: str
    stream_id: str
    stream_title: str
    message: str
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    read: bool = False

# ============= WebSocket Manager =============

class ConnectionManager:
    def __init__(self):
        # stream_id -> set of websockets
        self.active_connections: Dict[str, List[WebSocket]] = {}
        self.viewer_counts: Dict[str, int] = {}
    
    async def connect(self, websocket: WebSocket, stream_id: str):
        await websocket.accept()
        if stream_id not in self.active_connections:
            self.active_connections[stream_id] = []
            self.viewer_counts[stream_id] = 0
        self.active_connections[stream_id].append(websocket)
        self.viewer_counts[stream_id] += 1
        # Update viewer count in DB
        await db.streams.update_one(
            {"id": stream_id},
            {"$set": {"viewer_count": self.viewer_counts[stream_id]}}
        )
        # Broadcast new viewer count
        await self.broadcast_viewer_count(stream_id)
    
    def disconnect(self, websocket: WebSocket, stream_id: str):
        if stream_id in self.active_connections:
            if websocket in self.active_connections[stream_id]:
                self.active_connections[stream_id].remove(websocket)
                self.viewer_counts[stream_id] = max(0, self.viewer_counts[stream_id] - 1)
    
    async def broadcast_to_stream(self, stream_id: str, message: dict):
        if stream_id in self.active_connections:
            dead_connections = []
            for connection in self.active_connections[stream_id]:
                try:
                    await connection.send_json(message)
                except:
                    dead_connections.append(connection)
            # Clean up dead connections
            for conn in dead_connections:
                self.active_connections[stream_id].remove(conn)
    
    async def broadcast_viewer_count(self, stream_id: str):
        count = self.viewer_counts.get(stream_id, 0)
        await self.broadcast_to_stream(stream_id, {
            "type": "viewer_count",
            "count": count
        })
    
    def get_viewer_count(self, stream_id: str) -> int:
        return self.viewer_counts.get(stream_id, 0)

manager = ConnectionManager()

# ============= Channel Endpoints =============

@api_router.post("/channels", response_model=Channel)
async def create_channel(channel: ChannelCreate):
    channel_obj = Channel(**channel.model_dump())
    doc = channel_obj.model_dump()
    await db.channels.insert_one(doc)
    return channel_obj

@api_router.get("/channels", response_model=List[Channel])
async def get_channels():
    channels = await db.channels.find({}, {"_id": 0}).to_list(100)
    return channels

@api_router.get("/channels/{channel_id}", response_model=Channel)
async def get_channel(channel_id: str):
    channel = await db.channels.find_one({"id": channel_id}, {"_id": 0})
    if not channel:
        raise HTTPException(status_code=404, detail="Channel not found")
    return channel

@api_router.put("/channels/{channel_id}", response_model=Channel)
async def update_channel(channel_id: str, channel: ChannelCreate):
    result = await db.channels.update_one(
        {"id": channel_id},
        {"$set": channel.model_dump()}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Channel not found")
    updated = await db.channels.find_one({"id": channel_id}, {"_id": 0})
    return updated

@api_router.delete("/channels/{channel_id}")
async def delete_channel(channel_id: str):
    result = await db.channels.delete_one({"id": channel_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Channel not found")
    return {"message": "Channel deleted"}

# ============= Stream Endpoints =============

@api_router.post("/streams", response_model=Stream)
async def create_stream(stream: StreamCreate):
    stream_obj = Stream(**stream.model_dump())
    # Generate a unique stream key
    stream_obj.stream_key = str(uuid.uuid4())[:8]
    doc = stream_obj.model_dump()
    await db.streams.insert_one(doc)
    return stream_obj

@api_router.get("/streams", response_model=List[Stream])
async def get_streams(channel_id: Optional[str] = None, is_live: Optional[bool] = None):
    query = {}
    if channel_id:
        query["channel_id"] = channel_id
    if is_live is not None:
        query["is_live"] = is_live
    streams = await db.streams.find(query, {"_id": 0}).to_list(100)
    return streams

@api_router.get("/streams/live", response_model=List[Stream])
async def get_live_streams():
    streams = await db.streams.find({"is_live": True}, {"_id": 0}).to_list(100)
    return streams

@api_router.get("/streams/{stream_id}", response_model=Stream)
async def get_stream(stream_id: str):
    stream = await db.streams.find_one({"id": stream_id}, {"_id": 0})
    if not stream:
        raise HTTPException(status_code=404, detail="Stream not found")
    # Update viewer count from manager
    stream["viewer_count"] = manager.get_viewer_count(stream_id)
    return stream

@api_router.put("/streams/{stream_id}", response_model=Stream)
async def update_stream(stream_id: str, stream: StreamUpdate):
    update_data = {k: v for k, v in stream.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")
    result = await db.streams.update_one(
        {"id": stream_id},
        {"$set": update_data}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Stream not found")
    updated = await db.streams.find_one({"id": stream_id}, {"_id": 0})
    return updated

@api_router.delete("/streams/{stream_id}")
async def delete_stream(stream_id: str):
    result = await db.streams.delete_one({"id": stream_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Stream not found")
    return {"message": "Stream deleted"}

@api_router.post("/streams/{stream_id}/go-live", response_model=Stream)
async def go_live(stream_id: str):
    stream = await db.streams.find_one({"id": stream_id}, {"_id": 0})
    if not stream:
        raise HTTPException(status_code=404, detail="Stream not found")
    
    started_at = datetime.now(timezone.utc).isoformat()
    await db.streams.update_one(
        {"id": stream_id},
        {"$set": {"is_live": True, "started_at": started_at}}
    )
    
    # Update channel status
    await db.channels.update_one(
        {"id": stream["channel_id"]},
        {"$set": {"is_live": True, "current_stream_id": stream_id}}
    )
    
    # Create notification
    channel = await db.channels.find_one({"id": stream["channel_id"]}, {"_id": 0})
    if channel:
        notification = Notification(
            channel_id=stream["channel_id"],
            channel_name=channel.get("name", "Unknown"),
            stream_id=stream_id,
            stream_title=stream.get("title", ""),
            message=f"{channel.get('name', 'A channel')} ist jetzt LIVE: {stream.get('title', '')}"
        )
        await db.notifications.insert_one(notification.model_dump())
    
    updated = await db.streams.find_one({"id": stream_id}, {"_id": 0})
    return updated

@api_router.post("/streams/{stream_id}/go-offline", response_model=Stream)
async def go_offline(stream_id: str):
    stream = await db.streams.find_one({"id": stream_id}, {"_id": 0})
    if not stream:
        raise HTTPException(status_code=404, detail="Stream not found")
    
    ended_at = datetime.now(timezone.utc).isoformat()
    await db.streams.update_one(
        {"id": stream_id},
        {"$set": {"is_live": False, "ended_at": ended_at}}
    )
    
    # Update channel status
    await db.channels.update_one(
        {"id": stream["channel_id"]},
        {"$set": {"is_live": False, "current_stream_id": None}}
    )
    
    updated = await db.streams.find_one({"id": stream_id}, {"_id": 0})
    return updated

# ============= Chat Endpoints =============

@api_router.post("/chat", response_model=ChatMessage)
async def send_chat_message(message: ChatMessageCreate):
    chat_obj = ChatMessage(**message.model_dump())
    doc = chat_obj.model_dump()
    await db.chat_messages.insert_one(doc)
    
    # Broadcast to WebSocket clients
    await manager.broadcast_to_stream(message.stream_id, {
        "type": "chat_message",
        "data": doc
    })
    
    return chat_obj

@api_router.get("/chat/{stream_id}", response_model=List[ChatMessage])
async def get_chat_messages(stream_id: str, limit: int = 100):
    messages = await db.chat_messages.find(
        {"stream_id": stream_id},
        {"_id": 0}
    ).sort("timestamp", -1).to_list(limit)
    return list(reversed(messages))

# ============= Recording Endpoints =============

@api_router.post("/recordings", response_model=Recording)
async def create_recording(recording: RecordingBase):
    recording_obj = Recording(**recording.model_dump())
    doc = recording_obj.model_dump()
    await db.recordings.insert_one(doc)
    return recording_obj

@api_router.get("/recordings", response_model=List[Recording])
async def get_recordings(channel_id: Optional[str] = None):
    query = {}
    if channel_id:
        query["channel_id"] = channel_id
    recordings = await db.recordings.find(query, {"_id": 0}).to_list(100)
    return recordings

@api_router.get("/recordings/{recording_id}", response_model=Recording)
async def get_recording(recording_id: str):
    recording = await db.recordings.find_one({"id": recording_id}, {"_id": 0})
    if not recording:
        raise HTTPException(status_code=404, detail="Recording not found")
    return recording

@api_router.delete("/recordings/{recording_id}")
async def delete_recording(recording_id: str):
    result = await db.recordings.delete_one({"id": recording_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Recording not found")
    return {"message": "Recording deleted"}

# ============= Notification Endpoints =============

@api_router.get("/notifications", response_model=List[Notification])
async def get_notifications(unread_only: bool = False):
    query = {}
    if unread_only:
        query["read"] = False
    notifications = await db.notifications.find(query, {"_id": 0}).sort("created_at", -1).to_list(50)
    return notifications

@api_router.post("/notifications/{notification_id}/read")
async def mark_notification_read(notification_id: str):
    result = await db.notifications.update_one(
        {"id": notification_id},
        {"$set": {"read": True}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Notification not found")
    return {"message": "Notification marked as read"}

@api_router.post("/notifications/read-all")
async def mark_all_notifications_read():
    await db.notifications.update_many({}, {"$set": {"read": True}})
    return {"message": "All notifications marked as read"}

# ============= WebSocket Endpoint =============

@app.websocket("/ws/stream/{stream_id}")
async def websocket_endpoint(websocket: WebSocket, stream_id: str):
    await manager.connect(websocket, stream_id)
    try:
        while True:
            data = await websocket.receive_text()
            message_data = json.loads(data)
            
            if message_data.get("type") == "chat":
                # Handle chat message
                chat_create = ChatMessageCreate(
                    stream_id=stream_id,
                    username=message_data.get("username", "Anonymous"),
                    message=message_data.get("message", ""),
                    avatar_url=message_data.get("avatar_url", "")
                )
                chat_obj = ChatMessage(**chat_create.model_dump())
                doc = chat_obj.model_dump()
                await db.chat_messages.insert_one(doc)
                
                await manager.broadcast_to_stream(stream_id, {
                    "type": "chat_message",
                    "data": doc
                })
            elif message_data.get("type") == "ping":
                await websocket.send_json({"type": "pong"})
                
    except WebSocketDisconnect:
        manager.disconnect(websocket, stream_id)
        await manager.broadcast_viewer_count(stream_id)
        # Update DB viewer count
        await db.streams.update_one(
            {"id": stream_id},
            {"$set": {"viewer_count": manager.get_viewer_count(stream_id)}}
        )

# ============= Stats Endpoint =============

@api_router.get("/stats")
async def get_stats():
    total_channels = await db.channels.count_documents({})
    total_streams = await db.streams.count_documents({})
    live_streams = await db.streams.count_documents({"is_live": True})
    total_recordings = await db.recordings.count_documents({})
    
    return {
        "total_channels": total_channels,
        "total_streams": total_streams,
        "live_streams": live_streams,
        "total_recordings": total_recordings
    }

# ============= Root Endpoint =============

@api_router.get("/")
async def root():
    return {"message": "Live Streaming API"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
