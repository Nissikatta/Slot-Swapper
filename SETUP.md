# Quick Setup Guide

## Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Create and activate virtual environment:
```bash
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

3. Install dependencies:
```bash
pip install -r requirements.txt
```

4. Run the server:
```bash
uvicorn app.main:app --reload
```

Or use the provided script:
```bash
./run.sh
```

The backend will run on `http://localhost:8000`

## Frontend Setup

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm start
```

The frontend will run on `http://localhost:3000`

## First Steps

1. Open `http://localhost:3000` in your browser
2. Sign up for a new account
3. Create some events in the Dashboard
4. Mark events as "Swappable" to make them available for swapping
5. Browse the Marketplace to see slots from other users
6. Request swaps and manage them in the Requests page

## Notes

- The SQLite database (`slotswapper.db`) will be created automatically in the backend directory
- Make sure both backend and frontend are running for the app to work
- You can access the API documentation at `http://localhost:8000/docs` when the backend is running

