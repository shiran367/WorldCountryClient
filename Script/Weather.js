$(document).ready(function () {
    setupSidebarEvents();
    setupSearchEvents();
    loadDefaultLocationWeather();
});

function getWeatherDetails(code) {
    const weatherMap = {
        0: { desc: "Clear Sky", icon: "fa-sun", color: "#facc15" },
        1: { desc: "Mainly Clear", icon: "fa-cloud-sun", color: "#f59e0b" },
        2: { desc: "Partly Cloudy", icon: "fa-cloud-sun", color: "#fbbf24" },
        3: { desc: "Overcast", icon: "fa-cloud", color: "#94a3b8" },
        45: { desc: "Foggy", icon: "fa-smog", color: "#cbd5e1" },
        48: { desc: "Depositing Rime Fog", icon: "fa-smog", color: "#cbd5e1" },
        51: { desc: "Light Drizzle", icon: "fa-cloud-rain", color: "#38bdf8" },
        53: { desc: "Moderate Drizzle", icon: "fa-cloud-rain", color: "#0284c7" },
        55: { desc: "Dense Drizzle", icon: "fa-cloud-showers-heavy", color: "#0284c7" },
        61: { desc: "Slight Rain", icon: "fa-cloud-rain", color: "#38bdf8" },
        63: { desc: "Moderate Rain", icon: "fa-cloud-showers-heavy", color: "#0284c7" },
        65: { desc: "Heavy Rain", icon: "fa-cloud-showers-heavy", color: "#1d4ed8" },
        71: { desc: "Slight Snow", icon: "fa-snowflake", color: "#e2e8f0" },
        73: { desc: "Moderate Snow", icon: "fa-snowflake", color: "#ffffff" },
        75: { desc: "Heavy Snow", icon: "fa-snowflake", color: "#ffffff" },
        80: { desc: "Rain Showers", icon: "fa-cloud-showers-water", color: "#38bdf8" },
        81: { desc: "Moderate Showers", icon: "fa-cloud-showers-heavy", color: "#0284c7" },
        82: { desc: "Violent Showers", icon: "fa-cloud-showers-heavy", color: "#1e3a8a" },
        95: { desc: "Thunderstorm", icon: "fa-cloud-bolt", color: "#a855f7" }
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

    // טיפול בבחירת עיר מהרשימה או לחיצה על Enter
    $("#citySearchInput").on("change keydown", function (e) {
        if (e.type === "change" || e.keyCode === 13) {
            e.preventDefault();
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
    const cleanQuery = query.split(",")[0].trim();
    // 🎯 הוספנו feature_code כדי לתעדף ערים ומקומות יישוב ממשים
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cleanQuery)}&count=10&language=en&format=json`;

    $.ajax({
        url: geoUrl,
        type: "GET",
        success: function (data) {
            let options = "";
            if (data.results && data.results.length > 0) {
                // מסננים תוצאות מוזרות (כמו מקום שנקרא 'ישראל' במקסיקו אם החיפוש הוא בסיסי)
                data.results.forEach(city => {
                    const cityName = city.name;
                    const country = city.country ? city.country : "";
                    const admin1 = city.admin1 ? city.admin1 : "";

                    // בונים תצוגה נקייה: אם שם העיר והמדינה זהים (למשל Israel), נציג רק Israel
                    let label = cityName;
                    if (country && country.toLowerCase() !== cityName.toLowerCase()) {
                        label += `, ${country}`;
                    }
                    if (admin1 && admin1.toLowerCase() !== cityName.toLowerCase() && admin1.toLowerCase() !== country.toLowerCase()) {
                        label += ` (${admin1})`;
                    }

                    // שומרים ב-data-lat ו-data-lon את הקואורדינטות המדויקות!
                    options += `<option value="${label}" data-lat="${city.latitude}" data-lon="${city.longitude}">${label}</option>`;
                });
            }
            $("#citiesDatalist").html(options);
        }
    });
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
            e.preventDefault();
            const val = $(this).val().trim();
            if (!val) return;

            const $matchedOption = $(`#citiesDatalist option[value="${val}"]`);

            if ($matchedOption.length > 0 && $matchedOption.data("lat")) {
                const lat = $matchedOption.data("lat");
                const lon = $matchedOption.data("lon");
                fetchWeatherData(lat, lon, val);
            } else {
                getWeatherForCity(val);
            }
        }
    });

    $("#useLocationBtn").click(function () {
        $("#citySearchInput").val("");
        loadDefaultLocationWeather();
    });
}

function getWeatherForCity(fullInputName) {
    showLoader();

    const cleanCityName = fullInputName.split(",")[0].trim();

    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cleanCityName)}&count=1&language=en&format=json`;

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

    $("#sidebarLogout").off("click").click(function (e) {
        e.preventDefault();
        
        if (confirm("Are you sure you want to log out?")) {
            const token = localStorage.getItem("mytoken");
            const url = `https://proj.ruppin.ac.il/cgroup25/test2/tar1/api/User/Logout?token=${encodeURIComponent(token)}`;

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