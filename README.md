# ⚽ Real-Time SSE Sports Score Feed Multiplexer

## 🚀 Overview

This project is a **real-time sports score streaming system** built using **Node.js and Server-Sent Events (SSE)**.

It simulates multiple live games and streams score updates to connected clients instantly — without requiring page refresh.

The goal of this project is to demonstrate how to build a **high-performance, scalable real-time backend system** using concepts like:

* SSE (Server-Sent Events)
* Fan-out messaging (multiplexer pattern)
* Concurrency handling
* Backpressure management
* Event replay and history

---

## 🧠 How It Works

The system has three main components:

### 1. Data Producers

Simulated game engines that generate score updates every few seconds.

### 2. SSE Multiplexer (Backend)

* Receives events from producers
* Maintains active client connections
* Filters events based on subscriptions
* Sends updates to all relevant clients

### 3. Frontend Dashboard

* Connects using `EventSource`
* Displays live scorecards
* Updates scores in real-time
* Shows connection and system stats

---

## 🏗️ Architecture

```
Producers (Game Events)
        ↓
Shared Event Bus
        ↓
SSE Multiplexer (Backend)
        ↓
Multiple Clients (Frontend / curl)
```

This follows a **fan-out pattern**, where one event is distributed to many clients efficiently.

---

## ✨ Features

### ✅ Real-Time Streaming

* Live score updates using SSE
* No polling required

### ✅ Game Subscription

* Clients can subscribe to specific games
  Example:

  ```
  /events?games=game-1,game-2
  ```

### ✅ Initial State Sync

* On connection, clients receive the latest game state immediately

### ✅ Event Replay

* Supports `Last-Event-ID` for reconnecting clients

### ✅ Heartbeat Mechanism

* Sends `: ping` every 15 seconds to keep connection alive

### ✅ Backpressure Handling

* Slow clients don’t block the system
* Events are dropped safely when buffers are full

### ✅ Live Metrics

Available at `/stats`:

* Connected clients
* Events per second
* Dropped events
* Active games

### ✅ Frontend Dashboard

* Real-time scoreboard UI
* Connection status indicator
* Dynamic score updates

---

## 📂 Project Structure

```
sports-sse-project/
│
├── docker-compose.yml
├── .env.example
│
├── server/
│   ├── index.js
│   ├── producers.js
│   ├── multiplexer.js
│   ├── events.js
│   └── Dockerfile
│
└── frontend/
    ├── index.html
    └── app.js
```

---

## ⚙️ Setup & Run

### 1️⃣ Clone the repository

```
git clone <your-repo-url>
cd sports-sse-project
```

### 2️⃣ Run using Docker

```
docker compose up --build
```

### 3️⃣ Access the app

* Frontend:
  http://localhost:8080

* Stats API:
  http://localhost:8080/stats

---

## 🔌 API Endpoints

### 📡 SSE Stream

```
GET /events
```

Optional query:

```
/events?games=game-1,game-2
```

Response format:

```
id: <event_id>
event: score_update
data: { JSON payload }
```

---

### 📊 Stats Endpoint

```
GET /stats
```

Response:

```json
{
  "connected_clients": 1,
  "events_per_second": 2,
  "total_dropped_events": 0,
  "active_games": [...]
}
```

---

## 🧪 Testing

### Test SSE via curl

```
curl -N http://localhost:8080/events
```

### Test subscription filtering

```
curl -N "http://localhost:8080/events?games=game-1"
```

---

## 📚 Key Concepts Used

* Server-Sent Events (SSE)
* Event-driven architecture
* Fan-out messaging pattern
* Concurrent client handling
* Backpressure management
* Real-time UI updates

---

## 💡 Use Cases

This architecture can be applied to:

* Live sports apps
* Stock market dashboards
* Crypto price trackers
* Notification systems
* Monitoring dashboards

---

## 🙌 Conclusion

This project demonstrates how to build a **scalable, real-time data streaming system** using simple and efficient technologies.

It focuses on performance, reliability, and clean architecture — all essential for modern backend systems.

---

## 👨‍💻 Author

Built with ❤️ using Node.js, Docker, and SSE
