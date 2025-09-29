import React, { useEffect, useMemo, useState } from "react";
import { io } from "socket.io-client";
import TeacherView from "./teacher/TeacherView.jsx";
import StudentView from "./student/StudentView.jsx";

const SERVER = import.meta.env.VITE_SERVER_URL || "http://localhost:4000";

function App() {
  const [role, setRole] = useState(null);
  const [name, setName] = useState("");

  const socket = useMemo(() => io(SERVER, { autoConnect: true }), []);

  useEffect(() => {
    socket.on("connect", () => console.log("connected to server", socket.id));
    socket.on("disconnect", () => console.log("disconnected"));
    return () => {
      socket.off("connect");
      socket.off("disconnect");
    };
  }, [socket]);

  if (!role) {
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          minHeight: "100vh",
          backgroundColor: "#fff",
          fontFamily: "Inter, Arial, sans-serif",
        }}
      >
        <div style={{ textAlign: "center", maxWidth: "500px", width: "100%" }}>
          <div
            style={{
              display: "inline-block",
              background: "#eee6ff",
              color: "#6b21a8",
              padding: "6px 14px",
              borderRadius: "20px",
              fontSize: "14px",
              marginBottom: "20px",
              fontWeight: 600,
            }}
          >
            ✦ Intervue Poll
          </div>

          <h1
            style={{ fontSize: "24px", fontWeight: "600", margin: "0 0 10px" }}
          >
            Welcome to the{" "}
            <span style={{ fontWeight: "700" }}>Live Polling System</span>
          </h1>
          <p
            style={{ color: "#6b7280", fontSize: "14px", marginBottom: "30px" }}
          >
            Please select the role that best describes you to begin using the
            live polling system
          </p>

          <div
            style={{
              display: "flex",
              gap: "20px",
              justifyContent: "center",
              marginBottom: "30px",
            }}
          >
            <div
              onClick={() => setRole("student")}
              style={{
                flex: 1,
                padding: "20px",
                border: "2px solid #7c3aed",
                borderRadius: "12px",
                cursor: "pointer",
                transition: "all 0.2s",
              }}
            >
              <h3 style={{ margin: "0 0 6px", fontWeight: "600" }}>
                I’m a Student
              </h3>
              <p style={{ fontSize: "13px", color: "#6b7280", margin: 0 }}>
                Lorem Ipsum is simply dummy text of the printing and typesetting
                industry
              </p>
            </div>
            <div
              onClick={() => setRole("teacher")}
              style={{
                flex: 1,
                padding: "20px",
                border: "1px solid #d1d5db",
                borderRadius: "12px",
                cursor: "pointer",
                transition: "all 0.2s",
              }}
            >
              <h3 style={{ margin: "0 0 6px", fontWeight: "600" }}>
                I’m a Teacher
              </h3>
              <p style={{ fontSize: "13px", color: "#6b7280", margin: 0 }}>
                Submit answers and view live poll results in real-time
              </p>
            </div>
          </div>

          <button
            style={{
              padding: "10px 24px",
              background: "linear-gradient(to right, #7c3aed, #6366f1)",
              border: "none",
              borderRadius: "999px",
              color: "#fff",
              fontSize: "15px",
              fontWeight: 600,
              cursor: "pointer",
            }}
            onClick={() => {
              if (!role) alert("Please choose a role first");
            }}
          >
            Continue
          </button>
        </div>
      </div>
    );
  }

  return role === "teacher" ? (
    <TeacherView socket={socket} name={name} setName={setName} />
  ) : (
    <StudentView socket={socket} name={name} setName={setName} />
  );
}

export default App;
