// API ENDPOINTS CONFIGURATION
const API_BASE_URL = "https://proj.ruppin.ac.il/cgroup25/test2/tar1/api"; 
const USER_API = "https://proj.ruppin.ac.il/cgroup25/test2/tar1/api/User/";


document.addEventListener("DOMContentLoaded", () => {
    const username = localStorage.getItem("username") || "GuestPlayer";
    const welcomeUserEl = document.getElementById("welcomeUser");
    if (welcomeUserEl) {
        welcomeUserEl.textContent = `Let's Play, ${username}`;
    }
    
    setupTimeSelectorEvents(); 
    loadDashboardScores();
    setupSidebarEvents();
    setupMenuEventListeners();
});

function setupTimeSelectorEvents() {
    document.querySelectorAll('.time-options button').forEach(button => {
        button.onclick = function(e) {
            e.stopPropagation();
            this.parentElement.querySelectorAll('button').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
        };
    });
}

function setupSidebarEvents() {
    const $sidebar = $("#customSidebar");
    const $toggleBtn = $("#sidebarToggleBtn").length ? $("#sidebarToggleBtn") : $(".sidebar-toggle-btn");

    $toggleBtn.off("click").click(function (e) {
        e.stopPropagation(); 
        $sidebar.addClass("active");
    });

    $(document).off("mousemove").mousemove(function (e) {
        if (e.clientX < 40) {
            $sidebar.addClass("active");
        }
    });

    $sidebar.off("mouseleave").mouseleave(function () {
        $sidebar.removeClass("active");
    });

     $("#sidebarLogout").off("click").click(function (e) {
        e.preventDefault();
        
        if (confirm("Are you sure you want to log out?")) {
            const token = localStorage.getItem("mytoken") ;
            const url = `${USER_API}Logout?token=${encodeURIComponent(token)}`;

            ajaxCall("POST", url, null, 
                function (response) {
                    localStorage.clear();
                    window.location.href = "login.html";
                }, 
                function (err) {
                    console.error("Server failed to update active status on logout:", err);
                    localStorage.clear();
                    window.location.href = "login.html";
                }
            );
        }
    });
}

function loadDashboardScores() {
    const token = localStorage.getItem("mytoken");
    
    ajaxCall("GET", `${API_BASE_URL}/Score/GetScore?token=${encodeURIComponent(token)}&QuizType=Flags`, null, 
        function(data) { 
            const lbl = document.getElementById("lblFlagsScore");
            if (lbl) lbl.textContent = data.scoreGained; 
        },
        function(err) { console.error("Error reading Flags score:", err); }
    );

    ajaxCall("GET", `${API_BASE_URL}/Score/GetScore?token=${encodeURIComponent(token)}&QuizType=culture`, null, 
        function(data) { 
            const lbl = document.getElementById("lblCultureScore");
            if (lbl) lbl.textContent = data.scoreGained; 
        },
        function(err) { console.error("Error reading Culture score:", err); }
    );
}

function setupMenuEventListeners() {
    document.querySelectorAll(".start-game-btn").forEach(btn => {
        btn.onclick = function() {
            const mode = btn.getAttribute("data-mode"); 
            
            const card = btn.closest('.game-card');
            const selectedMinutes = card.querySelector('.btn-time.active').getAttribute('data-minutes');
            
            localStorage.setItem(`${mode}_time`, selectedMinutes);
            
            if (mode === "Flags") {
                window.location.href = "FlagsGame.html";
            } else if (mode === "culture") {
                window.location.href = "CultureGame.html"; 
            }
        };
    });

    document.querySelectorAll(".btn-reset-game").forEach(btn => {
        btn.onclick = function() {
            const targetMode = btn.getAttribute("data-reset-mode");
            if (!confirm(`Are you sure you want to completely wipe out your ${targetMode} score record?`)) return;
            
            const token = localStorage.getItem("mytoken");
            
            ajaxCall("DELETE", `${API_BASE_URL}/Score/DeleteScore?token=${encodeURIComponent(token)}&QuizType=${targetMode}`, null,
                function() {
                    ajaxCall("GET", `${API_BASE_URL}/Score/GetScore?token=${encodeURIComponent(token)}&QuizType=${targetMode}`, null,
                        function() {
                            loadDashboardScores(); 
                        },
                        function(err) { console.error("Error refreshing structural state:", err); }
                    );
                },
                function(err) { console.error("Error deleting individual score record:", err); }
            );
        };
    });
}