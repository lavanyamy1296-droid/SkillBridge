const $ = id => document.getElementById(id);

let dashboardData = {
    goals: [],
    skills: []
};

async function api(url, options = {}) {
    const response = await fetch(url, {
        headers: { "Content-Type": "application/json" },
        ...options
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || "Request failed");
    }

    return data;
}

async function loadDashboard() {
    try {
        dashboardData = await api("/api/dashboard");
        renderSkills();
        renderGoals();
    } catch (error) {
        alert("Unable to load dashboard. Please refresh the page.");
        console.error(error);
    }
}

function renderSkills() {
    const html = dashboardData.skills.map(skill => `
        <div class="skill-row">
            <div class="skill-info">
                <span>${escapeHTML(skill.name)}</span>
                <span>${skill.level}%</span>
            </div>
            <div class="progress">
                <div class="progress-fill" style="width:${skill.level}%"></div>
            </div>
        </div>
    `).join("");

    $("skillBars").innerHTML = html;
    $("allSkills").innerHTML = html;
    $("skillCount").textContent = dashboardData.skills.length;
}

function renderGoals() {
    const goals = dashboardData.goals;

    $("goalList").innerHTML = goals.map(goal => `
        <div class="goal-item ${goal.done ? "done" : ""}">
            <input type="checkbox" ${goal.done ? "checked" : ""}
                onchange="toggleGoal(${goal.id})">
            <span>${escapeHTML(goal.title)}</span>
            <button class="goal-delete" onclick="deleteGoal(${goal.id})">×</button>
        </div>
    `).join("");

    $("completedCount").textContent =
        goals.filter(goal => goal.done).length;
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

$("goalForm").addEventListener("submit", async event => {
    event.preventDefault();

    const title = $("goalInput").value.trim();
    if (!title) return;

    try {
        await api("/api/goals", {
            method: "POST",
            body: JSON.stringify({ title })
        });

        $("goalInput").value = "";
        await loadDashboard();
    } catch (error) {
        alert(error.message);
    }
});

async function toggleGoal(id) {
    try {
        await api(`/api/goals/${id}`, { method: "PATCH" });
        await loadDashboard();
    } catch (error) {
        alert(error.message);
    }
}

async function deleteGoal(id) {
    if (!confirm("Delete this learning goal?")) return;

    try {
        await api(`/api/goals/${id}`, { method: "DELETE" });
        await loadDashboard();
    } catch (error) {
        alert(error.message);
    }
}

function showPage(page) {
    document.querySelectorAll(".page").forEach(section => {
        section.classList.remove("active-page");
    });

    const selected = $(page);
    if (!selected) return;

    selected.classList.add("active-page");

    document.querySelectorAll(".nav-link").forEach(link => {
        link.classList.toggle("active", link.dataset.page === page);
    });

    const titles = {
        dashboard: "Dashboard",
        skills: "My Skills",
        careers: "Career Paths",
        roadmap: "Learning Roadmap",
        resume: "Resume Builder",
        interview: "Interview Preparation"
    };

    $("pageTitle").textContent = titles[page] || "Dashboard";
    history.replaceState(null, "", `#${page}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", event => {
        event.preventDefault();
        showPage(link.dataset.page);
    });
});

$("themeBtn").addEventListener("click", () => {
    document.body.classList.toggle("dark");

    const dark = document.body.classList.contains("dark");
    $("themeBtn").textContent = dark ? "☀ Light Mode" : "☾ Dark Mode";

    localStorage.setItem("skillbridge-theme", dark ? "dark" : "light");
});

if (localStorage.getItem("skillbridge-theme") === "dark") {
    document.body.classList.add("dark");
    $("themeBtn").textContent = "☀ Light Mode";
}

function selectCareer(career) {
    $("roadmapTitle").textContent = career + " Roadmap";
    showPage("roadmap");
}

$("resumeForm").addEventListener("submit", event => {
    event.preventDefault();

    const name = $("resumeName").value;
    const email = $("resumeEmail").value;
    const objective = $("resumeObjective").value;
    const skills = $("resumeSkills").value;
    const education = $("resumeEducation").value;

    $("resumePreview").innerHTML = `
        <h2>${escapeHTML(name)}</h2>
        <p>${escapeHTML(email)}</p>
        <hr style="margin:20px 0;border:0;border-top:1px solid var(--border)">
        <h3>CAREER OBJECTIVE</h3>
        <p>${escapeHTML(objective)}</p>
        <h3>TECHNICAL SKILLS</h3>
        <p>${escapeHTML(skills)}</p>
        <h3>EDUCATION</h3>
        <p>${escapeHTML(education)}</p>
        <button class="primary-btn" onclick="window.print()" style="margin-top:25px;background:var(--purple);color:white">Print / Save as PDF</button>
    `;
});

const questions = [
    {
        question: "What is the difference between HTML and CSS?",
        answer: "HTML defines the structure and content of a webpage, while CSS controls its appearance, layout, colors and styling."
    },
    {
        question: "What is JavaScript?",
        answer: "JavaScript is a programming language used to make websites interactive and dynamic."
    },
    {
        question: "What is React?",
        answer: "React is a JavaScript library used to build reusable user interface components."
    },
    {
        question: "What is a database?",
        answer: "A database is an organized collection of information that can be stored, accessed and managed efficiently."
    },
    {
        question: "What is an API?",
        answer: "An API allows different software applications to communicate and exchange information."
    }
];

let currentQuestion = 0;

function displayQuestion() {
    $("question").textContent = questions[currentQuestion].question;
    $("answer").textContent = "";
    $("answer").classList.remove("visible");
    $("answerBtn").textContent = "Show Answer";
}

$("answerBtn").addEventListener("click", () => {
    $("answer").textContent = questions[currentQuestion].answer;
    $("answer").classList.add("visible");
    $("answerBtn").textContent = "Answer Revealed";
});

$("nextQuestion").addEventListener("click", () => {
    currentQuestion = (currentQuestion + 1) % questions.length;
    displayQuestion();
});

window.addEventListener("DOMContentLoaded", () => {
    const page = location.hash.slice(1);
    showPage($(page) ? page : "dashboard");
    loadDashboard();
});