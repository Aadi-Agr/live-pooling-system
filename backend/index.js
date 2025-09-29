const express = require("express");
const http = require("http");
const cors = require("cors");
const { Server } = require("socket.io");

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" },
});

const polls = {};
let pollCounter = 1;

app.get("/", (req, res) => res.send("Live Polling Backend running"));
app.get("/polls", (req, res) => res.json(Object.values(polls)));

function getLatestPollId() {
  const keys = Object.keys(polls);
  if (keys.length === 0) return null;
  let max = keys[0];
  for (const k of keys) {
    if (Number(k.split("-")[1]) > Number(max.split("-")[1])) max = k;
  }
  return max;
}

io.on("connection", (socket) => {
  console.log("client connected", socket.id);

  socket.on("join-poll", ({ pollId, role, name }) => {
    try {
      let pid = pollId;
      if (!pid) {
        pid = getLatestPollId();
        if (!pid) {
          socket.emit("no-poll", { message: "No poll exists yet" });
          return;
        }
      }
      const poll = polls[pid];
      if (!poll) {
        socket.emit("no-poll", { message: "Poll not found" });
        return;
      }
      socket.join(pid);
      poll.students[socket.id] = { id: socket.id, name, role };
      socket.emit("joined", poll);
      io.to(pid).emit("poll-update", poll);
    } catch (err) {
      console.error("join-poll error", err);
    }
  });

  socket.on("start-question", ({ pollId, questionIndex, timeLimit = 60 }) => {
    const poll = polls[pollId];
    if (!poll) return socket.emit("error", { message: "Poll not found" });
    const q = poll.questions[questionIndex];
    if (!q) return socket.emit("error", { message: "Question not found" });
    poll.currentQuestionIndex = questionIndex;
    poll.studentsAnswered = {};
    poll.timeLimit = timeLimit;
    poll.questionStart = Date.now();
    io.to(pollId).emit("question-start", {
      questionIndex,
      timeLimit,
      question: q,
    });
    setTimeout(() => {
      const latest = polls[pollId];
      if (!latest) return;
      const question = latest.questions[questionIndex];
      if (!question) return;
      io.to(pollId).emit("question-end", {
        questionIndex,
        results: question.options.map((o) => ({
          id: o.id,
          text: o.text,
          votes: o.votes || 0,
        })),
      });
    }, timeLimit * 1000);
  });

  socket.on("submit-answer", ({ pollId, questionIndex, optionId, name }) => {
    const poll = polls[pollId];
    if (!poll) return socket.emit("error", { message: "Poll not found" });
    const q = poll.questions[questionIndex];
    if (!q) return socket.emit("error", { message: "Question not found" });
    if (poll.studentsAnswered[socket.id])
      return socket.emit("already-answered", {
        message: "You already answered",
      });
    const opt = q.options.find((o) => o.id === optionId);
    if (opt) {
      opt.votes = (opt.votes || 0) + 1;
    }
    poll.studentsAnswered[socket.id] = true;
    io.to(pollId).emit("answer-submitted", {
      questionIndex,
      optionId,
      by: name,
    });
    const totalStudents = Object.values(poll.students).filter(
      (s) => s.role === "student"
    ).length;
    const answeredCount = Object.keys(poll.studentsAnswered).length;
    if (totalStudents > 0 && answeredCount >= totalStudents) {
      io.to(pollId).emit("question-end", {
        questionIndex,
        results: q.options.map((o) => ({
          id: o.id,
          text: o.text,
          votes: o.votes || 0,
        })),
      });
    }
  });

  socket.on("create-demo-poll", ({ title }) => {
    const id = "poll-" + pollCounter++;
    const questions = [
      {
        id: "q1",
        text: "Which planet is known as the Red Planet?",
        options: [
          { id: "o1", text: "Mars", votes: 0 },
          { id: "o2", text: "Venus", votes: 0 },
          { id: "o3", text: "Jupiter", votes: 0 },
          { id: "o4", text: "Saturn", votes: 0 },
        ],
      },
      {
        id: "q2",
        text: "Which gas do plants breathe?",
        options: [
          { id: "o1", text: "Carbon Dioxide", votes: 0 },
          { id: "o2", text: "Oxygen", votes: 0 },
          { id: "o3", text: "Nitrogen", votes: 0 },
          { id: "o4", text: "Hydrogen", votes: 0 },
        ],
      },
    ];
    polls[id] = {
      id,
      title: title || "Demo Poll",
      questions,
      currentQuestionIndex: -1,
      studentsAnswered: {},
      students: {},
    };
    io.emit("new-poll", polls[id]);
  });

  socket.on("disconnect", () => {
    for (const pid in polls) {
      if (polls[pid].students && polls[pid].students[socket.id]) {
        delete polls[pid].students[socket.id];
        io.to(pid).emit("poll-update", polls[pid]);
      }
    }
    console.log("client disconnected", socket.id);
  });
});

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => console.log("Server listening on", PORT));
