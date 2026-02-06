const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const path = require('path');

const app = express();
app.use(cors());

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*",
  }
});

const rooms = new Map();

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  let currentRoom = null;
  let currentUser = null;

  socket.on("join",({roomId, userName }) =>{
    if(currentRoom){
      socket.leave(currentRoom)
      rooms.get(currentRoom).delete(currentUser)
      io.to(currentRoom).emit("userJoined", Array.from( rooms.get(currentRoom)));
    }

    currentRoom = roomId;
    currentUser = userName;

    socket.join(currentRoom);

    if(!rooms.has(currentRoom)) {
      rooms.set(currentRoom, new Set());
    }

    rooms.get(currentRoom).add(userName);

    io.to(currentRoom).emit("userJoined", Array.from(rooms.get(currentRoom)));
  });

  socket.on("codeChange", ({roomId, code}) =>{
    socket.to(roomId).emit("codeUpdate", code);
  });

  socket.on("leaveRoom", () =>{
    if(currentRoom && currentUser){
      rooms.get(currentRoom).delete(currentUser);
      io.to(currentRoom).emit("userJoined", Array.from(rooms.get(currentRoom)));

      socket.leave(currentRoom);

      currentRoom = null;
      currentUser = null;
    }
  });

  socket.on("typing", ({roomId, userName}) =>{
    socket.to(roomId).emit("userTyping", userName);
  });

  socket.on("languageChange",({roomId, language}) =>{
    io.to(roomId).emit("languageUpdate", language);
  });

  socket.on("disconnect",() =>{
    if(currentRoom && currentUser){
      rooms.get(currentRoom).delete(currentUser);
      io.to(currentRoom).emit("userJoined", Array.from(rooms.get(currentRoom)));
    }

    console.log("user disconnected!");
  });  

});

app.use(express.static(path.join(__dirname, "..", "frontend", "dist")));

app.use((req, res) =>{
  res.sendFile(path.join(__dirname, "..", "frontend", "dist", "index.html"));
});

server.listen(3000, () => {
  console.log("Backend running on http://localhost:3000");
});
