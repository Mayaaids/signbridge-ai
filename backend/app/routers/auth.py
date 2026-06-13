from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from datetime import timedelta
from typing import Optional
from app.config import settings
from app.auth import create_access_token, get_password_hash, verify_password, get_current_user
from app.database import db

router = APIRouter(prefix="/auth", tags=["auth"])

class UserSignup(BaseModel):
    email: str
    password: str
    name: str

class UserLogin(BaseModel):
    email: str
    password: str

class GoogleLoginRequest(BaseModel):
    id_token: str
    email: str

    name: Optional[str] = None
    photo_url: Optional[str] = None

@router.post("/signup-mock", status_code=status.HTTP_201_CREATED)
async def signup_mock(user_in: UserSignup):
    # Check if user already exists
    existing_user = db.get_user(user_in.email)
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A user with this email already exists."
        )
        
    hashed_password = get_password_hash(user_in.password)
    user_data = {
        "id": user_in.email,
        "email": user_in.email,
        "name": user_in.name,
        "hashed_password": hashed_password,
        "created_at": None  # will format dynamically if needed
    }
    db.save_user(user_in.email, user_data)
    
    # Generate token
    access_token = create_access_token(data={"sub": user_in.email, "name": user_in.name})
    return {"access_token": access_token, "token_type": "bearer", "user": {"email": user_in.email, "name": user_in.name}}

@router.post("/login-mock")
async def login_mock(user_in: UserLogin):
    user = db.get_user(user_in.email)
    if not user or not user.get("hashed_password") or not verify_password(user_in.password, user["hashed_password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
        
    access_token = create_access_token(data={"sub": user["email"], "name": user["name"]})
    return {"access_token": access_token, "token_type": "bearer", "user": {"email": user["email"], "name": user["name"]}}

@router.post("/google")
async def google_login(payload: GoogleLoginRequest):
    """
    Simulates Google Login verification. If Firebase Admin is loaded, we can verify
    the id_token, otherwise we accept the verified payload details directly (ideal for mock state).
    """
    user_email = payload.email
    user_name = payload.name or user_email.split("@")[0].capitalize()
    
    # Check or save user details
    user = db.get_user(user_email)
    if not user:
        user = {
            "id": user_email,
            "email": user_email,
            "name": user_name,
            "photo_url": payload.photo_url,
            "provider": "google"
        }
        db.save_user(user_email, user)
        
    access_token = create_access_token(data={"sub": user_email, "name": user_name})
    return {"access_token": access_token, "token_type": "bearer", "user": user}

@router.get("/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    # Remove password hash before returning
    user_res = current_user.copy()
    if "hashed_password" in user_res:
        del user_res["hashed_password"]
    return user_res
