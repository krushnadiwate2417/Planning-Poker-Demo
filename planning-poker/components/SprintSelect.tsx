"use client";

import { useEffect, useState } from "react";

type Sprint = {
  id: string;
  name: string;
  state: string;
};

export default function SprintSelect({ boardId }: { boardId: string }) {
  const [sprints, setSprints] = useState<Sprint[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!boardId) return;

    async function fetchSprints() {
      setLoading(true);

      try {
        const res = await fetch(
          `/api/jira/active-sprints?boardId=${boardId}`
        );

        const data = await res.json();
        setSprints(data?.values || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    fetchSprints();
  }, [boardId]);

  if (!boardId) return null;
  if (loading) return <p>Loading sprints...</p>;

  if (!sprints.length)
    return (
      <p className="text-gray-500 mt-4">
        No active sprints found.
      </p>
    );

  return (
    <div>
      <label className="block mb-2 font-medium">
        Select Active Sprint
      </label>

      <select className="w-full border p-2 rounded">
        {sprints.map((sprint) => (
          <option key={sprint.id} value={sprint.id}>
            {sprint.name}
          </option>
        ))}
      </select>
    </div>
  );
}