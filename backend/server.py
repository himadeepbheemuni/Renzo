from fastapi import FastAPI, APIRouter, HTTPException, status, Depends, File, UploadFile, Form
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone
import bcrypt
import jwt
from passlib.context import CryptContext
import shutil
import mimetypes

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create uploads directory
UPLOAD_DIR = ROOT_DIR / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)
(UPLOAD_DIR / "videos").mkdir(exist_ok=True)
(UPLOAD_DIR / "thumbnails").mkdir(exist_ok=True)

# Create the main app
app = FastAPI(title="Renzo API", description="Talent collaboration platform")

# Mount static files
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Security
security = HTTPBearer()
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
SECRET_KEY = os.environ.get("SECRET_KEY", "renzo-secret-key-change-in-production")
ALGORITHM = "HS256"

# Allowed file types
ALLOWED_VIDEO_TYPES = {
    "video/mp4": ".mp4",
    "video/avi": ".avi",
    "video/mov": ".mov",
    "video/wmv": ".wmv",
    "video/webm": ".webm"
}

ALLOWED_IMAGE_TYPES = {
    "image/jpeg": ".jpg",
    "image/jpg": ".jpg", 
    "image/png": ".png",
    "image/gif": ".gif",
    "image/webp": ".webp"
}

# Helper functions
def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    to_encode.update({"exp": datetime.now(timezone.utc).timestamp() + 86400})  # 24 hours
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        return user_id
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def save_upload_file(upload_file: UploadFile, destination: Path) -> None:
    """Save uploaded file to destination"""
    with open(destination, "wb") as buffer:
        shutil.copyfileobj(upload_file.file, buffer)

# Models
class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: EmailStr
    talent: str
    bio: Optional[str] = None
    location: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    profile_image: Optional[str] = None
    skills: List[str] = []
    looking_for_collaboration: bool = True

class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str
    talent: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserProfile(BaseModel):
    name: str
    talent: str
    bio: Optional[str] = None
    location: Optional[str] = None
    skills: List[str] = []
    looking_for_collaboration: bool = True

class Performance(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    user_name: Optional[str] = None
    user_talent: Optional[str] = None
    title: str
    description: Optional[str] = None
    video_url: Optional[str] = None
    audio_url: Optional[str] = None
    thumbnail_url: Optional[str] = None
    tags: List[str] = []
    views: int = 0
    likes: int = 0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class PerformanceCreate(BaseModel):
    title: str
    description: Optional[str] = None
    tags: List[str] = []

class Collaboration(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    initiator_id: str
    target_id: str
    message: str
    status: str = "pending"  # pending, accepted, rejected
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CollaborationRequest(BaseModel):
    target_id: str
    message: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: User

# Routes

@api_router.get("/")
async def root():
    return {"message": "Welcome to Renzo API - Where talent meets opportunity"}

# Authentication Routes
@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserCreate):
    # Check if user already exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create new user
    hashed_password = hash_password(user_data.password)
    user = User(
        name=user_data.name,
        email=user_data.email,
        talent=user_data.talent
    )
    
    user_dict = user.dict()
    user_dict["password"] = hashed_password
    
    await db.users.insert_one(user_dict)
    
    # Create access token
    access_token = create_access_token({"sub": user.id})
    
    return TokenResponse(access_token=access_token, user=user)

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(user_data: UserLogin):
    # Find user
    user_doc = await db.users.find_one({"email": user_data.email})
    if not user_doc or not verify_password(user_data.password, user_doc["password"]):
        raise HTTPException(status_code=400, detail="Invalid email or password")
    
    user = User(**{k: v for k, v in user_doc.items() if k != "password"})
    
    # Create access token
    access_token = create_access_token({"sub": user.id})
    
    return TokenResponse(access_token=access_token, user=user)

# User Routes
@api_router.get("/me", response_model=User)
async def get_current_user_profile(current_user_id: str = Depends(get_current_user)):
    user_doc = await db.users.find_one({"id": current_user_id})
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found")
    
    return User(**{k: v for k, v in user_doc.items() if k != "password"})

@api_router.put("/me", response_model=User)
async def update_profile(profile_data: UserProfile, current_user_id: str = Depends(get_current_user)):
    user_dict = profile_data.dict()
    user_dict["updated_at"] = datetime.now(timezone.utc)
    
    await db.users.update_one(
        {"id": current_user_id},
        {"$set": user_dict}
    )
    
    updated_user = await db.users.find_one({"id": current_user_id})
    return User(**{k: v for k, v in updated_user.items() if k != "password"})

@api_router.get("/talents", response_model=List[User])
async def get_talents(limit: int = 20, skip: int = 0):
    users = await db.users.find(
        {"looking_for_collaboration": True},
        {"password": 0}
    ).skip(skip).limit(limit).to_list(length=None)
    
    return [User(**user) for user in users]

@api_router.get("/users/{user_id}", response_model=User)
async def get_user_by_id(user_id: str):
    user_doc = await db.users.find_one({"id": user_id}, {"password": 0})
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found")
    
    return User(**user_doc)

# File Upload Routes
@api_router.post("/upload/video")
async def upload_video(
    file: UploadFile = File(...),
    current_user_id: str = Depends(get_current_user)
):
    # Validate file type
    if file.content_type not in ALLOWED_VIDEO_TYPES:
        raise HTTPException(
            status_code=400, 
            detail=f"Invalid file type. Allowed types: {list(ALLOWED_VIDEO_TYPES.keys())}"
        )
    
    # Generate unique filename
    file_extension = ALLOWED_VIDEO_TYPES[file.content_type]
    filename = f"{uuid.uuid4()}{file_extension}"
    file_path = UPLOAD_DIR / "videos" / filename
    
    # Save file
    await save_upload_file(file, file_path)
    
    # Return file URL
    file_url = f"/uploads/videos/{filename}"
    return {"video_url": file_url, "filename": filename}

@api_router.post("/upload/thumbnail")
async def upload_thumbnail(
    file: UploadFile = File(...),
    current_user_id: str = Depends(get_current_user)
):
    # Validate file type
    if file.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(
            status_code=400, 
            detail=f"Invalid file type. Allowed types: {list(ALLOWED_IMAGE_TYPES.keys())}"
        )
    
    # Generate unique filename
    file_extension = ALLOWED_IMAGE_TYPES[file.content_type]
    filename = f"{uuid.uuid4()}{file_extension}"
    file_path = UPLOAD_DIR / "thumbnails" / filename
    
    # Save file
    await save_upload_file(file, file_path)
    
    # Return file URL
    file_url = f"/uploads/thumbnails/{filename}"
    return {"thumbnail_url": file_url, "filename": filename}

# Performance Routes
@api_router.post("/performances", response_model=Performance)
async def create_performance(
    title: str = Form(...),
    description: str = Form(None),
    tags: str = Form(""),
    video_url: str = Form(None),
    thumbnail_url: str = Form(None),
    current_user_id: str = Depends(get_current_user)
):
    # Get user info
    user_doc = await db.users.find_one({"id": current_user_id})
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Parse tags
    tag_list = [tag.strip() for tag in tags.split(",") if tag.strip()] if tags else []
    
    performance = Performance(
        user_id=current_user_id,
        user_name=user_doc["name"],
        user_talent=user_doc["talent"],
        title=title,
        description=description,
        video_url=video_url,
        thumbnail_url=thumbnail_url,
        tags=tag_list
    )
    
    await db.performances.insert_one(performance.dict())
    return performance

@api_router.get("/performances", response_model=List[Performance])
async def get_performances(limit: int = 20, skip: int = 0):
    performances = await db.performances.find().sort("created_at", -1).skip(skip).limit(limit).to_list(length=None)
    return [Performance(**perf) for perf in performances]

@api_router.get("/performances/my", response_model=List[Performance])
async def get_my_performances(current_user_id: str = Depends(get_current_user)):
    performances = await db.performances.find({"user_id": current_user_id}).sort("created_at", -1).to_list(length=None)
    return [Performance(**perf) for perf in performances]

@api_router.get("/performances/{performance_id}", response_model=Performance)
async def get_performance(performance_id: str):
    performance_doc = await db.performances.find_one({"id": performance_id})
    if not performance_doc:
        raise HTTPException(status_code=404, detail="Performance not found")
    
    # Increment views
    await db.performances.update_one(
        {"id": performance_id},
        {"$inc": {"views": 1}}
    )
    
    performance_doc["views"] += 1
    return Performance(**performance_doc)

@api_router.post("/performances/{performance_id}/like")
async def like_performance(performance_id: str, current_user_id: str = Depends(get_current_user)):
    # Check if performance exists
    performance = await db.performances.find_one({"id": performance_id})
    if not performance:
        raise HTTPException(status_code=404, detail="Performance not found")
    
    # Check if already liked
    existing_like = await db.likes.find_one({
        "user_id": current_user_id,
        "performance_id": performance_id
    })
    
    if existing_like:
        # Unlike
        await db.likes.delete_one({"_id": existing_like["_id"]})
        await db.performances.update_one(
            {"id": performance_id},
            {"$inc": {"likes": -1}}
        )
        return {"message": "Performance unliked", "liked": False}
    else:
        # Like
        await db.likes.insert_one({
            "id": str(uuid.uuid4()),
            "user_id": current_user_id,
            "performance_id": performance_id,
            "created_at": datetime.now(timezone.utc)
        })
        await db.performances.update_one(
            {"id": performance_id},
            {"$inc": {"likes": 1}}
        )
        return {"message": "Performance liked", "liked": True}

@api_router.delete("/performances/{performance_id}")
async def delete_performance(performance_id: str, current_user_id: str = Depends(get_current_user)):
    # Check if performance exists and belongs to user
    performance = await db.performances.find_one({"id": performance_id, "user_id": current_user_id})
    if not performance:
        raise HTTPException(status_code=404, detail="Performance not found or access denied")
    
    # Delete performance
    await db.performances.delete_one({"id": performance_id})
    
    # Delete associated likes
    await db.likes.delete_many({"performance_id": performance_id})
    
    # TODO: Delete associated files
    
    return {"message": "Performance deleted successfully"}

# Collaboration Routes
@api_router.post("/collaborations", response_model=Collaboration)
async def request_collaboration(collab_data: CollaborationRequest, current_user_id: str = Depends(get_current_user)):
    # Check if target user exists
    target_user = await db.users.find_one({"id": collab_data.target_id})
    if not target_user:
        raise HTTPException(status_code=404, detail="Target user not found")
    
    # Check if collaboration request already exists
    existing_request = await db.collaborations.find_one({
        "initiator_id": current_user_id,
        "target_id": collab_data.target_id,
        "status": "pending"
    })
    
    if existing_request:
        raise HTTPException(status_code=400, detail="Collaboration request already sent")
    
    collaboration = Collaboration(
        initiator_id=current_user_id,
        target_id=collab_data.target_id,
        message=collab_data.message
    )
    
    await db.collaborations.insert_one(collaboration.dict())
    return collaboration

@api_router.get("/collaborations/received", response_model=List[Collaboration])
async def get_received_collaborations(current_user_id: str = Depends(get_current_user)):
    collaborations = await db.collaborations.find({"target_id": current_user_id}).to_list(length=None)
    return [Collaboration(**collab) for collab in collaborations]

@api_router.get("/collaborations/sent", response_model=List[Collaboration])
async def get_sent_collaborations(current_user_id: str = Depends(get_current_user)):
    collaborations = await db.collaborations.find({"initiator_id": current_user_id}).to_list(length=None)
    return [Collaboration(**collab) for collab in collaborations]

@api_router.put("/collaborations/{collaboration_id}/respond")
async def respond_to_collaboration(collaboration_id: str, status: str, current_user_id: str = Depends(get_current_user)):
    if status not in ["accepted", "rejected"]:
        raise HTTPException(status_code=400, detail="Status must be 'accepted' or 'rejected'")
    
    # Check if collaboration exists and user is the target
    collaboration = await db.collaborations.find_one({
        "id": collaboration_id,
        "target_id": current_user_id
    })
    
    if not collaboration:
        raise HTTPException(status_code=404, detail="Collaboration request not found")
    
    await db.collaborations.update_one(
        {"id": collaboration_id},
        {"$set": {"status": status, "updated_at": datetime.now(timezone.utc)}}
    )
    
    return {"message": f"Collaboration request {status}"}

# Dashboard/Analytics Routes
@api_router.get("/dashboard/stats")
async def get_dashboard_stats(current_user_id: str = Depends(get_current_user)):
    # Get user's performances
    performances = await db.performances.find({"user_id": current_user_id}).to_list(length=None)
    
    # Calculate stats
    total_performances = len(performances)
    total_views = sum(perf.get("views", 0) for perf in performances)
    total_likes = sum(perf.get("likes", 0) for perf in performances)
    
    # Get collaboration stats
    sent_requests = await db.collaborations.count_documents({"initiator_id": current_user_id})
    received_requests = await db.collaborations.count_documents({"target_id": current_user_id})
    accepted_collaborations = await db.collaborations.count_documents({
        "$or": [{"initiator_id": current_user_id}, {"target_id": current_user_id}],
        "status": "accepted"
    })
    
    return {
        "total_performances": total_performances,
        "total_views": total_views,
        "total_likes": total_likes,
        "sent_requests": sent_requests,
        "received_requests": received_requests,
        "accepted_collaborations": accepted_collaborations
    }

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("startup")
async def startup_db_client():
    logger.info("Starting up Renzo API...")
    # Create indexes for better performance
    await db.users.create_index("email", unique=True)
    await db.users.create_index("id", unique=True)
    await db.performances.create_index("user_id")
    await db.performances.create_index("created_at")
    await db.collaborations.create_index([("initiator_id", 1), ("target_id", 1)])
    await db.likes.create_index([("user_id", 1), ("performance_id", 1)], unique=True)
    logger.info("Database indexes created successfully")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
    logger.info("Database connection closed")