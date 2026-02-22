"use client";

import { useEffect, useState } from "react";

type JiraBoard = {
  id: string;
  name: string;
  type: string;
  location?: {
    displayName?: string;
  };
};

type Props = {
  onSelect: (boardId: string) => void;
};

export default function BoardSelect({ onSelect }: Props) {
  const [jiraData, setJiraData] = useState<JiraBoard[]>([]);
  const [selectedBoardId, setSelectedBoardId] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchBoards() {
      const res = await fetch("/api/jira/boards");
      const data = await res.json();
      setJiraData(data?.values || []);
      setLoading(false);
    }
    fetchBoards();
  }, []);

  const handleChange = (value: string) => {
    setSelectedBoardId(value);
    onSelect(value); // send to parent
  };

  if (loading) return <p>Loading boards...</p>;

  return (
    <div className="mb-6">
      <label className="block mb-2 font-medium">Select Board</label>

      <select
        value={selectedBoardId}
        onChange={(e) => handleChange(e.target.value)}
        className="w-full border p-2 rounded"
      >
        <option value="">-- Select Board --</option>

        {jiraData.map((board) => (
          <option key={board.id} value={board.id}>
            {board.name}
          </option>
        ))}
      </select>
    </div>
  );
}