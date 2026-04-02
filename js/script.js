let time = 25 * 60;
let initialTime = 25 * 60;
let timer = null;
let running = false;
let sessionType = "focus"; 

let sessions = 0;
let totalMinutes = 0;
let breaksCompleted = 0;

let sites = [];
let tasks = [];
let soundEnabled = true;


const notificationSound = new Audio(encodeURI('sound.wav'));
notificationSound.volume = 0.35;

// STORAGE - Load from localStorage
function loadData() {
    const saved = localStorage.getItem("focusData");
    if (saved) {
        const data = JSON.parse(saved);
        sessions = data.sessions || 0;
        totalMinutes = data.totalMinutes || 0;
        breaksCompleted = data.breaksCompleted || 0;
        sites = data.sites || [];
        tasks = data.tasks || [];
        soundEnabled = data.soundEnabled !== false;
    }
}

// STORAGE - Save to localStorage
function saveData() {
    localStorage.setItem("focusData", JSON.stringify({
        sessions,
        totalMinutes,
        breaksCompleted,
        sites,
        tasks,
        soundEnabled
    }));
}

// PLAY NOTIFICATION SOUND
function playSound() {
    if (!soundEnabled) return;

  
    if (notificationSound) {
        notificationSound.currentTime = 0;
        notificationSound.play().catch(() => {
           
            playTone();
        });
        return;
    }

    playTone();
}

// FALLBACK TONE GENERATOR
function playTone() {
    try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        oscillator.frequency.value = 800;
        oscillator.type = "sine";

        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);

        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.5);
    } catch (err) {
        console.log("Sound notification not available", err);
    }
}

// TIMER START
function startTimer() {
    if (running) return;

    running = true;
    updateButtonStates();

    timer = setInterval(() => {
        time--;

        updateDisplay();
        updateProgressBar();

        if (time <= 0) {
            clearInterval(timer);
            running = false;
            updateButtonStates();

            playSound();

            if (sessionType === "focus") {
                sessions++;
                totalMinutes += 25;
                updateStats();
                
                alert("Focus Session Complete! 🎉\n\nTake a break or continue working?");
                
                // Auto-suggest break
                document.getElementById("suggestion").innerText = `Great work! You've completed ${sessions} session(s). Take a break! ☕`;
                
            } else if (sessionType === "shortBreak") {
                breaksCompleted++;
                alert("Short Break Over! Ready to focus? 💪");
                document.getElementById("suggestion").innerText = "Refreshed? Let's get back to focus mode! 🚀";
                
            } else if (sessionType === "longBreak") {
                breaksCompleted++;
                alert("Long Break Over! Time to tackle more! 🔥");
                document.getElementById("suggestion").innerText = "Feeling recharged? Let's crush those goals! 💯";
            }

            saveData();
            time = initialTime;
            updateDisplay();
            updateProgressBar();
        }

    }, 1000);
}

// START SHORT BREAK
function startShortBreak() {
    if (running) return;
    sessionType = "shortBreak";
    time = 5 * 60;
    initialTime = 5 * 60;
    document.getElementById("timerLabel").innerText = "☕ Short Break";
    startTimer();
}

// START LONG BREAK
function startLongBreak() {
    if (running) return;
    sessionType = "longBreak";
    time = 15 * 60;
    initialTime = 15 * 60;
    document.getElementById("timerLabel").innerText = "🌙 Long Break";
    startTimer();
}

// START FOCUS SESSION
function startFocusSession() {
    if (running) return;
    sessionType = "focus";
    time = 25 * 60;
    initialTime = 25 * 60;
    document.getElementById("timerLabel").innerText = "🧠 Focus Mode";
    startTimer();
}

// PAUSE
function pauseTimer() {
    clearInterval(timer);
    running = false;
    updateButtonStates();
}

// RESET
function resetTimer() {
    clearInterval(timer);
    running = false;
    sessionType = "focus";
    time = 25 * 60;
    initialTime = 25 * 60;
    document.getElementById("timerLabel").innerText = "🧠 Focus Mode";
    updateDisplay();
    updateProgressBar();
    updateButtonStates();
    document.getElementById("suggestion").innerText = "Ready for a new session!";
}

// UPDATE TIMER UI
function updateDisplay() {
    let min = Math.floor(time / 60);
    let sec = time % 60;

    document.getElementById("timer").innerText =
        `${min}:${sec < 10 ? "0" : ""}${sec}`;
}

// UPDATE PROGRESS BAR
function updateProgressBar() {
    const progress = ((initialTime - time) / initialTime) * 100;
    const bar = document.getElementById("progressBar");
    if (bar) {
        bar.style.width = progress + "%";
    }
}

// UPDATE BUTTON STATES
function updateButtonStates() {
    const startBtns = document.querySelectorAll(".timer-btn");
    startBtns.forEach(btn => {
        btn.disabled = running;
    });
    const pauseBtn = document.getElementById("pauseBtn");
    if (pauseBtn) {
        pauseBtn.disabled = !running;
    }
}

// STATS
function updateStats() {
    document.getElementById("sessions").innerText = sessions;
    document.getElementById("totalTime").innerText = totalMinutes;
    document.getElementById("breaks").innerText = breaksCompleted;
    saveData();
    updateAI();
}

// ADD TASK
function addTask() {
    let input = document.getElementById("taskInput");
    let value = input.value.trim();

    if (value === "") return;

    tasks.push({
        text: value,
        completed: false,
        id: Date.now()
    });

    input.value = "";
    renderTasks();
    saveData();
}

// REMOVE TASK
function removeTask(id) {
    tasks = tasks.filter(t => t.id !== id);
    renderTasks();
    saveData();
}

// TOGGLE TASK COMPLETION
function toggleTask(id) {
    const task = tasks.find(t => t.id === id);
    if (task) {
        task.completed = !task.completed;
        renderTasks();
        saveData();
    }
}

// RENDER TASKS
function renderTasks() {
    let list = document.getElementById("taskList");
    if (!list) return;
    
    list.innerHTML = "";

    if (tasks.length === 0) {
        list.innerHTML = '<p style="color: #999; text-align: center;">No tasks yet. Add one to get started!</p>';
        return;
    }

    tasks.forEach(task => {
        let li = document.createElement("li");
        li.className = "task-item " + (task.completed ? "completed" : "");
        
        let checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = task.completed;
        checkbox.onchange = () => toggleTask(task.id);
        li.appendChild(checkbox);
        
        let span = document.createElement("span");
        span.textContent = task.text;
        li.appendChild(span);
        
        let btn = document.createElement("button");
        btn.textContent = "×";
        btn.className = "delete-btn";
        btn.onclick = () => removeTask(task.id);
        li.appendChild(btn);
        
        list.appendChild(li);
    });
}

// TOGGLE SOUND
function toggleSound() {
    soundEnabled = !soundEnabled;
    const btn = document.getElementById("soundBtn");
    if (btn) {
        btn.textContent = soundEnabled ? "🔊 Sound On" : "🔇 Sound Off";
    }
    saveData();
}

// ADD SITE
function addSite() {
    let input = document.getElementById("siteInput");
    let value = input.value.trim();

    if (value === "") return;


    if (!isValidSite(value)) {
        alert("Please enter a valid website (e.g., facebook.com)");
        return;
    }

    if (sites.includes(value)) {
        alert("Site already added!");
        return;
    }

    sites.push(value);
    input.value = "";
    renderSites();
    saveData();
}

// VALIDATE SITE INPUT
function isValidSite(site) {
    const urlPattern = /^([a-z0-9]+(-[a-z0-9]+)*\.)+[a-z]{2,}$/i;
    return urlPattern.test(site) || site.includes(".");
}

// REMOVE SITE
function removeSite(index) {
    sites.splice(index, 1);
    renderSites();
    saveData();
}

// SHOW SITES
function renderSites() {
    let list = document.getElementById("siteList");
    if (!list) return;
    
    list.innerHTML = "";

    sites.forEach((site, index) => {
        let li = document.createElement("li");
        li.className = "site-item";
        
        let span = document.createElement("span");
        span.textContent = `${site} 🚫`;
        li.appendChild(span);
        
        let btn = document.createElement("button");
        btn.textContent = "×";
        btn.className = "delete-btn";
        btn.onclick = () => removeSite(index);
        li.appendChild(btn);
        
        list.appendChild(li);
    });
}

async function updateAI() {
    let suggestion = document.getElementById("suggestion");


    if (sessions === 0) {
        suggestion.innerText = "Complete a session to get motivation! 🚀";
        return;
    }

    try {

        suggestion.innerText = "AI integration requires a backend server ⚙️";

    } catch (err) {
        suggestion.innerText = "Failed to get AI suggestion ⚠️";
    }
}

// DARK MODE
function toggleMode() {
    document.body.classList.toggle("dark");
}

// INIT - Run after DOM is ready
document.addEventListener("DOMContentLoaded", function() {
    loadData();
    updateDisplay();
    updateStats();
    renderSites();
    renderTasks();
    updateButtonStates();
    
    // Keyboard support
    const siteInput = document.getElementById("siteInput");
    const taskInput = document.getElementById("taskInput");
    
    if (siteInput) {
        siteInput.addEventListener("keypress", function(e) {
            if (e.key === "Enter") addSite();
        });
    }
    
    if (taskInput) {
        taskInput.addEventListener("keypress", function(e) {
            if (e.key === "Enter") addTask();
        });
    }
});