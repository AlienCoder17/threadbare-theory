## Threadbare Theory (FastAPI + React)

### Prerequisites

- **Python**: 3.11+ recommended
- **Node.js**: 18+ recommended
- **Yarn classic**: 1.x (`yarn -v` should show `1.*`)
- **MongoDB**: local install or Docker

### 1) Start MongoDB

If you have MongoDB installed locally, just start it and note the connection string.

If you have Docker, you can run:

```bash
docker run --name threadbare-mongo -p 27017:27017 -d mongo:7
```

This gives you a local Mongo connection string:

```text
mongodb://localhost:27017
```

### 2) Backend (FastAPI)

Create your backend env file:

- Copy `backend/.env.example` to `backend/.env`
- Fill in values (at minimum `MONGO_URL`, `DB_NAME`, `JWT_SECRET`)
- For secure cookie auth in local dev, use:
  - `COOKIE_SECURE=false`
  - `COOKIE_SAMESITE=lax`
  - `CORS_ORIGINS=http://localhost:3000`
- Set `ADMIN_EMAILS` to allow admin product management, e.g.:
  - `ADMIN_EMAILS=you@example.com`

Install and run:

```bash
cd backend
python -m venv .venv

# Windows PowerShell
.\.venv\Scripts\Activate.ps1

pip install -r requirements.txt
uvicorn server:app --reload --port 8000
```

Backend will be at `http://localhost:8000`.

### 3) Frontend (React / CRA + CRACO)

Create your frontend env file:

- Copy `frontend/.env.example` to `frontend/.env`
- Ensure `REACT_APP_BACKEND_URL` matches your backend URL (default `http://localhost:8000`)

Install and run:

```bash
cd frontend
yarn install
yarn start
```

Frontend will be at `http://localhost:3000`.

### Useful endpoints

- **Seed sample products/outfits**: `POST /api/seed`
- **List products**: `GET /api/products`
- **Admin panel**: `http://localhost:3000/admin` (requires admin role)
