const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = 3000;
const PUBLIC = path.join(__dirname, "public");
const DATA = path.join(__dirname, "data", "skillbridge.json");

if (!fs.existsSync(path.dirname(DATA))) {
    fs.mkdirSync(path.dirname(DATA), { recursive: true });
}

if (!fs.existsSync(DATA) || !fs.readFileSync(DATA, "utf8").trim()) {
    fs.writeFileSync(DATA, JSON.stringify({
        goals: [
            { id: 1, title: "Complete JavaScript", done: true },
            { id: 2, title: "Learn React", done: false },
            { id: 3, title: "Build Portfolio", done: false }
        ],
        skills: [
            { name: "HTML & CSS", level: 85 },
            { name: "JavaScript", level: 65 },
            { name: "Python", level: 70 },
            { name: "React", level: 40 }
        ]
    }, null, 2));
}

function readData() {
    return JSON.parse(fs.readFileSync(DATA, "utf8"));
}

function saveData(data) {
    fs.writeFileSync(DATA, JSON.stringify(data, null, 2));
}

function send(res, status, data) {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(data));
}

const server = http.createServer((req, res) => {
    const url = new URL(req.url, `http://localhost:${PORT}`);

    if (url.pathname === "/api/dashboard" && req.method === "GET") {
        return send(res, 200, readData());
    }

    if (url.pathname === "/api/goals" && req.method === "POST") {
        let body = "";
        req.on("data", chunk => body += chunk);
        req.on("end", () => {
            try {
                const input = JSON.parse(body);
                if (!input.title || !input.title.trim()) {
                    return send(res, 400, { error: "Enter a goal title" });
                }

                const data = readData();
                const goal = {
                    id: Date.now(),
                    title: input.title.trim(),
                    done: false
                };

                data.goals.push(goal);
                saveData(data);
                send(res, 201, goal);
            } catch {
                send(res, 400, { error: "Invalid request" });
            }
        });
        return;
    }

    if (url.pathname.startsWith("/api/goals/")) {
        const id = Number(url.pathname.split("/").pop());
        const data = readData();
        const index = data.goals.findIndex(g => g.id === id);

        if (index === -1) return send(res, 404, { error: "Goal not found" });

        if (req.method === "PATCH") {
            data.goals[index].done = !data.goals[index].done;
            saveData(data);
            return send(res, 200, data.goals[index]);
        }

        if (req.method === "DELETE") {
            data.goals.splice(index, 1);
            saveData(data);
            return send(res, 200, { success: true });
        }
    }

    const requested = url.pathname === "/" ? "index.html" : decodeURIComponent(url.pathname.slice(1));
    const file = path.resolve(PUBLIC, requested);

    if (!file.startsWith(PUBLIC + path.sep)) {
        res.writeHead(403);
        return res.end("Forbidden");
    }

    const types = {
        ".html": "text/html; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".js": "application/javascript; charset=utf-8"
    };

    fs.readFile(file, (err, content) => {
        if (err) {
            res.writeHead(404);
            return res.end("File not found");
        }

        res.writeHead(200, {
            "Content-Type": types[path.extname(file)] || "text/plain"
        });
        res.end(content);
    });
});

server.listen(PORT, () => {
    console.log(`SkillBridge running at http://localhost:${PORT}`);
});
