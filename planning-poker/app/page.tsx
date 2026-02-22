"use client";

import { useState } from "react";
import BoardSelect from "@/components/BoardSelect";
import SprintSelect from "@/components/SprintSelect";

export default function Home() {
  const [boardId, setBoardId] = useState("");

  return (
    <main className="max-w-lg mx-auto p-8">
      <h1 className="text-2xl font-bold mb-6">
        Planning Poker Setup
      </h1>

      <BoardSelect onSelect={setBoardId} />

      <SprintSelect boardId={boardId} />
    </main>
  );
}