import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import cors from "cors";
import { v4 as uuid } from "uuid";

const app = express();
app.use(cors());

const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: { origin: "*" },
});

type Participant = {
  socketId: string;
  uid: string;
  username: string;
  vote: number | null;
};

type Session = {
  sessionId: string;
  hostUid: string;
  revealed: boolean;
  participants: Participant[];
  meetingLink?: string;
};

const sessions: Record<string, Session> = {};

io.on("connection", (socket) => {
  console.log("Connected:", socket.id);

  // CREATE SESSION
  socket.on("create-session", ({ username }) => {
    const sessionId = uuid();
    const uid = uuid();

    const newSession: Session = {
      sessionId,
      hostUid: uid,
      revealed: false,
      participants: [
        {
          socketId: socket.id,
          uid,
          username,
          vote: null,
        },
      ],
    };

    sessions[sessionId] = newSession;
    socket.join(sessionId);

    socket.emit("session-created", { sessionId, uid });
    io.to(sessionId).emit("session-updated", newSession);
  });

  // JOIN SESSION
  socket.on("join-session", ({ sessionId, username }) => {
    const session = sessions[sessionId];
    if (!session) return;

    const uid = uuid();

    const participant: Participant = {
      socketId: socket.id,
      uid,
      username,
      vote: null,
    };

    session.participants.push(participant);
    socket.join(sessionId);

    socket.emit("joined-session", { sessionId, uid });
    io.to(sessionId).emit("session-updated", session);
  });

  // VOTE
  socket.on("vote", ({ sessionId, uid, vote }) => {
    const session = sessions[sessionId];
    if (!session || session.revealed) return;

    const user = session.participants.find((p) => p.uid === uid);
    if (user) user.vote = vote;

    io.to(sessionId).emit("session-updated", session);
  });

  // REVEAL
  socket.on("reveal", ({ sessionId }) => {
    const session = sessions[sessionId];
    if (!session) return;

    session.revealed = true;
    io.to(sessionId).emit("session-updated", session);
  });

  // RESET
  socket.on("reset", ({ sessionId }) => {
    const session = sessions[sessionId];
    if (!session) return;

    session.revealed = false;
    session.participants.forEach((p) => (p.vote = null));
    
    // Clear any stored meeting link when resetting the session
    if (session.meetingLink) delete session.meetingLink;

    io.to(sessionId).emit("session-updated", session);
    // Notify clients that the discussion link was cleared
    io.to(sessionId).emit("discussion-link-cleared");
  });

  // DISCUSSION LINK SENT
  socket.on("discussion-link-sent", ({ sessionId, meetingLink, message }) => {
    console.log("Discussion link received from host for session:", sessionId);
    const session = sessions[sessionId];
    if (!session) {
      console.log("Session not found:", sessionId);
      return;
    }
    
    // Store the meeting link in the session
    session.meetingLink = meetingLink;
    console.log("Broadcasting meeting link to session:", sessionId);
    
    // Broadcast to all participants in the session
    io.to(sessionId).emit("discussion-link-sent", { meetingLink, message });
  });

  // DISCONNECT
  socket.on("disconnect", () => {
    Object.values(sessions).forEach((session) => {
      session.participants = session.participants.filter(
        (p) => p.socketId !== socket.id
      );
      io.to(session.sessionId).emit("session-updated", session);
    });
  });
});

httpServer.listen(8000, () => {
  console.log("Server running on 8000");
});