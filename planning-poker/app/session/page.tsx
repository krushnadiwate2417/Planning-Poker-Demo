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
  const [issueId, setIssueId] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [googleMeetLink, setGoogleMeetLink] = useState("");
  const [isLinkSent, setIsLinkSent] = useState(false);
  const [receivedMeetingLink, setReceivedMeetingLink] = useState("");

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

    socket.on("discussion-link-sent", ({ meetingLink }) => {
      console.log("Meeting link received:", meetingLink);
      setReceivedMeetingLink(meetingLink);
    });

    socket.on("discussion-link-cleared", () => {
      console.log("Discussion link cleared by host");
      setReceivedMeetingLink("");
    });

    return () => {
      socket.off("session-created");
      socket.off("joined-session");
      socket.off("session-updated");
      socket.off("discussion-link-sent");
    };
  }, [socket]);

  const voteCards = [1, 2, 3, 5, 8, 13];

  const calculateConsensus = () => {
    if (!session || session.participants.length === 0) return null;
    
    const votes = session.participants
      .filter((p) => p.vote !== null)
      .map((p) => p.vote as number);
    
    if (votes.length === 0) return null;
    
    // Calculate average and round to nearest card value
    const average = votes.reduce((a, b) => a + b, 0) / votes.length;
    const cardValues = [1, 2, 3, 5, 8, 13];
    
    const ans=cardValues.reduce((prev, curr) =>
      Math.abs(curr - average) < Math.abs(prev - average) ? curr : prev
    );
    console.log(ans);    

    return cardValues.reduce((prev, curr) =>
      Math.abs(curr - average) < Math.abs(prev - average) ? curr : prev
    );
  };

  const needsDiscussion = () => {
    if (!session || !session.revealed) return false;
    
    const votes = session.participants
      .filter((p) => p.vote !== null)
      .map((p) => p.vote as number);
    
    if (votes.length === 0) return false;
    
    const maxVote = Math.max(...votes);
    const minVote = Math.min(...votes);
    
    return (maxVote - minVote) > 4;
  };

  const getParticipantEmoji = (participantId: string): string => {
    const emojis = ['😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣', '😊', '😇', '🙂', '🙃', '😉', '😌', '😍', '🥰', '😘', '😗', '😚', '😙', '😜', '😛', '😝', '🤑', '😎', '🤓', '🧐', '😕', '😟', '🙁', '😲', '😞', '😖', '😢', '😭', '😤', '😠', '😡', '🤬', '😈', '👿', '💀', '☠️', '🤕', '🤐', '😬', '😳', '�️', '😧', '😨', '😰', '😥'];
    // Use participant ID to get consistent emoji for each user
    const hash = participantId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return emojis[hash % emojis.length];
  };

  const generateGoogleMeetLink = () => {
    // Generate a unique meeting name based on session ID
    const meetingName = `PokerPlanning-${sessionId.substring(0, 8)}`;
    const link = `https://meet.google.com/new?title=${encodeURIComponent(meetingName)}`;
    setGoogleMeetLink(link);
  };

  const sendLinkToParticipants = () => {
    if (googleMeetLink && session) {
      socket.emit("discussion-link-sent", {
        sessionId,
        meetingLink: googleMeetLink,
        message: `Please join the discussion at: ${googleMeetLink}`,
      });
      setIsLinkSent(true);
      setTimeout(() => setIsLinkSent(false), 3000); // Show success for 3 seconds
    }
  };

  const saveToJira = async () => {
    if (!issueId || !session) {
      setSaveMessage("Please enter Issue ID");
      return;
    }

    const consensusPoints = calculateConsensus();
    if (consensusPoints === null) {
      setSaveMessage("No valid votes to save");
      return;
    }

    setIsSaving(true);
    setSaveMessage("");

    try {
      const response = await fetch("/api/jira/add-story-points", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          issueId,
          storyPoints: consensusPoints,
        }),
      });

      if (response.ok) {
        setSaveMessage(
          `✓ Saved ${consensusPoints} points to JIRA issue ${issueId}`
        );
        setIssueId("");
      } else {
        setSaveMessage("Failed to save to JIRA");
      }
    } catch (err) {
      setSaveMessage("Error: " + (err instanceof Error ? err.message : "Unknown error"));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Header */}
      <div className="bg-gradient-to-r from-cyan-600 via-teal-600 to-blue-600 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-8 py-8">
          <h1 className="text-4xl font-bold">🎴 Planning Poker</h1>
          <p className="text-indigo-100 mt-2">Collaborative story estimation made smooth</p>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex items-center justify-center p-8">
        {!session && (
          <div className="w-full max-w-md space-y-6 bg-white p-8 rounded-xl shadow-lg border border-slate-200">
            <div className="text-center mb-4">
              <div className="text-5xl mb-2">🚀</div>
              <h2 className="text-2xl font-bold text-slate-900">Get Started</h2>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">👤 Your Name</label>
              <input
                className="w-full px-4 py-2.5 rounded-lg bg-slate-50 border-2 border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:bg-white outline-none transition"
                placeholder="Enter your username"
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>

            <button
              onClick={() =>
                socket.emit("create-session", { username })
              }
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 px-4 rounded-lg transition duration-200 flex items-center justify-center gap-2 shadow-md"
            >
              ➕ Create New Session
            </button>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t-2 border-slate-300"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-3 bg-white text-slate-500 font-semibold">OR</span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">🔗 Session ID</label>
              <input
                className="w-full px-4 py-2.5 rounded-lg bg-slate-50 border-2 border-slate-200 focus:border-green-500 focus:ring-2 focus:ring-green-200 focus:bg-white outline-none transition"
                placeholder="Paste session ID to join"
                onChange={(e) => setSessionId(e.target.value)}
              />
            </div>

            <button
              onClick={() =>
                socket.emit("join-session", { sessionId, username })
              }
              className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-4 rounded-lg transition duration-200 flex items-center justify-center gap-2 shadow-md"
            >
              ✅ Join Session
            </button>
          </div>
        )}

        {session && (
          <div className="max-w-7xl mx-auto px-8 py-8">
            {/* Session Info & Role Indicator */}
            <div className="mb-8 flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">
                  <span className="font-semibold">Session:</span>
                  <code className="ml-2 bg-slate-100 px-3 py-1 rounded text-indigo-600">{session.sessionId}</code>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-slate-600">You are:</span>
                <span className={`px-4 py-2 rounded-full font-bold text-white text-sm ${uid === session.hostUid ? 'bg-gradient-to-r from-yellow-500 to-amber-500 shadow-lg' : 'bg-gradient-to-r from-blue-500 to-cyan-500 shadow-lg'}`}>
                  {uid === session.hostUid ? '👑 HOST' : '👤 PARTICIPANT'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-6">
              {/* Left: Voting & Controls */}
              <div className="col-span-2 space-y-6">
                {/* Vote Cards */}
                <div className="bg-white rounded-xl shadow-lg border border-slate-200 p-8">
                  <h3 className="text-lg font-bold text-slate-900 mb-6">🎯 Your estimate</h3>
                  <div className="flex gap-4 flex-wrap justify-center">
                    {voteCards.map((card) => (
                      <button
                        key={card}
                        onClick={() =>
                          socket.emit("vote", { sessionId, uid, vote: card })
                        }
                        className={`px-10 py-8 rounded-xl text-5xl font-bold transition-all duration-200 ${session?.participants.find(p => p.uid === uid)?.vote === card ? 'bg-indigo-600 text-white border-2 border-indigo-700 shadow-xl transform scale-105' : 'text-slate-900 bg-white border-2 border-slate-300 hover:bg-indigo-50 hover:border-indigo-400 hover:shadow-lg'}`}
                      >
                        {card}
                      </button>
                    ))}
                  </div>
                  {session?.participants.find(p => p.uid === uid)?.vote !== null && (
                    <div className="mt-6 flex items-center justify-center gap-2 bg-green-50 border-2 border-green-400 rounded-lg py-3 px-4 animate-pulse">
                      <span className="text-xl">✅</span>
                      <span className="font-bold text-green-700">Vote Casted!</span>
                      <span className="text-2xl text-green-500">●</span>
                    </div>
                  )}
                </div>

                {/* Meeting Link Notification for Participants */}
                {receivedMeetingLink && session && uid !== session.hostUid && (
                  <div className="bg-blue-50 border-2 border-blue-400 rounded-xl p-6 animate-bounce">
                    <div className="flex items-start gap-4">
                      <div className="text-4xl">📹</div>
                      <div className="flex-1">
                        <h4 className="font-bold text-blue-700 text-lg">Join Discussion!</h4>
                        <p className="text-blue-600 text-sm mt-2 mb-3">
                          Host has started a discussion meeting for the team.
                        </p>
                        <a
                          href={receivedMeetingLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-block w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition text-center"
                        >
                          🔗 Click to Join Meeting
                        </a>
                      </div>
                    </div>
                  </div>
                )}

                {/* Host Controls */}
                {uid === session.hostUid && (
                  <div className="bg-purple-50 border-2 border-purple-200 rounded-xl p-8">
                    <h3 className="text-lg font-bold text-slate-900 mb-4">Host controls</h3>
                    <div className="flex gap-3">
                      <button
                        onClick={() =>
                          socket.emit("reveal", { sessionId })
                        }
                        className="px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white font-semibold rounded-lg transition shadow-sm hover:shadow-md"
                      >
                        Reveal
                      </button>
                      <button
                        onClick={() =>
                          socket.emit("reset", { sessionId })
                        }
                        className="px-6 py-3 bg-slate-600 hover:bg-slate-700 text-white font-semibold rounded-lg transition shadow-sm hover:shadow-md"
                      >
                        Reset
                      </button>
                    </div>
                  </div>
                )}

                {/* Discussion Warning - Full Width Below */}
                {needsDiscussion() && session.revealed && (
                  <div className="bg-red-50 border-2 border-red-300 rounded-xl p-6">
                    <div className="flex items-start gap-4 mb-4">
                      <div className="text-4xl">⚠️</div>
                      <div>
                        <h4 className="font-bold text-red-700 text-lg">Discussion Needed</h4>
                        <p className="text-red-600 text-sm mt-1">
                          Team members have voted with high variance. Discuss the estimates before proceeding.
                        </p>
                      </div>
                    </div>
                    {uid === session.hostUid && (
                      <div className="space-y-3">
                        {!googleMeetLink ? (
                          <button
                            onClick={generateGoogleMeetLink}
                            className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded-lg transition shadow-sm hover:shadow-md flex items-center justify-center gap-2"
                          >
                            📹 Generate Google Meet Link
                          </button>
                        ) : (
                          <div className="space-y-2">
                            <div className="bg-white rounded-lg p-3 border border-red-300">
                              <p className="text-xs text-slate-600 mb-1">Meeting Link:</p>
                              <a
                                href={googleMeetLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:text-blue-800 font-semibold text-sm truncate"
                              >
                                {googleMeetLink.substring(0, 50)}...
                              </a>
                            </div>
                            <button
                              onClick={sendLinkToParticipants}
                              className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-2 px-4 rounded-lg transition shadow-sm hover:shadow-md flex items-center justify-center gap-2"
                            >
                              {isLinkSent ? "✅ Sent to All!" : "📤 Send to All Participants"}
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Right: Results & Participants */}
              <div className="space-y-6">
                {/* Consensus Result */}
                <div className="bg-gradient-to-br from-indigo-600 to-purple-600 rounded-xl shadow-lg p-6 text-white">
                  <div className="text-sm font-medium text-indigo-100 mb-2">Consensus</div>
                  <div className="text-5xl font-bold">{session?.revealed ? (calculateConsensus() ?? "—") : "—"}</div>
                </div>

                {/* Participants Live */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                  <h3 className="text-sm font-bold text-slate-700 mb-4 uppercase tracking-wide">
                    Participants ({session.participants.length})
                  </h3>
                  <div className="space-y-2">
                    {session.participants.map((p) => (
                      <div
                        key={p.uid}
                        className={`flex items-center justify-between p-3 rounded-lg transition ${
                          p.uid === uid
                            ? "bg-indigo-50 border border-indigo-200"
                            : "bg-slate-50 border border-slate-200"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-2xl">{p.uid === session.hostUid ? "👑" : getParticipantEmoji(p.uid)}</span>
                          <span className="text-sm font-medium text-slate-900">{p.username}</span>
                        </div>
                        <div className="text-lg font-bold">
                          {session?.revealed
                            ? (p.vote !== null ? p.vote : "—")
                            : (p.uid === uid ? (p.vote !== null ? p.vote : "—") : "?")}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Save to JIRA */}
                {session.revealed && uid === session.hostUid && (
                  <div className="bg-green-50 border-2 border-green-300 rounded-xl p-6">
                    <h3 className="text-sm font-bold text-slate-700 mb-3 uppercase tracking-wide">
                      Save to JIRA
                    </h3>
                    <input
                      type="text"
                      placeholder="Issue ID"
                      value={issueId}
                      onChange={(e) => setIssueId(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg bg-white border border-slate-300 focus:border-green-500 focus:ring-2 focus:ring-green-200 outline-none transition mb-3"
                    />
                    <button
                      onClick={saveToJira}
                      disabled={isSaving || needsDiscussion()}
                      className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-2 rounded-lg transition text-sm"
                    >
                      {isSaving ? "⏳" : "✅"} Save
                    </button>
                    {saveMessage && (
                      <div
                        className={`mt-3 text-xs p-2 rounded ${
                          saveMessage.includes("✓") || saveMessage.includes("Saved")
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {saveMessage}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>)}
      </div>      
    </div>
  );
}