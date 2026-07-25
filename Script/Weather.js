$(document).ready(function () {
    setupSidebarEvents();
    setupSearchEvents();

    loadDefaultLocationWeather();
    
});

function getWeatherDetails(code) {
    const weatherMap = {
        0: { desc: "Clear Sky", icon: "fa-sun", color: "#facc15" },                  // צהוב שמש בוהק
        1: { desc: "Mainly Clear", icon: "fa-cloud-sun", color: "#f59e0b" },            // כתום-זהב
        2: { desc: "Partly Cloudy", icon: "fa-cloud-sun", color: "#fbbf24" },           // צהוב עם ענן
        3: { desc: "Overcast", icon: "fa-cloud", color: "#94a3b8" },                    // אפור עננים
        45: { desc: "Foggy", icon: "fa-smog", color: "#cbd5e1" },                       // אפור-לבן ערפל
        48: { desc: "Depositing Rime Fog", icon: "fa-smog", color: "#cbd5e1" },
        51: { desc: "Light Drizzle", icon: "fa-cloud-rain", color: "#38bdf8" },         // תכלת גשם קל
        53: { desc: "Moderate Drizzle", icon: "fa-cloud-rain", color: "#0284c7" },
        55: { desc: "Dense Drizzle", icon: "fa-cloud-showers-heavy", color: "#0284c7" },
        61: { desc: "Slight Rain", icon: "fa-cloud-rain", color: "#38bdf8" },
        63: { desc: "Moderate Rain", icon: "fa-cloud-showers-heavy", color: "#0284c7" },
        65: { desc: "Heavy Rain", icon: "fa-cloud-showers-heavy", color: "#1d4ed8" },    // כחול גשם חזק
        71: { desc: "Slight Snow", icon: "fa-snowflake", color: "#e2e8f0" },            // לבן שלג
        73: { desc: "Moderate Snow", icon: "fa-snowflake", color: "#ffffff" },
        75: { desc: "Heavy Snow", icon: "fa-snowflake", color: "#ffffff" },
        80: { desc: "Rain Showers", icon: "fa-cloud-showers-water", color: "#38bdf8" },
        81: { desc: "Moderate Showers", icon: "fa-cloud-showers-heavy", color: "#0284c7" },
        82: { desc: "Violent Showers", icon: "fa-cloud-showers-heavy", color: "#1e3a8a" },
        95: { desc: "Thunderstorm", icon: "fa-cloud-bolt", color: "#a855f7" }           // סגול סופה
    };

    return weatherMap[code] || { desc: "Clear", icon: "fa-sun", color: "#facc15" };
}

function loadDefaultLocationWeather() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            function (position) {
                const lat = position.coords.latitude;
                const lon = position.coords.longitude;
                fetchWeatherData(lat, lon, "Your Current Location");
            },
            function (error) {
                console.log("Geolocation denied. Defaulting to Tel Aviv.");
                getWeatherForCity("Tel Aviv");
            }
        );
    } else {
        getWeatherForCity("Tel Aviv");
    }
}

function setupSearchEvents() {
    let timeoutId = null;

    $("#citySearchInput").on("input", function () {
        clearTimeout(timeoutId);
        const query = $(this).val().trim();

        if (query.length < 2) return;

        timeoutId = setTimeout(() => {
            fetchCitySuggestions(query);
        }, 300);
    });

    $("#citySearchInput").on("change keydown", function (e) {
        if (e.type === "change" || e.keyCode === 13) {
            const selectedVal = $(this).val().trim();
            if (selectedVal.length > 0) {
                getWeatherForCity(selectedVal);
            }
        }
    });

    $("#useLocationBtn").click(function () {
        $("#citySearchInput").val("");
        loadDefaultLocationWeather();
    });
}

function fetchCitySuggestions(query) {
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=6&language=en&format=json`;

    $.ajax({
        url: geoUrl,
        type: "GET",
        success: function (data) {
            let options = "";
            if (data.results && data.results.length > 0) {
                data.results.forEach(city => {
                    const country = city.country ? `, ${city.country}` : "";
                    options += `<option value="${city.name}${country}">`;
                });
            }
            $("#citiesDatalist").html(options);
        }
    });
}

function getWeatherForCity(cityName) {
    showLoader();
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=1&language=en&format=json`;

    $.ajax({
        url: geoUrl,
        type: "GET",
        success: function (data) {
            if (!data.results || data.results.length === 0) {
                hideLoader();
                alert("City not found. Please try another search.");
                return;
            }

            const cityData = data.results[0];
            const countryStr = cityData.country ? `, ${cityData.country}` : "";
            const displayName = `${cityData.name}${countryStr}`;

            fetchWeatherData(cityData.latitude, cityData.longitude, displayName);
        },
        error: function () {
            hideLoader();
            alert("Error finding city location.");
        }
    });
}

function fetchWeatherData(lat, lon, locationTitle) {
    showLoader();
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`;

    $.ajax({
        url: weatherUrl,
        type: "GET",
        success: function (data) {
            hideLoader();
            renderWeatherDashboard(data, locationTitle);
        },
        error: function () {
            hideLoader();
            alert("Failed to retrieve weather data.");
        }
    });
}

function renderWeatherDashboard(data, locationTitle) {
    const current = data.current;
    const daily = data.daily;

    $("#cityName").text(locationTitle);
    
    const now = new Date();
    const dateOptions = { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' };
    $("#currentDate").text(now.toLocaleDateString('en-US', dateOptions));

    const weatherInfo = getWeatherDetails(current.weather_code);
    $("#weatherBadge").text(weatherInfo.desc);
    
    $("#currentTemp").text(Math.round(current.temperature_2m));
    $("#humidityVal").text(`${current.relative_humidity_2m}%`);
    $("#windVal").text(`${Math.round(current.wind_speed_10m)} km/h`);
    
    if (daily && daily.temperature_2m_max && daily.temperature_2m_min) {
        $("#tempRangeVal").text(`${Math.round(daily.temperature_2m_max[0])}° / ${Math.round(daily.temperature_2m_min[0])}°`);
    }

    $("#weatherIconContainer").html(`<i class="fa-solid ${weatherInfo.icon}" style="color: ${weatherInfo.color}"></i>`);

    const $forecastGrid = $("#forecastGrid");
    $forecastGrid.empty();

    if (daily && daily.time) {
        daily.time.forEach((timeStr, idx) => {
            const dayDate = new Date(timeStr);
            const dayName = idx === 0 ? "Today" : dayDate.toLocaleDateString('en-US', { weekday: 'short' });
            const formattedDate = dayDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            
            const dayWeather = getWeatherDetails(daily.weather_code[idx]);
            const maxTemp = Math.round(daily.temperature_2m_max[idx]);
            const minTemp = Math.round(daily.temperature_2m_min[idx]);

            const forecastCardHtml = `
                <div class="forecast-card">
                    <div class="forecast-day">${dayName}</div>
                    <div class="forecast-date">${formattedDate}</div>
                    <div class="forecast-icon">
                        <i class="fa-solid ${dayWeather.icon}" style="color: ${dayWeather.color}"></i>
                    </div>
                    <div class="forecast-temps">
                        <span class="max">${maxTemp}°</span>
                        <span class="min">${minTemp}°</span>
                    </div>
                </div>
            `;
            $forecastGrid.append(forecastCardHtml);
        });
    }

    $("#weatherDashboard").fadeIn(300);
}

function showLoader() {
    $("#weatherDashboard").hide();
    $("#weatherLoader").show();
}

function hideLoader() {
    $("#weatherLoader").hide();
}

function setupSidebarEvents() {
    const $sidebar = $("#customSidebar");
    const $toggleBtn = $("#sidebarToggleBtn");

    $toggleBtn.off("click").click(function (e) {
        e.stopPropagation();
        $sidebar.toggleClass("active");
    });

    $(document).off("mousemove.sidebar").on("mousemove.sidebar", function (e) {
        if (e.clientX < 40) {
            $sidebar.addClass("active");
        }
    });

    $sidebar.off("mouseleave").mouseleave(function () {
        $sidebar.removeClass("active");
    });
}

function setupSidebarEvents() {
    const $sidebar = $("#customSidebar");
    const $toggleBtn = $("#sidebarToggleBtn");

    $toggleBtn.click(function (e) {
        e.stopPropagation(); 
        $sidebar.addClass("active");
    });

    $(document).mousemove(function (e) {
        if (e.clientX < 40) {
            $sidebar.addClass("active");
        }
    });

    $sidebar.mouseleave(function () {
        $sidebar.removeClass("active");
    });

    $("#sidebarLogout").off("click").click(function (e) {
        e.preventDefault();
        
        if (confirm("Are you sure you want to log out?")) {
            const token = localStorage.getItem("mytoken") || localStorage.getItem("token");
            const url = `https://localhost:7046/api/User/Logout?token=${encodeURIComponent(token)}`;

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