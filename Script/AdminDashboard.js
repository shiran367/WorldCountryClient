const ADMIN_API = "https://proj.ruppin.ac.il/cgroup25/test2/tar1/api/Admin/";
let originalUsersList = [];
let currentSortColumn = "";
let isSortAscending = true;

let barChartInstance = null;
let pieChartInstance = null;

$(document).ready(function () {
    const today = new Date();
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(today.getDate() - 30);

    $("#txtToDate").val(today.toISOString().split('T')[0]);
    $("#txtFromDate").val(thirtyDaysAgo.toISOString().split('T')[0]);

    fetchDashboardAnalytics();
    fetchAllUsersRegistry();

    $("#btnFetchStats").on("click", fetchDashboardAnalytics);
    $("#txtUserSearch").on("input", filterAndRenderUsers);
    
    $(".admin-table th[data-column]").on("click", function () {
        const column = $(this).data("column");
        if (currentSortColumn === column) {
            isSortAscending = !isSortAscending;
        } else {
            currentSortColumn = column;
            isSortAscending = true;
        }
        sortUsersRegistry(column);
    });

    $("#btnAdminLogout").on("click", function() {
        if(confirm("Exit back to operational secure login credentials?")) {
            localStorage.clear();
            const token = localStorage.getItem("mytoken") ;
            const url = `https://proj.ruppin.ac.il/cgroup25/test2/tar1/api/User/Logout?token=${encodeURIComponent(token)}`;
            window.location.href = "login.html";
        }
    });
});


function fetchDashboardAnalytics() {
    const fromDate = $("#txtFromDate").val();
    const toDate = $("#txtToDate").val();

    if (!fromDate || !toDate) {
        alert("Please select both start and end date borders.");
        return;
    }

    const url = `${ADMIN_API}GetData?fromDate=${fromDate}&toDate=${toDate}`;

    ajaxCall("GET", url, null, 
        function (stats) {
            renderAnalyticsCharts(stats);
        },
        function (err) {
            console.error("Metrics footprint collection engine error:", err);
        }
    );
}

function renderAnalyticsCharts(stats) {
    const labels = ['Daily Logins', 'Countries Imported', 'Countries Saved', 'Shares Created'];
    const dataValues = [
        stats.dailyLogins || 0, 
        stats.countriesImported || 0, 
        stats.countriesSaved || 0, 
        stats.sharesCreated || 0
    ];

    if (barChartInstance) barChartInstance.destroy();
    if (pieChartInstance) pieChartInstance.destroy();

    const ctxBar = document.getElementById('barChartMetrics').getContext('2d');
    barChartInstance = new Chart(ctxBar, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'System Operations Count',
                data: dataValues,
                backgroundColor: ['#f5f838', '#0ee92b', '#818cf8', '#cd1616'],
                borderWidth: 0,
                borderRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94a3b8' } },
                x: { grid: { display: false }, ticks: { color: '#94a3b8' } }
            }
        }
    });

    const ctxPie = document.getElementById('pieChartMetrics').getContext('2d');
    pieChartInstance = new Chart(ctxPie, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: dataValues,
                backgroundColor: ['#cbf838', '#41e90e', '#818cf8', '#cd1616'],
                borderColor: '#151c2c',
                borderWidth: 3
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'bottom', labels: { color: '#94a3b8', font: { size: 11 } } }
            }
        }
    });
}


function fetchAllUsersRegistry() {
    const url = `${ADMIN_API}GetAllUsers`;

    ajaxCall("GET", url, null,
        function (usersList) {
            originalUsersList = usersList;
            filterAndRenderUsers();
        },
        function (err) {
            console.error("Account framework compilation failure:", err);
            $("#usersTableBody").html('<tr><td colspan="7" style="color:var(--accent-red-alert); text-align:center;">Failed to aggregate users list metrics.</td></tr>');
        }
    );
}

function filterAndRenderUsers() {
    const searchVal = $("#txtUserSearch").val().toLowerCase().trim();

    const filtered = originalUsersList.filter(user => {
        const fullName = (user.fullName || "").toLowerCase();
        const username = (user.username || "").toLowerCase();
        return fullName.includes(searchVal) || username.includes(searchVal);
    });

    renderUsersTable(filtered);
}

function renderUsersTable(users) {
    const tbody = $("#usersTableBody");
    tbody.empty();

    if (users.length === 0) {
        tbody.html('<tr><td colspan="7" style="text-align:center;">No matching records mapped into dataset.</td></tr>');
        return;
    }

    users.forEach(user => {
        const regDate = new Date(user.registrationDate).toLocaleDateString('en-US', {
            month: 'short', day: 'numeric', year: 'numeric'
        });

        const activeStatus = user.isActive 
            ? `<span class="status-badge online"><i class="fa-solid fa-circle"></i> Active</span>`
            : `<span class="status-badge offline"><i class="fa-solid fa-circle"></i> Idle</span>`;

        const checkedAttr = user.isLocked ? "checked" : "";

        const row = `
            <tr data-id="${user.userId}">
                <td><strong>#${user.userId}</strong></td>
                <td>${user.username}</td>
                <td>${user.fullName || 'N/A'}</td>
                <td>${user.email}</td>
                <td>${regDate}</td>
                <td>${activeStatus}</td>
                <td>
                    <label class="ios-switch">
                        <input type="checkbox" ${checkedAttr} onclick="toggleUserLockRegistry(${user.userId}, this)">
                        <span class="slider-knob"></span>
                    </label>
                </td>
            </tr>
        `;
        tbody.append(row);
    });
}

function toggleUserLockRegistry(userId, checkboxElement) {
    const isCurrentlyChecked = checkboxElement.checked;
    const url = `${ADMIN_API}PostLocked?UserId=${userId}`;

    checkboxElement.disabled = true;

    ajaxCall("POST", url, null,
        function (affectedRows) {
            checkboxElement.disabled = false;
         
            const userObj = originalUsersList.find(u => u.userId === userId);
            if (userObj) userObj.isLocked = isCurrentlyChecked;
            fetchAllUsersRegistry();
        },
        function (err) {
            checkboxElement.disabled = false;
            checkboxElement.checked = !isCurrentlyChecked;
            alert("Security status mutation rejected by backend infrastructure.");
        }
    );
}

function sortUsersRegistry(column) {
    originalUsersList.sort((a, b) => {
        let valA = a[column];
        let valB = b[column];

        if (typeof valA === 'string') {
            valA = valA.toLowerCase();
            valB = valB.toLowerCase();
            return isSortAscending ? valA.localeCompare(valB) : valB.localeCompare(valA);
        }

        if (column === 'registrationDate') {
            return isSortAscending ? new Date(valA) - new Date(valB) : new Date(valB) - new Date(valA);
        }

        return isSortAscending ? valA - valB : valB - valA;
    });

    $(".admin-table th i").className = "fa-solid fa-sort sort-icon"; // Reset all
    const activeHeaderIcon = $(`.admin-table th[data-column="${column}"] i`);
    if(isSortAscending) {
        activeHeaderIcon.removeClass("fa-sort fa-sort-down").addClass("fa-sort-up");
    } else {
        activeHeaderIcon.removeClass("fa-sort fa-sort-up").addClass("fa-sort-down");
    }

    filterAndRenderUsers();
}