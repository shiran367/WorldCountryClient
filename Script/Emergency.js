const GET_COUNTRIES_URL = "https://proj.ruppin.ac.il/cgroup25/test2/tar1/api/Vacation/GetCountryName";
const GET_EMERGENCY_URL = "https://proj.ruppin.ac.il/cgroup25/test2/tar1/api/Vacation/GetEmergency";

$(document).ready(function () {
    loadEmergencyCountries();
    setupSidebarEvents();

    $("#countrySelect").on("change", function () {
        let selectedCountry = $(this).val();

        if (selectedCountry) {
            fetchEmergencyData(selectedCountry);
        } else {
            $("#notepadContainer").fadeOut(200);
            $("#emptyState").fadeIn(200);
        }
    });
});

function loadEmergencyCountries() {
    ajaxCall(
        "GET",
        GET_COUNTRIES_URL,
        null,
        function (countries) {
            let optionsHtml = '';

            if (Array.isArray(countries) && countries.length > 0) {
                countries.sort().forEach(countryName => {
                    optionsHtml += `<option value="${countryName}">`;
                });
            }

            $("#countryDatalist").html(optionsHtml);
        },
        function (xhr) {
            console.error("Error fetching countries:", xhr);
            $("#countryInput").attr("placeholder", "Failed to load countries");
        }
    );
}

// 2. זיהוי בחירת מדינה מתוך ה-datalist
$(document).ready(function () {
    loadEmergencyCountries();
    setupSidebarEvents();

    // מאזינים לשינוי בשדה הקלט
    $("#countryInput").on("input change", function () {
        let selectedCountry = $(this).val();

        // בודקים אם הערך שהוקלד קיים ברשימת המדינות
        if (selectedCountry) {
            fetchEmergencyData(selectedCountry);
        } else {
            $("#notepadContainer").fadeOut(200);
            $("#emptyState").fadeIn(200);
        }
    });
});

function fetchEmergencyData(countryName) {
    let url = `${GET_EMERGENCY_URL}?CountryName=${encodeURIComponent(countryName)}`;

    ajaxCall(
        "GET",
        url,
        null,
        function (response) {
            renderEmergencyGrid(countryName, response);
        },
        function (xhr) {
            console.error("Error fetching emergency data:", xhr);
            alert("Failed to load emergency details for " + countryName);
        }
    );
}

function renderEmergencyGrid(countryName, emergencyList) {
    $("#selectedCountryTitle").text(countryName);
    const $grid = $("#emergencyGrid");
    $grid.empty();

    if (!Array.isArray(emergencyList) || emergencyList.length === 0) {
        $grid.html('<p style="color:#94a3b8; grid-column:1/-1; text-align:center;">No specific emergency numbers recorded for this country.</p>');
    } else {
        emergencyList.forEach(item => {
            let serviceName = item.EmergencyType || item.emergencyType || "Emergency";
            let number = item.Num || item.num || "N/A";
            let iconClass = getServiceIcon(serviceName);

            let cardHtml = `
                <div class="sos-card">
                    <div class="sos-header">
                        <div class="sos-icon">
                            <i class="${iconClass}"></i>
                        </div>
                        <span class="service-name">${serviceName}</span>
                    </div>
                    <a href="tel:${number}" class="phone-link">
                        <span>${number}</span>
                        <i class="fa-solid fa-phone-flip"></i>
                    </a>
                </div>
            `;
            $grid.append(cardHtml);
        });
    }

    $("#emptyState").hide();
    $("#notepadContainer").fadeIn(300);
}

function getServiceIcon(type) {
    if (!type) return "fa-solid fa-phone-volume";
    type = type.toLowerCase();

    if (type.includes("police")) return "fa-solid fa-shield-halved";
    if (type.includes("fire")) return "fa-solid fa-fire-extinguisher";
    if (type.includes("ambulance") || type.includes("medical")) return "fa-solid fa-truck-medical";

    return "fa-solid fa-phone-volume";
}

function setupSidebarEvents() {
    const $sidebar = $("#customSidebar");
    const $toggleBtn = $("#sidebarToggleBtn");

    $toggleBtn.off("click").on("click", function (e) {
        e.stopPropagation();
        $sidebar.toggleClass("active");
    });

    $(document).off("mousemove.sidebar").on("mousemove.sidebar", function (e) {
        if (e.clientX < 30) {
            $sidebar.addClass("active");
        }
    });

    $sidebar.off("mouseleave").on("mouseleave", function () {
        $sidebar.removeClass("active");
    });

    $(document).off("click.sidebarClose").on("click.sidebarClose", function (e) {
        if (!$(e.target).closest('#customSidebar, #sidebarToggleBtn').length) {
            $sidebar.removeClass("active");
        }
    });

    $("#sidebarLogout").off("click").on("click", function (e) {
        e.preventDefault();
        if (confirm("Are you sure you want to log out?")) {
            const token = localStorage.getItem("mytoken") || localStorage.getItem("token");
            const url = `https://localhost:7046/api/User/Logout?token=${encodeURIComponent(token)}`;

            ajaxCall("POST", url, null, 
                function () {
                    localStorage.clear();
                    window.location.href = "login.html";
                }, 
                function (err) {
                    console.error("Logout error:", err);
                    localStorage.clear();
                    window.location.href = "login.html";
                }
            );
        }
    });
}