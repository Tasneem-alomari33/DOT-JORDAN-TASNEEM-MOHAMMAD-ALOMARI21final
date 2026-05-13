const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: '*' }
});

// Serve files
app.use(express.static(__dirname));

// Main route
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

// Track rooms and users
const rooms = {};
const users = {};

function getRoomList() {
  return Object.entries(rooms).map(([name, data]) => ({
    name,
    userCount: data.users.size,
    description: data.description
  }));
}

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);

  // Send available rooms
  socket.emit('room_list', getRoomList());

  // Join room
  socket.on('join_room', ({ username, room }) => {

    // Leave previous room
    if (users[socket.id]) {
      const prevRoom = users[socket.id].room;

      socket.leave(prevRoom);

      if (rooms[prevRoom]) {
        rooms[prevRoom].users.delete(socket.id);

        io.to(prevRoom).emit('user_left', {
          username: users[socket.id].username,
          userCount: rooms[prevRoom].users.size
        });

        io.to(prevRoom).emit(
          'room_users',
          [...rooms[prevRoom].users]
            .map(id => users[id]?.username)
            .filter(Boolean)
        );
      }
    }

    // Create room if not exists
    if (!rooms[room]) {
      rooms[room] = {
        users: new Set(),
        messages: [],
        description: `Room: ${room}`
      };
    }

    socket.join(room);

    rooms[room].users.add(socket.id);

    users[socket.id] = {
      username,
      room
    };

    // Send history
    socket.emit(
      'room_history',
      rooms[room].messages.slice(-50)
    );

    // Notify room
    io.to(room).emit('user_joined', {
      username,
      userCount: rooms[room].users.size
    });

    // Send user list
    io.to(room).emit(
      'room_users',
      [...rooms[room].users]
        .map(id => users[id]?.username)
        .filter(Boolean)
    );

    // Update rooms
    io.emit('room_list', getRoomList());

    console.log(`${username} joined room: ${room}`);
  });

  // Send message
  socket.on('send_message', ({ message, room }) => {

    const user = users[socket.id];

    if (!user || !rooms[room]) return;

    const msgData = {
      id: Date.now() + Math.random(),
      username: user.username,
      message,
      room,
      timestamp: new Date().toISOString()
    };

    rooms[room].messages.push(msgData);

    // Limit history
    if (rooms[room].messages.length > 200) {
      rooms[room].messages.shift();
    }

    io.to(room).emit('receive_message', msgData);
  });

  // Create room
  socket.on('create_room', ({ roomName, description }) => {

    const cleanName = roomName
      .trim()
      .replace(/\s+/g, '-')
      .toLowerCase();

    if (!cleanName || rooms[cleanName]) return;

    rooms[cleanName] = {
      users: new Set(),
      messages: [],
      description: description || `Room: ${cleanName}`
    };

    io.emit('room_list', getRoomList());
  });

  // Typing indicator
  socket.on('typing', ({ room, isTyping }) => {

    const user = users[socket.id];

    if (!user) return;

    socket.to(room).emit('user_typing', {
      username: user.username,
      isTyping
    });
  });

  // Disconnect
  socket.on('disconnect', () => {

    const user = users[socket.id];

    if (user) {

      const { room, username } = user;

      if (rooms[room]) {

        rooms[room].users.delete(socket.id);

        io.to(room).emit('user_left', {
          username,
          userCount: rooms[room].users.size
        });

        io.to(room).emit(
          'room_users',
          [...rooms[room].users]
            .map(id => users[id]?.username)
            .filter(Boolean)
        );

        // Remove empty custom rooms
        const defaults = ['general', 'tech', 'random'];

        if (
          rooms[room].users.size === 0 &&
          !defaults.includes(room)
        ) {
          delete rooms[room];
        }
      }

      delete users[socket.id];

      io.emit('room_list', getRoomList());
    }

    console.log(`User disconnected: ${socket.id}`);
  });
});

// Default rooms
['general', 'tech', 'random'].forEach(name => {

  rooms[name] = {
    users: new Set(),
    messages: [],
    description:
      name === 'general'
        ? 'General discussion'
        : name === 'tech'
        ? 'Tech talk'
        : 'Random stuff'
  };

});

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log(`Chat server running on http://localhost:${PORT}`);
});