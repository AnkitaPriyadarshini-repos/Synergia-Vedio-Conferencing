# 🚀 Synergia - FAANG-Level Real-Time WebRTC Video Conferencing Platform

[![WebRTC](https://img.shields.io/badge/WebRTC-P2P%20Mesh-6366f1?style=for-the-badge&logo=webrtc)](https://webrtc.org)
[![React](https://img.shields.io/badge/React-18.3-61dafb?style=for-the-badge&logo=react)](https://reactjs.org)
[![Node.js](https://img.shields.io/badge/Node.js-Express%20%2B%20Socket.io-339933?style=for-the-badge&logo=node.js)](https://nodejs.org)
[![License](https://img.shields.io/badge/License-MIT-green.style=for-the-badge)](LICENSE)

> Engineered by **Ankita Priyadarshini**  
> Designed to meet **Google Meet** & **Microsoft Teams** FAANG standards for real-time video conferencing, low-latency audio/video mesh, client-side AI background processing, and sub-100ms signaling.

---

## 🌟 Key Features

- 📹 **Ultra Low-Latency WebRTC P2P Mesh**: Peer-to-peer audio/video streaming using STUN/TURN fallback.
- 🎨 **AI Background Blur & Virtual Backdrop**: Client-side canvas shader for privacy blurring and custom virtual background rendering.
- 💬 **Sub-100ms Real-Time In-Call Chat**: In-meeting text chat with sender badges and timestamps.
- ✋ **Hand Raising & Reactions**: Live hand raising indicators and floating emoji animations (`👏`, `❤️`, `🚀`, `👍`, `🎉`).
- 🖥️ **Screen Sharing**: 1080p 60fps display sharing with one-click toggle.
- 👥 **Dynamic Grid Layout**: Auto-arranging participant tiles (1 to 16+ peers) with active speaker glowing gold borders.
- ⏱️ **Meeting Timer & Invitation Sharing**: One-click room link copying with QR code and toast notifications.
- 🔒 **Enterprise Security**: CORS origin control, Helmet security headers, rate-limiting middleware, and JWT user authentication.

---

## 🏗️ System Architecture

```mermaid
graph TD
    ClientA[React Web Client A] <-->|WebRTC P2P Audio/Video/Data| ClientB[React Web Client B]
    ClientA <-->|Socket.io Signaling / Room Join| SignalingServer[Node.js + Express Backend Engine]
    ClientB <-->|Socket.io Signaling / Room Join| SignalingServer
    SignalingServer <-->|JWT Auth & Meeting History| Database[(MongoDB Atlas)]
    ClientA -->|Canvas Shader| AIBlur[AI Background Processor]
```

---

## 🛠️ Tech Stack

- **Frontend**: React 18, Material UI (`@mui/material`), Lucide Icons, WebRTC Native API, Canvas Shaders
- **Backend**: Node.js, Express, Socket.io, Mongoose, JWT, Helmet, Express-Rate-Limit
- **Database**: MongoDB Atlas
- **Testing**: Node.js Native Test Runner (`node --test`)

---

## 🚦 Quick Start & Local Setup

### Prerequisites
- Node.js >= 18.x
- npm >= 9.x

### 1. Clone & Install Dependencies

```bash
# Clone repository
git clone https://github.com/AnkitaPriyadarshini-repos/Synergia-Vedio-Conferencing.git
cd Synergia-Vedio-Conferencing

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Start Backend Engine

```bash
cd backend
npm run dev
# Server listening on http://localhost:8000
```

### 3. Start Frontend Client

```bash
cd frontend
npm start
# Client running on http://localhost:3000
```

---

## 🧪 Automated Testing

Run the automated backend signaling and health test suite:

```bash
cd backend
npm test
```

---

## 🚀 Production Deployment

Deploy seamlessly via Vercel using the included `vercel.json` monorepo configuration:

```bash
# Deploy to Vercel
npx vercel --prod
```

---

Handcrafted with care by **Ankita Priyadarshini** • Synergia Video Systems