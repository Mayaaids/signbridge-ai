# SignBridge AI 🚀
### AI-Powered Accessibility Communication Platform

SignBridge AI enables seamless real-time two-way communication between deaf users (using sign language) and hearing users (using speech).

---

## 🏗️ Architecture

```
                      ┌────────────────────────────────────────┐
                      │    React + Tailwind CSS (Vite Port 5173)│
                      └────────────┬──────────────▲────────────┘
                                   │              │
                     Webcam Landmarks              WebSocket Response
                         (30 fps JSON)            (Confidence + Prediction)
                                   │              │
                                   ▼              │
                      ┌───────────────────────────┴────────────┐
                      │        FastAPI Backend (Port 8000)      │
                      └────────────┬──────────────▲────────────┘
                                   │              │
                              Saves Logs      Mock Database Fallback
                                   ▼              │
                      ┌───────────────────────────┴────────────┐
                      │    Firebase Firestore (or local JSON)  │
                      └────────────────────────────────────────┘
```

---

## ✨ Features

- **Real-Time Hand Tracking**: Extracts 3D hand landmarks in the browser via MediaPipe WebAssembly (minimizes server CPU and network overhead).
- **Hybrid AI Recognition Engine**: Streams landmarks coordinates to a FastAPI backend over WebSockets, using a sequence classifier (NumPy-based Euclidean/Cosine similarity matcher) to identify static letter poses and dynamic signs.
- **Dynamic Sign Customizer (Interactive Training Studio)**: Type in any gesture name, perform the sign in front of the camera for 1-2 seconds, and save it. The system dynamically updates the classifier templates in real-time.
- **Two-Way Audio System**:
  - Deaf user signs → AI recognizes → Speech Synthesis (Text-to-Speech) reads the sentence out loud.
  - Hearing partner speaks → Speech Recognition (Speech-to-Text) transcribes voice and outputs readable text blocks.
- **Historical Transcripts & Analytics**: Save transcripts directly to Firestore (or local JSON fallback files). Explore Recharts visualization graphs (session volumes, most used phrases, daily accuracy).

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) v18+
- [Python](https://www.python.org/) v3.10+
- Webcam

### Option 1: Quick Docker Compose Run (Recommended)

Spins up both frontend and backend automatically:

```bash
docker-compose up --build
```

- Open **Frontend**: [http://localhost:5173](http://localhost:5173)
- Open **Backend Docs**: [http://localhost:8000/docs](http://localhost:8000/docs)

---

### Option 2: Running Locally (Manual Setup)

#### 1. Start the Backend (FastAPI)

```bash
cd backend
python -m venv venv
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload
```

#### 2. Start the Frontend (Vite + React)

```bash
cd frontend
npm install
npm run dev
```

---

## ⚙️ Configuration (.env)

SignBridge AI runs fully offline out-of-the-box using **Local Mock Database** fallback (saving data to `backend/data/*.json`). To link it to real Firebase/Firestore:

1. Place your Firebase Service Account JSON certificate in the `backend/` directory.
2. In `backend/.env`, set `FIREBASE_CREDENTIALS_PATH=your-service-account.json`.
3. In `frontend/src/services/firebase.js`, supply your Firebase client API keys.
