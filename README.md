# SlotSwapper

A peer-to-peer time-slot scheduling application where users can swap their busy time slots with other users.

## Features

- **User Authentication**: Sign up and log in with JWT-based authentication
- **Calendar Management**: Create, view, update, and delete events
- **Slot Swapping**: Mark slots as swappable and request swaps with other users
- **Marketplace**: Browse available swappable slots from other users
- **Swap Requests**: Manage incoming and outgoing swap requests
- **Real-time Updates**: Calendar updates automatically after swap acceptance

## Technology Stack

- **Backend**: Python 3.9+, FastAPI
- **Frontend**: React 18
- **Database**: SQLite
- **Authentication**: JWT (JSON Web Tokens)

## Project Structure

```
Nissi Project/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py          # FastAPI application
│   │   ├── database.py      # Database configuration
│   │   ├── models.py        # SQLAlchemy models
│   │   ├── schemas.py       # Pydantic schemas
│   │   ├── auth.py          # Authentication utilities
│   │   └── routes/
│   │       ├── auth.py      # Authentication endpoints
│   │       ├── events.py    # Event CRUD endpoints
│   │       └── swaps.py     # Swap logic endpoints
│   └── requirements.txt
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── App.js
│   │   ├── index.js
│   │   ├── pages/
│   │   │   ├── Login.js
│   │   │   ├── Signup.js
│   │   │   ├── Dashboard.js
│   │   │   ├── Marketplace.js
│   │   │   └── Requests.js
│   └── package.json
└── README.md
```

## Setup Instructions

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Create a virtual environment:
```bash
python3 -m venv venv
```

3. Activate the virtual environment:
   - On macOS/Linux:
   ```bash
   source venv/bin/activate
   ```
   - On Windows:
   ```bash
   venv\Scripts\activate
   ```

4. Install dependencies:
```bash
pip install -r requirements.txt
```

5. Run the backend server:
```bash
uvicorn app.main:app --reload
```

The backend API will be available at `http://localhost:8000`

### Frontend Setup

1. Navigate to the frontend directory:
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

The frontend will be available at `http://localhost:3000`

## API Endpoints

### Authentication
- `POST /api/auth/signup` - Create a new user account
- `POST /api/auth/login` - Login and get JWT token

### Events
- `GET /api/events` - Get all events for the current user
- `POST /api/events` - Create a new event
- `GET /api/events/{event_id}` - Get a specific event
- `PUT /api/events/{event_id}` - Update an event
- `DELETE /api/events/{event_id}` - Delete an event

### Swaps
- `GET /api/swappable-slots` - Get all swappable slots from other users
- `POST /api/swap-request` - Create a swap request
- `POST /api/swap-response/{request_id}` - Accept or reject a swap request
- `GET /api/swap-requests/incoming` - Get incoming swap requests
- `GET /api/swap-requests/outgoing` - Get outgoing swap requests

## Usage

1. **Sign Up**: Create a new account with your name, email, and password
2. **Create Events**: Add events to your calendar with start and end times
3. **Make Slots Swappable**: Mark events as "Swappable" to make them available for swapping
4. **Browse Marketplace**: View swappable slots from other users
5. **Request Swaps**: Select a slot from the marketplace and offer one of your swappable slots
6. **Manage Requests**: Accept or reject incoming swap requests in the Requests page

## Database

The SQLite database (`slotswapper.db`) will be created automatically in the backend directory when you first run the application. The database includes:

- **Users**: User accounts with authentication credentials
- **Events**: Calendar events with status (BUSY, SWAPPABLE, SWAP_PENDING)
- **SwapRequests**: Swap requests with status (PENDING, ACCEPTED, REJECTED)

## Notes

- The JWT secret key in `backend/app/auth.py` should be changed to a secure random string in production
- CORS is configured to allow requests from `http://localhost:3000` (React dev server)
- All API endpoints (except signup and login) require authentication via Bearer token

