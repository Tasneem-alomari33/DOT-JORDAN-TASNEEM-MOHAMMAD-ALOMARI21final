# ChatRooms — Socket.IO Chat App

Real-time multi-room chat application built with **Node.js**, **Express**, and **Socket.IO**.

---

## Features

- **Real-time messaging** via WebSockets (Socket.IO)
- **Room system** — join or create rooms, each with isolated message history
- **Typing indicators** — see when others are typing
- **Online users list** — per-room user presence
- **Message history** — last 50 messages loaded on room join
- **Create rooms** on the fly
- **System messages** for join/leave events

---

## Project Structure

```
chat-app/
├── server.js         ← Express + Socket.IO server
├── package.json
└── public/
    └── index.html    ← Frontend (HTML + CSS + vanilla JS)
```

---

## Setup & Run

```bash
# 1. Install dependencies
npm install

# 2. Start server
npm start
# or for development with auto-restart:
npm run dev

# 3. Open http://localhost:3000 in your browser
# Open multiple tabs to test real-time features!
```

---

## Socket.IO Events

### Client → Server

| Event | Payload | Description |
|-------|---------|-------------|
| `join_room` | `{ username, room }` | Join a chat room |
| `send_message` | `{ message, room }` | Send a message to current room |
| `create_room` | `{ roomName, description }` | Create a new room |
| `typing` | `{ room, isTyping }` | Broadcast typing status |

### Server → Client

| Event | Payload | Description |
|-------|---------|-------------|
| `room_list` | `[{ name, userCount, description }]` | Updated list of all rooms |
| `room_history` | `[...messages]` | Last 50 messages on room join |
| `receive_message` | `{ id, username, message, room, timestamp }` | New message |
| `room_users` | `[...usernames]` | Users in current room |
| `user_joined` | `{ username, userCount }` | User joined notification |
| `user_left` | `{ username, userCount }` | User left notification |
| `user_typing` | `{ username, isTyping }` | Typing indicator |

---

## How Room Logic Works

1. Each room is stored in a server-side `rooms` object with a `Set` of socket IDs + message history
2. When a user joins a room, they use Socket.IO's `socket.join(room)` — this groups the socket into a named channel
3. Messages are broadcast with `io.to(room).emit(...)` — only users in that room receive them
4. On disconnect, the user is removed from the room and others are notified
5. Empty non-default rooms are cleaned up automatically

---

## Tech Stack

- **Backend**: Node.js, Express 4, Socket.IO 4
- **Frontend**: Vanilla HTML/CSS/JS (no framework needed!)
- **Transport**: WebSocket with HTTP long-polling fallback (Socket.IO default)
