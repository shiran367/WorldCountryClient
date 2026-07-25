const MY_COUNTRIES_API_URL = "https://proj.ruppin.ac.il/cgroup25/test2/tar1/api/Country/GetWorldApi";
const SERVER_GENERATE_URL = "https://proj.ruppin.ac.il/cgroup25/test2/tar1/api/Vacation/GenerateRecommendations";
const SERVER_PACKING_LIST_URL = "https://proj.ruppin.ac.il/cgroup25/test2/tar1/api/Vacation/getMeList";

let currentStep = 1;
const totalSteps = 5;

let currentTravelPayload = null;
let leafletMap = null;
let parsedLocations = [];

$(document).ready(function () {
    loadCountries();
    setupWizardEvents();
    setupPackingModalEvents();
    setupMapModalEvents();
    setupSidebarEvents();
});

function loadCountries() {
    ajaxCall(
        "GET",
        MY_COUNTRIES_API_URL,
        null,
        function (response) {
            let countriesSet = new Set();
            let languagesSet = new Set(); 
            let serverResponse = response;

            if (typeof response === "string") {
                try { serverResponse = JSON.parse(response); } catch (e) { console.error("Parsing error", e); }
            }

            let countriesArray = null;
            if (serverResponse && serverResponse.data && serverResponse.data.objects) {
                countriesArray = serverResponse.data.objects;
            } else if (Array.isArray(serverResponse)) {
                countriesArray = serverResponse;
            }

            if (countriesArray && Array.isArray(countriesArray)) {
                countriesArray.forEach(country => {
                    let countryName = null;
                    if (country.names && country.names.common) { countryName = country.names.common; } 
                    else if (country.name && typeof country.name === 'object' && country.name.common) { countryName = country.name.common; } 
                    else if (country.name && typeof country.name === 'string') { countryName = country.name; }

                    if (countryName) { countriesSet.add(countryName.trim()); }

                    if (country.languages) {
                        if (typeof country.languages === 'object' && !Array.isArray(country.languages)) {
                            Object.values(country.languages).forEach(lang => {
                                if (lang && typeof lang === 'string') { languagesSet.add(lang.trim()); }
                            });
                        } else if (Array.isArray(country.languages)) {
                            country.languages.forEach(lang => {
                                if (typeof lang === 'string') { languagesSet.add(lang.trim()); }
                                else if (lang && lang.name) { languagesSet.add(lang.name.trim()); }
                            });
                        }
                    }
                });
            }

            let sortedCountries = Array.from(countriesSet).sort();
            let selectCountriesHtml = '<option value="">-- Select Country --</option>';

            if (sortedCountries.length > 0) {
                sortedCountries.forEach(c => { selectCountriesHtml += `<option value="${c}">${c}</option>`; });
            } else {
                selectCountriesHtml = '<option value="">No countries found</option>';
            }
            $("#countriesList").html(selectCountriesHtml);

            let sortedLanguages = Array.from(languagesSet).sort();
            let datalistLanguagesHtml = '';

            if (sortedLanguages.length > 0) {
                sortedLanguages.forEach(lang => {
                    datalistLanguagesHtml += `<option value="${lang}">`;
                });
            }

            $("#languagesList").html(datalistLanguagesHtml);
        },
        function (xhr) {
            console.error("Error loading countries & languages:", xhr.status);
            $("#countriesList").html('<option value="">Failed to load countries</option>');
        }
    );
}

function setupWizardEvents() {
    $("#nextBtn").click(function () {
        if (validateStep(currentStep)) {
            currentStep++;
            updateWizardUI();
        }
    });

    $("#prevBtn").click(function () {
        currentStep--;
        updateWizardUI();
    });

    $("#submitBtn").click(function () {
        submitTravelForm();
    });

    $("#restartBtn").click(function () {
        location.reload();
    });
}

function setupPackingModalEvents() {
    $("#openPackingBtn").click(openPackingModal);
    $("#closePackingBtn").click(closePackingModal);
    $("#downloadPackingBtn").click(downloadPackingList);

    $("#packingModal").click(function (e) {
        if ($(e.target).hasClass("modal-backdrop")) {
            closePackingModal();
        }
    });
}

function setupMapModalEvents() {
    $("#openMapBtn").off("click").on("click", openTripMapModal);
    $("#closeMapBtn").off("click").on("click", closeTripMapModal);

    $("#mapModal").off("click").on("click", function (e) {
        if ($(e.target).hasClass("modal-backdrop")) {
            closeTripMapModal();
        }
    });
}

function validateStep(step) {
    if (step === 1) {
        let country = $("#regCountry").val();
        if (!country) {
            alert("Please select a target country!");
            return false;
        }
    }
    return true;
}

function updateWizardUI() {
    $(".wizard-step").removeClass("active");
    $(`.wizard-step[data-step="${currentStep}"]`).addClass("active");

    let progressPercent = (currentStep / totalSteps) * 100;
    $("#progressBar").css("width", `${progressPercent}%`);
    $("#stepIndicator").text(`Step ${currentStep} of ${totalSteps}`);

    if (currentStep === 1) { $("#prevBtn").hide(); } else { $("#prevBtn").show(); }
    if (currentStep === totalSteps) { $("#nextBtn").hide(); $("#submitBtn").show(); } else { $("#nextBtn").show(); $("#submitBtn").hide(); }
}

function submitTravelForm() {
    currentTravelPayload = {
        country: $("#regCountry").val(),
        days: parseInt($("#days").val()),
        groupType: $("#groupType").val(),
        pace: $("#pace").val(),
        kosherStatus: $("#kosherStatus").val(),
        dietaryRestrictions: $("#dietaryRestrictions").val(),
        foodStyle: $("#foodStyle").val(),
        nightlife: $("#nightlife").val(),
        events: $("#events").val(),
        cultureAndHistory: $("#cultureAndHistory").val(),
        natureAndOutdoors: $("#natureAndOutdoors").val(),
        shopping: $("#shopping").val(),
        extremeAndAttractions: $("#extremeAndAttractions").val(),
        transportation: $("#transportation").val(),
        language: $("#language").val(),
        accessibilityNeeds: $("#accessibilityNeeds").is(":checked"),
        budgetLevel: $("#budgetLevel").val(),
        accommodationStyle: $("#accommodationStyle").val(),
        startOfDayTime: $("#startOfDayTime").val(),
        hiddenGemsVsTourist: $("#hiddenGemsVsTourist").val(),
        kidFriendly: $("#kidFriendly").is(":checked"),
        freeTextNotes: $("#freeTextNotes").val()
    };

    $("#wizardContainer").hide();
    $("#loadingContainer").show();

    ajaxCall(
        "POST",
        SERVER_GENERATE_URL,
        JSON.stringify(currentTravelPayload),
        function (response) {
            $("#loadingContainer").hide();
            $("#resultsContainer").show();

            let textContent = response.recommendations || response;
            renderPlacesCards(textContent);
        },
        function (xhr) {
            $("#loadingContainer").hide();
            alert("Error generating recommendations. Check server connection or API key.");
            $("#wizardContainer").show();
        }
    );
}

function renderPlacesCards(rawText) {
    const grid = $("#placesGrid");
    grid.empty();
    $("#introContainer").hide();
    parsedLocations = []; 

    if (typeof rawText !== "string") {
        rawText = String(rawText || "");
    }

    let introText = "";
    let placesText = rawText;

    if (rawText.includes("[INTRODUCTION]")) {
        let parts = rawText.split("[PLACES]");
        introText = parts[0].replace("[INTRODUCTION]", "").trim();
        placesText = parts[1] || parts[0];
    } else if (rawText.toLowerCase().includes("day 1:")) {
        let day1Index = rawText.search(/day 1:/i);
        introText = rawText.substring(0, day1Index).trim();
        placesText = rawText.substring(day1Index);
    } else {
        introText = rawText;
    }

    if (introText.length > 0) {
        let formattedIntro = introText
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\n\n/g, '<br><br>')
            .replace(/\n/g, '<br>');

        $("#introText").html(formattedIntro);
        $("#introContainer").fadeIn(300);
    }

    const items = placesText.split(/(?=(?:Day \d+:|Place \d+:))/i);
    let count = 0;

    items.forEach(item => {
        let trimmed = item.trim();
        if (!trimmed) return;

        if (/^Day \d+:/i.test(trimmed)) {
            let dayMatch = trimmed.match(/^(Day \d+:)/i);
            if (dayMatch) {
                grid.append(`<div class="day-divider-header">
                                <i class="fa-solid fa-calendar-day"></i> ${dayMatch[1]}
                             </div>`);
                trimmed = trimmed.replace(/^(Day \d+:\s*)/i, '').trim();
            }
        }

        if (!trimmed.toLowerCase().includes("place")) return;

        count++;

        let lat = null, lng = null;
        let coordMatch = trimmed.match(/Coordinates:\s*\[?\s*(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)\s*\]?/i);
        if (coordMatch) {
            lat = parseFloat(coordMatch[1]);
            lng = parseFloat(coordMatch[2]);
        }

        let cleanText = trimmed
            .replace(/^Place \d{1,2}:\s*/i, '')
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\n/g, '<br>');

        let lines = cleanText.split('<br>');
        let title = lines[0].replace(/<\/?strong>/g, '');
        let detailsLines = lines.slice(1);
        let addressForMap = "";

        let formattedDetails = detailsLines.map(line => {
            if (line.toLowerCase().includes("coordinates:")) return "";

            if (line.toLowerCase().includes("address:")) {
                addressForMap = line.replace(/.*?Address:\s*/i, '').replace(/<\/?strong>/g, '').trim();
                let mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(title + " " + addressForMap)}`;
                
                return `<div class="place-address" style="margin: 8px 0; color: #38bdf8; font-weight: 600;">
                            <i class="fa-solid fa-location-dot" style="color: #ef4444; margin-right: 6px;"></i> 
                            <strong>Address:</strong> 
                            <a href="${mapUrl}" target="_blank" style="color: #38bdf8; text-decoration: underline;" title="Open in Google Maps">
                                ${addressForMap}
                            </a>
                        </div>`;
            }
            return line;
        }).filter(line => line !== "").join('<br>');

        if (lat && lng) {
            parsedLocations.push({
                index: count,
                title: title,
                address: addressForMap,
                lat: lat,
                lng: lng
            });
        }

        let cardHtml = `
            <div class="place-card">
                <div class="place-card-header">
                    <div class="place-number">${count}</div>
                    <div class="place-title">${title}</div>
                </div>
                <div class="place-body">
                    ${formattedDetails}
                </div>
            </div>
        `;
        grid.append(cardHtml);
    });
}

function openTripMapModal() {
    if (parsedLocations.length === 0) {
        alert("No valid coordinates found for map display.");
        return;
    }

    $("#mapModal").fadeIn(200);

    if (!leafletMap) {
        leafletMap = L.map('tripMapContainer');
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors'
        }).addTo(leafletMap);
    } else {
        leafletMap.eachLayer(layer => {
            if (layer instanceof L.Marker || layer instanceof L.Polyline) {
                leafletMap.removeLayer(layer);
            }
        });
    }

    let latLngs = [];

    parsedLocations.forEach((loc) => {
        let point = [loc.lat, loc.lng];
        latLngs.push(point);

        L.marker(point)
            .addTo(leafletMap)
            .bindPopup(`<b>Stop ${loc.index}: ${loc.title}</b><br>${loc.address}`);
    });

    if (latLngs.length > 1) {
        let coordsString = parsedLocations.map(l => `${l.lng},${l.lat}`).join(';');
        let osrmUrl = `https://router.project-osrm.org/route/v1/driving/${coordsString}?overview=full&geometries=geojson`;

        $("#totalDistanceVal").text("Calculating road distance...");

        $.ajax({
            url: osrmUrl,
            type: "GET",
            success: function (data) {
                if (data && data.routes && data.routes.length > 0) {
                    let route = data.routes[0];
                    let roadDistanceKm = (route.distance / 1000).toFixed(1);
                    $("#totalDistanceVal").text(`${roadDistanceKm} km (driving distance)`);

                    let routeCoords = route.geometry.coordinates.map(c => [c[1], c[0]]);

                    let polyline = L.polyline(routeCoords, { color: '#38bdf8', weight: 5, opacity: 0.85 }).addTo(leafletMap);
                    leafletMap.fitBounds(polyline.getBounds(), { padding: [40, 40] });
                } else {
                    drawStraightLineFallback(latLngs);
                }
            },
            error: function () { drawStraightLineFallback(latLngs); }
        });
    } else if (latLngs.length === 1) {
        leafletMap.setView(latLngs[0], 13);
        $("#totalDistanceVal").text("0 km");
    }

    setTimeout(() => { leafletMap.invalidateSize(); }, 300);
}

function closeTripMapModal() {
    $("#mapModal").fadeOut(200);
}

function drawStraightLineFallback(latLngs) {
    let polyline = L.polyline(latLngs, { color: '#38bdf8', weight: 4, opacity: 0.8 }).addTo(leafletMap);
    leafletMap.fitBounds(polyline.getBounds(), { padding: [40, 40] });
    
    let totalDist = 0;
    for (let i = 1; i < latLngs.length; i++) {
        totalDist += calculateDistance(latLngs[i-1][0], latLngs[i-1][1], latLngs[i][0], latLngs[i][1]);
    }
    $("#totalDistanceVal").text(`${totalDist.toFixed(1)} km (direct distance)`);
}

function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

function openPackingModal() {
    if (!currentTravelPayload) {
        alert("No travel data found. Please generate a trip first.");
        return;
    }

    $("#packingModal").fadeIn(200);
    $("#packingLoader").show();
    $("#packingPrintArea").hide();

    ajaxCall(
        "POST",
        SERVER_PACKING_LIST_URL,
        JSON.stringify(currentTravelPayload),
        function (response) {
            $("#packingLoader").hide();
            $("#packingPrintArea").fadeIn(200);

            let rawListText = "";
            if (typeof response === "string") { rawListText = response; } 
            else if (response && typeof response === "object") {
                rawListText = response.packingList || response.recommendations || response.result || response.data || JSON.stringify(response);
            }

            renderPackingListModal(rawListText);
        },
        function (xhr) {
            $("#packingLoader").hide();
            alert("Failed to generate packing list. Please try again.");
            closePackingModal();
        }
    );
}

function closePackingModal() { $("#packingModal").fadeOut(200); }
function downloadPackingList() { window.print(); }

function renderPackingListModal(rawText) {
    const grid = $("#packingCategoriesGrid");
    grid.empty();

    if (typeof rawText !== "string") { rawText = String(rawText || ""); }
    if (!rawText.trim()) { grid.html('<p style="color:#cbd5e1;">No packing items returned from server.</p>'); return; }

    const categories = rawText.split(/(?=Category:)/g);

    categories.forEach((catText, catIdx) => {
        let trimmed = catText.trim();
        if (!trimmed.startsWith("Category:")) return;

        let lines = trimmed.split('\n');
        let catTitle = lines[0].replace("Category:", "").trim();

        let itemsHtml = "";
        lines.slice(1).forEach((line, itemIdx) => {
            let itemClean = line.replace(/^-\s*/, '').replace(/\*/g, '').trim();
            if (itemClean.length > 0) {
                let checkId = `modal_pack_${catIdx}_${itemIdx}`;
                itemsHtml += `
                    <li>
                        <label class="packing-item-label" for="${checkId}">
                            <input type="checkbox" id="${checkId}">
                            <span>${itemClean}</span>
                        </label>
                    </li>
                `;
            }
        });

        let catCardHtml = `
            <div class="packing-card">
                <h4><i class="fa-solid fa-list-check"></i> ${catTitle}</h4>
                <ul class="packing-items">
                    ${itemsHtml}
                </ul>
            </div>
        `;
        grid.append(catCardHtml);
    });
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
                function (response) {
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