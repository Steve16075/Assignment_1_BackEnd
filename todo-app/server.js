const express = require("express");
const fs = require("fs");
const path = require("path");
const bodyParser = require("body-parser");
const session = require("express-session");

const app = express();
const PORT = 3000;

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

app.use(
  session({
    secret: "secretKey123",
    resave: false,
    saveUninitialized: false,
  })
);

const usersFile = "./users.json";
const tasksFile = "./tasks.json";

// Initialize JSON files if not exist
if (!fs.existsSync(usersFile)) fs.writeFileSync(usersFile, JSON.stringify([]));
if (!fs.existsSync(tasksFile)) fs.writeFileSync(tasksFile, JSON.stringify([]));

function readJSON(file) {
  return JSON.parse(fs.readFileSync(file));
}
function writeJSON(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

// ---------------- SIGNUP ----------------
app.post("/signup", (req, res) => {
  const { username, password } = req.body;
  const users = readJSON(usersFile);

  if (users.find((u) => u.username === username)) {
    return res.json({ success: false, message: "Username already exists" });
  }

  const newUser = {
    id: Date.now(),
    username,
    password,
  };
  users.push(newUser);
  writeJSON(usersFile, users);
  res.json({ success: true, message: "Signup successful! Please login." });
});

// ---------------- LOGIN ----------------
app.post("/login", (req, res) => {
  const { username, password } = req.body;
  const users = readJSON(usersFile);

  const user = users.find(
    (u) => u.username === username && u.password === password
  );

  if (user) {
    req.session.userId = user.id;
    res.json({ success: true });
  } else {
    res.json({ success: false, message: "Invalid credentials" });
  }
});

// ---------------- LOGOUT ----------------
app.get("/logout", (req, res) => {
  req.session.destroy();
  res.redirect("/login.html");
});

// ---------------- GET TASKS ----------------
app.get("/tasks", (req, res) => {
  if (!req.session.userId) return res.status(401).json({ message: "Not logged in" });

  const tasks = readJSON(tasksFile).filter(
    (task) => task.userId === req.session.userId
  );
  res.json(tasks);
});

// ---------------- ADD TASK ----------------
app.post("/tasks", (req, res) => {
  if (!req.session.userId) return res.status(401).json({ message: "Not logged in" });

  const { title } = req.body;
  const tasks = readJSON(tasksFile);

  const newTask = {
    id: Date.now(),
    userId: req.session.userId,
    title,
    status: "pending",
  };

  tasks.push(newTask);
  writeJSON(tasksFile, tasks);
  res.json(newTask);
});

// ---------------- UPDATE TASK STATUS ----------------
app.put("/tasks/:id", (req, res) => {
  if (!req.session.userId) return res.status(401).json({ message: "Not logged in" });

  const { id } = req.params;
  const { status } = req.body;

  const tasks = readJSON(tasksFile);
  const taskIndex = tasks.findIndex(
    (t) => t.id == id && t.userId === req.session.userId
  );

  if (taskIndex === -1) return res.status(404).json({ message: "Task not found" });

  tasks[taskIndex].status = status;
  writeJSON(tasksFile, tasks);
  res.json({ success: true });
});

// ---------------- DELETE TASK ----------------
app.delete("/tasks/:id", (req, res) => {
  if (!req.session.userId) return res.status(401).json({ message: "Not logged in" });

  const { id } = req.params;
  const tasks = readJSON(tasksFile).filter(
    (t) => !(t.id == id && t.userId === req.session.userId)
  );

  writeJSON(tasksFile, tasks);
  res.json({ success: true });
});

// Default route → redirect to login page
app.get("/", (req, res) => {
  res.redirect("/login.html");
});


app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
