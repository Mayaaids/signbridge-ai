from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Query, status
from fastapi.middleware.cors import CORSMiddleware
import json
import logging
from app.config import settings
from app.routers import auth, history, analytics
from app.services.ai_service import ai_service
from app.auth import decode_token

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("SignBridgeAPI")

app = FastAPI(
    title=settings.PROJECT_NAME,
    version="1.0.0",
    docs_url="/docs"
)

# Enable CORS for frontend local development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Set to specific origins in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(auth.router, prefix=settings.API_V1_STR)
app.include_router(history.router, prefix=settings.API_V1_STR)
app.include_router(analytics.router, prefix=settings.API_V1_STR)

@app.get("/")
def read_root():
    return {"name": settings.PROJECT_NAME, "status": "running", "version": "1.0.0"}

# WebSocket connections tracking
class ConnectionManager:
    def __init__(self):
        self.active_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def send_json(self, message: dict, websocket: WebSocket):
        await websocket.send_json(message)

manager = ConnectionManager()

@app.websocket("/ws/prediction")
async def websocket_prediction(websocket: WebSocket, token: str = Query(None)):
    await manager.connect(websocket)
    
    # Identify user from token
    user_id = "guest_user"
    if token:
        payload = decode_token(token)
        if payload:
            user_id = payload.get("sub", "guest_user")
            
    session_id = str(id(websocket))
    logger.info(f"WebSocket client connected: session={session_id}, user={user_id}")
    
    try:
        # Initial confirmation
        await manager.send_json({
            "event": "connected",
            "session_id": session_id,
            "user_id": user_id,
            "message": "WebSocket connection established with SignBridge AI"
        }, websocket)
        
        while True:
            data = await websocket.receive_text()
            payload = json.loads(data)
            
            mode = payload.get("mode", "alphabet")
            landmarks = payload.get("landmarks", [])
            
            if mode == "clear":
                sentence = ai_service.clear_sentence(session_id, user_id)
                await manager.send_json({
                    "event": "cleared",
                    "sentence": sentence
                }, websocket)
                
            elif mode == "stop_record":
                label = payload.get("label", "CustomGesture")
                result = ai_service.stop_recording(session_id, user_id, label)
                await manager.send_json({
                    "event": "saved_gesture",
                    **result
                }, websocket)
                
            else:
                # Process landmarks
                response = ai_service.process_frame(session_id, user_id, landmarks, mode)
                await manager.send_json(response, websocket)
                
    except WebSocketDisconnect:
        manager.disconnect(websocket)
        ai_service.close_session(session_id)
        logger.info(f"WebSocket client disconnected: session={session_id}")
        
    except Exception as e:
        logger.error(f"WebSocket error in session {session_id}: {e}")
        try:
            manager.disconnect(websocket)
        except Exception:
            pass
        ai_service.close_session(session_id)
