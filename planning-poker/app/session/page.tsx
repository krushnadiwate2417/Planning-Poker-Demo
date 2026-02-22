"use client";

import { useEffect, useState } from "react";
import { useSocket } from "@/context/SocketProvider";

type Participant = {
  uid: string;
  username: string;
  vote: number | null;
};

type Session = {
  sessionId: string;
  hostUid: string;
  revealed: boolean;
  participants: Participant[];
};

export default function Session() {
  const socket = useSocket();

  const [username, setUsername] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [uid, setUid] = useState("");
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    socket.on("session-created", ({ sessionId, uid }) => {
      setSessionId(sessionId);
      setUid(uid);
    });

    socket.on("joined-session", ({ sessionId, uid }) => {
      setSessionId(sessionId);
      setUid(uid);
    });

    socket.on("session-updated", (updatedSession) => {
      setSession(updatedSession);
    });

    return () => {
      socket.off("session-created");
      socket.off("joined-session");
      socket.off("session-updated");
    };
  }, [socket]);

  const voteCards = [1, 2, 3, 5, 8, 13];

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center p-8">
      <h1 className="text-4xl font-bold mb-8">Planning Poker</h1>

      {!session && (
        <div className="space-y-4 w-80">
          <input
            className="w-full p-2 rounded bg-gray-800 border border-gray-700"
            placeholder="Username"
            onChange={(e) => setUsername(e.target.value)}
          />

          <button
            onClick={() =>
              socket.emit("create-session", { username })
            }
            className="w-full bg-blue-600 hover:bg-blue-700 p-2 rounded"
          >
            Create Session
          </button>

          <input
            className="w-full p-2 rounded bg-gray-800 border border-gray-700"
            placeholder="Session ID"
            onChange={(e) => setSessionId(e.target.value)}
          />

          <button
            onClick={() =>
              socket.emit("join-session", { sessionId, username })
            }
            className="w-full bg-green-600 hover:bg-green-700 p-2 rounded"
          >
            Join Session
          </button>
        </div>
      )}

      {session && (
        <>
          <div className="mt-6 text-sm text-gray-400">
            Session ID: {session.sessionId}
          </div>

          <div className="flex gap-4 mt-8">
            {voteCards.map((card) => (
              <button
                key={card}
                onClick={() =>
                  socket.emit("vote", { sessionId, uid, vote: card })
                }
                className="bg-gray-800 hover:bg-gray-700 px-6 py-4 rounded-xl text-xl"
              >
                {card}
              </button>
            ))}
          </div>

          <div className="flex gap-4 mt-6">
            <button
              onClick={() =>
                socket.emit("reveal", { sessionId })
              }
              className="bg-purple-600 px-4 py-2 rounded"
            >
              Reveal
            </button>

            <button
              onClick={() =>
                socket.emit("reset", { sessionId })
              }
              className="bg-red-600 px-4 py-2 rounded"
            >
              Reset
            </button>
          </div>

          <div className="mt-10 grid grid-cols-2 gap-4">
            {session.participants.map((p) => (
              <div
                key={p.uid}
                className="bg-gray-800 p-4 rounded-xl text-center"
              >
                <div className="font-semibold">{p.username}</div>
                <div className="text-2xl mt-2">
                  {session.revealed ? p.vote ?? "-" : "?"}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}