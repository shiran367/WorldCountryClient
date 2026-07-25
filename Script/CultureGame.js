const API_BASE_URL = "https://proj.ruppin.ac.il/cgroup25/test2/tar1/api";


let cultureQuestionsPool = [];
let currentQuestionIndex = -1;
let currentActiveQuestion = null;
let currentScoreGained = 0;

let CurrentScoreObject = {
    ScoreId: 0,
    UserId: 0,
    QuizType: "culture",
    ScoreGained: 0,
    GameDate: null
};

let timerInterval = null;
let totalDurationSeconds = 180; 
let secondsRemaining = 180;

document.addEventListener("DOMContentLoaded", () => {
    const savedMinutes = localStorage.getItem("culture_time") || "3";
    totalDurationSeconds = parseInt(savedMinutes) * 60;
    secondsRemaining = totalDurationSeconds;

    injectTimerInterfaceHtml();
    injectTimeoutModalHtml();

    document.body.addEventListener('click', () => {
        const audio = document.getElementById("bgMusic");
        if (audio && audio.paused) {
            audio.volume = 0.12; 
            audio.play().catch(err => console.log("Audio play blocked by browser:", err));
        }
    }, { once: true });

    initializeUserArena();
    setupGameControls();
    setupModalControls(); 
    startCountdownTimer(); 
});


function injectTimerInterfaceHtml() {
    const header = document.querySelector(".arena-header");
    if (header && !document.getElementById("timerContainer")) {
        const timerHtml = `
            <div id="timerContainer" style="display:flex; flex-direction:column; align-items:center; gap:4px; min-width:140px; margin:0 15px;">
                <div style="font-size:1.25rem; font-weight:700; color:#bb86fc; display:flex; align-items:center; gap:6px; font-family:system-ui, sans-serif;">
                    <i class="fa-regular fa-clock"></i> <span id="txtCountdown">00:00</span>
                </div>
                <div style="width:100%; height:6px; background:rgba(255,255,255,0.06); border-radius:10px; overflow:hidden;">
                    <div id="barProgress" style="width:100%; height:100%; background:linear-gradient(90deg, #bb86fc, #a855f7); transition:width 1s linear;"></div>
                </div>
            </div>`;
        document.getElementById("btnExitGame").insertAdjacentHTML('afterend', timerHtml);
    }
}

function injectTimeoutModalHtml() {
    if (!document.getElementById("modalTimeout")) {
        const modalHtml = `
            <div id="modalTimeout" style="position:fixed; top:0; left:0; width:100vw; height:100vh; background:rgba(5,7,12,0.9); backdrop-filter:blur(10px); z-index:999999; display:none; justify-content:center; align-items:center;">
                <div style="background:linear-gradient(135deg, #111827 0%, #0d1117 100%); border:1px solid rgba(255,255,255,0.08); border-radius:24px; padding:40px; width:90%; max-width:440px; text-align:center; box-shadow:0 25px 60px rgba(0,0,0,0.5);">
                    <div style="font-size:3.5rem; color:#ef4444; margin-bottom:15px;"><i class="fa-solid fa-hourglass-end"></i></div>
                    <h2 style="font-size:2rem; margin:0 0 10px 0; color:#fff; font-family:system-ui, sans-serif;">Time's Up!</h2>
                    <p id="lblModalTotalScore" style="color:#bb86fc; font-size:1.35rem; font-weight:700; margin-bottom:20px; font-family:system-ui, sans-serif;"></p>
                    <div style="display:flex; flex-direction:column; gap:12px;">
                        <button id="btnModalNew" style="background:#bb86fc; color:#000; font-weight:700; padding:12px; border:none; border-radius:12px; font-size:1rem; cursor:pointer; font-family:system-ui, sans-serif;">Start New Game</button>
                        <button id="btnModalContinue" style="background:rgba(255,255,255,0.05); color:#fff; font-weight:600; padding:11px; border:1px solid rgba(255,255,255,0.1); border-radius:12px; font-size:0.95rem; cursor:pointer; font-family:system-ui, sans-serif;">Continue Game</button>
                        <button id="btnModalLeave" style="background:transparent; color:#ef4444; font-weight:600; padding:11px; border:1px solid rgba(239,68,68,0.2); border-radius:12px; font-size:0.95rem; cursor:pointer; font-family:system-ui, sans-serif;">Leave Game</button>
                    </div>
                </div>
            </div>`;
        document.body.insertAdjacentHTML('beforeend', modalHtml);
    }
}


function initializeUserArena() {
    const token = localStorage.getItem("mytoken");
    
    ajaxCall("GET", `${API_BASE_URL}/Score/GetScore?token=${encodeURIComponent(token)}&QuizType=culture`, null,
        function(data) {
            CurrentScoreObject.ScoreId = data.scoreId;
            CurrentScoreObject.UserId = data.userId;
            CurrentScoreObject.QuizType = data.quizType;
            CurrentScoreObject.ScoreGained = data.scoreGained;
            CurrentScoreObject.GameDate = data.gameDate;
            
            currentScoreGained = data.scoreGained;
            document.getElementById("lblLiveScore").textContent = currentScoreGained;
            
            loadAllCultureQuestionsBatch();
        },
        function(err) {
            console.error("Critical Failure syncing culture score schema:", err);
            loadAllCultureQuestionsBatch(); 
        }
    );
}

function loadAllCultureQuestionsBatch() {
    ajaxCall("GET", `${API_BASE_URL}/Quiz/GetCultureCountryQuestion`, null,
        function(dataList) {
            cultureQuestionsPool = dataList;
            if (cultureQuestionsPool && cultureQuestionsPool.length > 0) {
                presentRandomCultureQuestion();
            } else {
                document.getElementById("txtQuestionText").textContent = "No questions found in data pool.";
            }
        },
        function(err) {
            console.error("Error downloading comprehensive culture question matrices:", err);
            document.getElementById("txtQuestionText").textContent = "Failed to connect to the trivia bank.";
        }
    );
}

function presentRandomCultureQuestion() {
    document.getElementById("panelExplanation").classList.add("hidden");
    document.querySelectorAll(".btn-choice").forEach(b => {
        b.classList.remove("correct-choice", "wrong-choice");
        b.removeAttribute("disabled");
    });
    
    if (cultureQuestionsPool.length === 0) return;

    currentQuestionIndex = Math.floor(Math.random() * cultureQuestionsPool.length);
    currentActiveQuestion = cultureQuestionsPool[currentQuestionIndex];
    document.getElementById("txtQuestionText").textContent = currentActiveQuestion.questionText;
}

function evaluateUserResponse(userSelection) {
    document.querySelectorAll(".btn-choice").forEach(b => b.setAttribute("disabled", "true"));
    
    const isCorrect = (userSelection === currentActiveQuestion.isCorrect);
    const badge = document.getElementById("badgeResult");
    
    const selectedBtnId = userSelection ? "btnTrue" : "btnFalse";
    const targetButton = document.getElementById(selectedBtnId);
    
    if (isCorrect) {
        currentScoreGained += 1;
        targetButton.classList.add("correct-choice");
        badge.textContent = "CORRECT";
        badge.className = "explanation-badge success-state";
    } else {
        currentScoreGained -= 1;
        targetButton.classList.add("wrong-choice");
        
        const correctBtnId = currentActiveQuestion.isCorrect ? "btnTrue" : "btnFalse";
        document.getElementById(correctBtnId).classList.add("correct-choice");
        
        badge.textContent = "WRONG";
        badge.className = "explanation-badge fail-state";
    }
    
    document.getElementById("lblLiveScore").textContent = currentScoreGained;
    CurrentScoreObject.ScoreGained = currentScoreGained;
    
    document.getElementById("txtExplanation").textContent = currentActiveQuestion.explanation || "Fact metrics processed under global compliance.";
    document.getElementById("panelExplanation").classList.remove("hidden");
}

function saveProgressAndReturnToDashboard() {
    if (timerInterval) clearInterval(timerInterval);

    const token = localStorage.getItem("mytoken");
    CurrentScoreObject.GameDate = new Date().toISOString().split('T')[0];
    
    ajaxCall("PUT", `${API_BASE_URL}/Score/PutScore?token=${encodeURIComponent(token)}`, JSON.stringify(CurrentScoreObject),
        function() {
            localStorage.removeItem("culture_time"); // ניקוי ה-localStorage ביציאה
            window.location.href = "GameIndex.html";
        },
        function(err) {
            console.error("Leaderboard transmission failure:", err);
            localStorage.removeItem("culture_time");
            window.location.href = "GameIndex.html";
        }
    );
}


function startCountdownTimer() {
    if (timerInterval) clearInterval(timerInterval);
    updateTimerUi();

    timerInterval = setInterval(() => {
        secondsRemaining--;
        updateTimerUi();

        if (secondsRemaining <= 0) {
            clearInterval(timerInterval);
            // הקפצת הפופ-אפ ונעילת כפתורים
            document.getElementById("lblModalTotalScore").textContent = `Your total score is: ${currentScoreGained}`;
            document.getElementById("modalTimeout").style.display = "flex";
            document.querySelectorAll(".btn-choice").forEach(b => b.setAttribute("disabled", "true"));
        }
    }, 1000);
}

function updateTimerUi() {
    const txt = document.getElementById("txtCountdown");
    const bar = document.getElementById("barProgress");
    if (!txt || !bar) return;

    const mins = Math.floor(secondsRemaining / 60).toString().padStart(2, '0');
    const secs = (secondsRemaining % 60).toString().padStart(2, '0');
    txt.textContent = `${mins}:${secs}`;

    const pct = (secondsRemaining / totalDurationSeconds) * 100;
    bar.style.width = `${pct}%`;

    if (secondsRemaining <= 15) {
        txt.style.color = "#ef4444";
        bar.style.background = "#ef4444";
    }
}


function setupModalControls() {
    document.getElementById("btnModalNew").onclick = () => {
        document.getElementById("modalTimeout").style.display = "none";
        
        currentScoreGained = 0;
        document.getElementById("lblLiveScore").textContent = "0";
        CurrentScoreObject.ScoreGained = 0;

        secondsRemaining = totalDurationSeconds;
        document.getElementById("txtCountdown").style.color = "#bb86fc";
        document.getElementById("barProgress").style.background = "linear-gradient(90deg, #bb86fc, #a855f7)";
        
        startCountdownTimer();
        presentRandomCultureQuestion();
    };

    document.getElementById("btnModalContinue").onclick = () => {
        document.getElementById("modalTimeout").style.display = "none";
        
        const token = localStorage.getItem("mytoken");
        CurrentScoreObject.GameDate = new Date().toISOString().split('T')[0];

        ajaxCall("PUT", `${API_BASE_URL}/Score/PutScore?token=${encodeURIComponent(token)}`, JSON.stringify(CurrentScoreObject),
            function() {
                secondsRemaining = totalDurationSeconds;
                document.getElementById("txtCountdown").style.color = "#bb86fc";
                document.getElementById("barProgress").style.background = "linear-gradient(90deg, #bb86fc, #a855f7)";
                
                startCountdownTimer();
                presentRandomCultureQuestion();
            },
            function(err) { console.error("Error updating score during continue:", err); }
        );
    };

    document.getElementById("btnModalLeave").onclick = () => {
        document.getElementById("modalTimeout").style.display = "none";
        saveProgressAndReturnToDashboard();
    };
}

function setupGameControls() {
    document.getElementById("btnTrue").onclick = () => evaluateUserResponse(true);
    document.getElementById("btnFalse").onclick = () => evaluateUserResponse(false);
    document.getElementById("btnNextQuestion").onclick = presentRandomCultureQuestion;
    document.getElementById("btnExitGame").onclick = saveProgressAndReturnToDashboard;
}