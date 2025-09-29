import React, { useEffect, useState } from "react";

export default function TeacherView({ socket, name, setName }) {
  const [poll, setPoll] = useState(null);
  const [title, setTitle] = useState("Demo Poll");

  useEffect(() => {
    const handleNew = (p) => setPoll(p);
    const handleUpdate = (p) => setPoll(p);
    socket.on("new-poll", handleNew);
    socket.on("poll-update", handleUpdate);
    socket.on("question-start", (data) =>
      setPoll((prev) => ({ ...prev, currentQuestionIndex: data.questionIndex }))
    );
    socket.on("question-end", ({ questionIndex, results }) => {
      setPoll((prev) => {
        if (!prev) return prev;
        const q = prev.questions[questionIndex];
        const updated = { ...prev };
        updated.questions = [...prev.questions];
        updated.questions[questionIndex] = {
          ...q,
          options: q.options.map((o) => ({
            ...o,
            votes: results.find((r) => r.id === o.id)?.votes || 0,
          })),
        };
        return updated;
      });
    });
    return () => {
      socket.off("new-poll", handleNew);
      socket.off("poll-update", handleUpdate);
    };
  }, [socket]);

  const createDemo = () => {
    socket.emit("create-demo-poll", { title });
  };

  const startQuestion = (i) => {
    if (!poll) return alert("No poll available");
    socket.emit("start-question", { pollId: poll.id, questionIndex: i, timeLimit: 60 });
  };

  return (
    <div style={{ padding: "30px" }}>
      <h2>Teacher Dashboard</h2>
      <div style={{ marginTop: "20px" }}>
        <input
          placeholder="Your name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button onClick={createDemo} style={{ marginLeft: "10px" }}>
          Create Demo Poll
        </button>
      </div>
      {poll ? (
        <div style={{ marginTop: "20px" }}>
          <h3>
            {poll.title} (id: {poll.id})
          </h3>
          {poll.questions.map((q, idx) => (
            <div
              key={q.id}
              style={{
                border: "1px solid #eee",
                padding: "10px",
                marginTop: "10px",
              }}
            >
              <div style={{ fontWeight: 600 }}>{q.text}</div>
              <div style={{ marginTop: "8px" }}>
                {q.options.map((o) => (
                  <div key={o.id}>
                    {o.text} — Votes: {o.votes || 0}
                  </div>
                ))}
              </div>
              <div style={{ marginTop: "8px" }}>
                <button onClick={() => startQuestion(idx)}>Start Question</button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ marginTop: "20px" }}>No poll yet. Create a demo poll to begin.</div>
      )}
    </div>
  );
}
