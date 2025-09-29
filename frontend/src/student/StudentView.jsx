import React, { useEffect, useState, useRef } from "react";

export default function StudentView({ socket, name, setName }) {
  const [poll, setPoll] = useState(null);
  const [joined, setJoined] = useState(false);
  const [selected, setSelected] = useState(null);
  const [results, setResults] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const timerRef = useRef(null);

  useEffect(() => {
    const handleNew = (p) => setPoll(p);
    const handleUpdate = (p) => setPoll(p);
    socket.on("new-poll", handleNew);
    socket.on("poll-update", handleUpdate);
    socket.on("joined", (p) => setPoll(p));
    socket.on("no-poll", ({ message }) => alert(message || "No poll available"));
    socket.on("question-start", ({ questionIndex, timeLimit, question }) => {
      setCurrentQuestion({ index: questionIndex, question });
      setSelected(null);
      setResults(null);
      setTimeLeft(timeLimit);
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = setInterval(() => {
        setTimeLeft((t) => {
          if (t <= 1) {
            clearInterval(timerRef.current);
            return 0;
          }
          return t - 1;
        });
      }, 1000);
    });
    socket.on("question-end", ({ questionIndex, results }) => {
      setResults(results);
      setTimeLeft(0);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    });
    return () => {
      socket.off("new-poll", handleNew);
      socket.off("poll-update", handleUpdate);
      socket.off("joined");
      socket.off("no-poll");
      socket.off("question-start");
      socket.off("question-end");
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [socket]);

  const join = () => {
    if (!name) return alert("Enter name");
    if (!poll) return alert("No poll exists yet. Please ask the teacher to create one.");
    setJoined(true);
    socket.emit("join-poll", { pollId: poll.id, role: "student", name });
  };

  const submit = () => {
    if (!currentQuestion) return;
    if (!selected) return alert("Select an option");
    socket.emit("submit-answer", {
      pollId: poll.id,
      questionIndex: currentQuestion.index,
      optionId: selected,
      name,
    });
  };

  return (
    <div style={{ padding: "30px" }}>
      <h2>Student View</h2>
      {!joined && (
        <div style={{ marginTop: "20px" }}>
          <input
            placeholder="Enter your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <button onClick={join} style={{ marginLeft: "10px" }}>
            Continue
          </button>
        </div>
      )}
      <div style={{ marginTop: "20px" }}>
        {currentQuestion ? (
          <div>
            <div style={{ fontWeight: 700 }}>{currentQuestion.question.text}</div>
            <div style={{ marginTop: "8px" }}>
              {currentQuestion.question.options.map((o) => (
                <div key={o.id}>
                  <label>
                    <input
                      type="radio"
                      name="opt"
                      value={o.id}
                      onChange={() => setSelected(o.id)}
                    />{" "}
                    {o.text}
                  </label>
                </div>
              ))}
            </div>
            <div style={{ marginTop: "8px" }}>Time left: {timeLeft}</div>
            <button onClick={submit} disabled={!selected || timeLeft <= 0}>
              Submit
            </button>
          </div>
        ) : (
          <div>Wait for teacher to ask questions...</div>
        )}
        {results && (
          <div style={{ marginTop: "20px" }}>
            <h4>Results</h4>
            {results.map((r) => (
              <div key={r.id}>
                {r.text} — {r.votes} votes
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
