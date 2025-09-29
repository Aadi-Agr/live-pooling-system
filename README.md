# Live Polling System (Final Fixed Version)

This version fixes all JSX parse issues by:
- Using `.jsx` file extensions for React components.
- Quoting all inline style values (e.g. `"20px"`) to avoid Vite parser errors.
- Updated dependencies (React 18, Vite 5, Socket.io 4.7).
- Backend logic improved (students join latest poll, timer handling).

## Run locally

### Backend
```
cd backend
npm install
npm start
```

### Frontend (Vite)
```
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 in browser (default).

Set `VITE_SERVER_URL` if your backend is running elsewhere.

---
This is a demo in-memory polling system. Teacher creates polls, students join, answer in real time, and results are shown.
# live-pooling-system
