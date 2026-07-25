const COUNTRY_API = "https://proj.ruppin.ac.il/cgroup25/test2/tar1/api/Country/";
const USER_COUNTRY_API = "https://proj.ruppin.ac.il/cgroup25/test2/tar1/api/UserCountry/";
const SHARES_API = "https://proj.ruppin.ac.il/cgroup25/test2/tar1/api/Shares/"; 
const USER_API = "https://proj.ruppin.ac.il/cgroup25/test2/tar1/api/User/";
let allCountriesList = []; 
let isEditMode = false;  
let currentActiveCountryId = null; 

$(document).ready(function () {
    loadAllCountries();
    setupEventListeners();
    setupSidebarEvents();
    setupSharesModalEvents(); 
});

function setupEventListeners() {
    $("#searchInput").on("input", filterAndRenderCountries);
    $("#filterRegion").on("change", filterAndRenderCountries);
    $("#sortBy").on("change", filterAndRenderCountries);

    $("#btnOpenAddModal").on("click", () => openCountryModal(null));
    $("#btnCloseModal, #btnCancelModal").on("click", closeCountryModal);
    
    $("#countryForm").on("submit", handleFormSubmit);

    $("#btnAddLanguageField").on("click", () => addLanguageInputRow(""));
    $("#btnAddCurrencyField").on("click", () => addCurrencyInputRow("", ""));
}

function setupSharesModalEvents() {
    $("#btnCloseSharesModal, #btnCancelSharesModal").on("click", function() {
        $("#sharesModal").removeClass("active");
        currentActiveCountryId = null;
    });

    $(".rating-picker .fa-star").on("click", function() {
        const selectedRating = $(this).data("value");
        $("#modalShareRatingValue").val(selectedRating);
        
        $(".rating-picker .fa-star").each(function() {
            if ($(this).data("value") <= selectedRating) {
                $(this).addClass("fa-solid").removeClass("fa-regular");
            } else {
                $(this).addClass("fa-regular").removeClass("fa-solid");
            }
        });
    });

    $("#shareCommentForm").on("submit", function(e) {
        e.preventDefault();

        const token = localStorage.getItem("mytoken");
        const contentText = $("#txtShareComment").val().trim();
        const ratingVal = parseInt($("#modalShareRatingValue").val()) || 5;

        if (!contentText) {
            alert("Please write something before sharing!");
            return;
        }

        let userId = 0;
        try {
            const decryptedText = atob(token.trim());
            userId = parseInt(decryptedText.split('_')[0]);
        } catch(ex) {
            alert("Session invalid. Please log in again.");
            window.location.href = "login.html";
            return;
        }

        const payload = {
            UserId: userId,
            CountryId: currentActiveCountryId,
            Content: contentText,
            Rating: ratingVal,
            CreatedAt: new Date().toISOString()
        };

        const url = `${SHARES_API}PostShare`;
        ajaxCall("POST", url, JSON.stringify(payload), function(newId) {
            $("#txtShareComment").val(""); 
            resetStarsForm();
            openSharesModal(currentActiveCountryId);
        }, function(err) {
            alert("Failed to post your comment.");
        });
    });
}

function resetStarsForm() {
    $("#modalShareRatingValue").val(5);
    $(".rating-picker .fa-star").addClass("fa-solid").removeClass("fa-regular");
}

function openSharesModal(countryId) {
    currentActiveCountryId = countryId;
    const targetCountry = allCountriesList.find(c => c.countryId === countryId);
    
    $("#sharesModalTitle").html(`<i class="fa-solid fa-comments"></i> Reviews for ${targetCountry ? targetCountry.nameCommon : 'Country'}`);
    $("#modalCommentsListContainer").html('<div class="feed-placeholder"><i class="fa-solid fa-circle-notch fa-spin"></i> Loading community footprint...</div>');
    
    $("#sharesModal").addClass("active");

    const url = `${SHARES_API}CountryShares?CountryId=${countryId}`;
    ajaxCall("GET", url, null, function(sharesList) {
        const container = $("#modalCommentsListContainer");
        container.empty();

        if (!sharesList || sharesList.length === 0) {
            container.html('<div class="feed-placeholder">No reviews yet for this country. Be the first to share your experience!</div>');
            return;
        }

        sharesList.forEach(share => {
            const starHtml = Array(5).fill('<i class="fa-regular fa-star"></i>')
                .map((s, idx) => idx < share.rating ? '<i class="fa-solid fa-star"></i>' : s).join('');
            
            const dateFormatted = new Date(share.createdAt).toLocaleDateString('en-US', {
                month: 'short', day: 'numeric', year: 'numeric'
            });

            const card = `
                <div class="feed-comment-card">
                    <div class="feed-card-header">
                        <div class="user-meta-info">
                            <span class="author-name"><i class="fa-solid fa-user-astronaut"></i> ${share.fullName}</span>
                        </div>
                        <span class="timestamp-meta">${dateFormatted}</span>
                    </div>
                    <div class="feed-card-body">${share.content}</div>
                    <div class="feed-card-stars" style="color: var(--accent-gold); font-size: 0.8rem; display: flex; gap: 3px;">${starHtml}</div>
                </div>
            `;
            container.append(card);
        });
    }, function(err) {
        console.error("Error fetching country shares", err);
        $("#modalCommentsListContainer").html('<div class="feed-placeholder" style="color:var(--danger)">Failed to load comments.</div>');
    });
}

function addLanguageInputRow(value = "") {
    const row = $(`
        <div class="dynamic-row language-row">
            <input type="text" class="modal-lang-input" placeholder="e.g. English" value="${value}" required>
            <button type="button" class="btn-remove-row" onclick="$(this).parent().remove()">&times;</button>
        </div>
    `);
    $("#modalLanguagesContainer").append(row);
}

function addCurrencyInputRow(code = "", name = "") {
    const row = $(`
        <div class="dynamic-row currency-row">
            <input type="text" class="modal-curr-code" placeholder="Code (e.g. USD)" maxlength="3" value="${code}" required>
            <input type="text" class="modal-curr-name" placeholder="Name (e.g. US Dollar)" value="${name}" required>
            <button type="button" class="btn-remove-row" onclick="$(this).parent().remove()">&times;</button>
        </div>
    `);
    $("#modalCurrenciesContainer").append(row);
}

function loadAllCountries() {
    const url = `${COUNTRY_API}getAllCountry`;
    ajaxCall("GET", url, null, 
        function(data) {
            allCountriesList = data;
            populateRegionFilter(data); 
            filterAndRenderCountries(); 
        }, 
        function(err) {
            console.error("Failed loading countries", err);
            $("#countriesGrid").html('<div class="loading-spinner" style="color:var(--danger)">Error loading data from server.</div>');
        }
    );
}

function openCountryModal(country = null) {
    $("#modalLanguagesContainer").empty();
    $("#modalCurrenciesContainer").empty();

    if(country) {
        isEditMode = true;
        $("#modalTitle").text("Update Country");
        $("#modalCountryId").val(country.countryId);
        $("#modalNameCommon").val(country.nameCommon);
        $("#modalNameOfficial").val(country.nameOfficial);
        $("#modalCapital").val(country.capitalCity);
        $("#modalRegion").val(country.region);
        $("#modalSubregion").val(country.subregion);
        $("#modalFlagUrl").val(country.flagUrl);
        $("#modalPopulation").val(country.population);
        $("#modalArea").val(country.areaKm2);
        
        if (country.languages && country.languages.length > 0) {
            country.languages.forEach(lang => addLanguageInputRow(lang));
        } else {
            addLanguageInputRow("");
        }
        
        if (country.currencies && country.currencies.length > 0) {
            country.currencies.forEach(curr => addCurrencyInputRow(curr.currencyCode, curr.currencyName));
        } else {
            addCurrencyInputRow("", "");
        }
    } else {
        isEditMode = false;
        $("#modalTitle").text("Add New Country");
        $("#countryForm")[0].reset();
        $("#modalCountryId").val("");
        
        addLanguageInputRow("");
        addCurrencyInputRow("", "");
    }
    $("#countryModal").addClass("active");
}

function closeCountryModal() {
    $("#countryModal").removeClass("active");
}

function handleFormSubmit(e) {
    e.preventDefault();

    const languagesArray = [];
    $(".modal-lang-input").each(function() {
        const val = $(this).val().trim();
        if(val) languagesArray.push(val);
    });

    const currenciesArray = [];
    $(".dynamic-row.currency-row").each(function() {
        const code = $(this).find(".modal-curr-code").val().trim();
        const name = $(this).find(".modal-curr-name").val().trim();
        if(code) {
            currenciesArray.push({
                CurrencyCode: code,
                CurrencyName: name
            });
        }
    });

    const payload = {
        NameOfficial: $("#modalNameOfficial").val() || "",
        NameCommon: $("#modalNameCommon").val() || "",
        CapitalCity: $("#modalCapital").val() || "",
        Region: $("#modalRegion").val() || "",
        Subregion: $("#modalSubregion").val() || "",
        Population: parseInt($("#modalPopulation").val()) || 0,
        AreaKm2: parseFloat($("#modalArea").val()) || 0,
        FlagUrl: $("#modalFlagUrl").val() || "",
        Languages: languagesArray,
        Currencies: currenciesArray,
        LastUpdatedFromApi: new Date().toISOString()
    };

    if (isEditMode) {
        const id = parseInt($("#modalCountryId").val());
        payload.CountryId = id;
        const url = `${COUNTRY_API}Update?id=${id}`;
        ajaxCall("PUT", url, JSON.stringify(payload), function(res) {
            closeCountryModal();
            loadAllCountries(); 
        }, function(err) { alert("Error updating country."); });
    } else {
        const url = `${COUNTRY_API}postCountry`;
        ajaxCall("POST", url, JSON.stringify(payload), function(res) {
            closeCountryModal();
            loadAllCountries(); 
        }, function(err) { alert("Error inserting country."); });
    }
}

function handleEditClick(id) {
    const targetCountry = allCountriesList.find(c => c.countryId === id);
    if(targetCountry) {
        openCountryModal(targetCountry);
    }
}

function handleDeleteClick(id) {
    if(confirm("Are you absolutely sure you want to delete this country?")) {
        const url = `${COUNTRY_API}DeleteCountry?id=${id}`;
        ajaxCall("DELETE", url, null, function(res) {
            loadAllCountries(); 
        }, function(err) {
            alert("Error deleting country from database.");
        });
    }
}

function filterAndRenderCountries() {
    const searchTerm = $("#searchInput").val().toLowerCase().trim();
    const selectedRegion = $("#filterRegion").val();
    const sortOption = $("#sortBy").val();

    let filtered = allCountriesList.filter(country => {
        const matchesSearch = 
            !searchTerm ||
            (country.nameCommon && country.nameCommon.toLowerCase().includes(searchTerm)) ||
            (country.nameOfficial && country.nameOfficial.toLowerCase().includes(searchTerm)) ||
            (country.region && country.region.toLowerCase().includes(searchTerm)) ||
            (country.subregion && country.subregion.toLowerCase().includes(searchTerm)) ||
            (country.languages && country.languages.some(l => l.toLowerCase().includes(searchTerm))) ||
            (country.currencies && country.currencies.some(c => 
                (c.currencyName && c.currencyName.toLowerCase().includes(searchTerm)) || 
                (c.currencyCode && c.currencyCode.toLowerCase().includes(searchTerm))
            ));
            
        const matchesRegion = !selectedRegion || country.region === selectedRegion;
        
        return matchesSearch && matchesRegion;
    });

    if (sortOption === "nameCommon") {
        filtered.sort((a, b) => (a.nameCommon || "").localeCompare(b.nameCommon || ""));
    } else if (sortOption === "populationDesc") {
        filtered.sort((a, b) => (b.population || 0) - (a.population || 0));
    } else if (sortOption === "populationAsc") {
        filtered.sort((a, b) => (a.population || 0) - (b.population || 0));
    } else if (sortOption === "areaDesc") {
        filtered.sort((a, b) => (b.areaKm2 || 0) - (a.areaKm2 || 0));
    }

    renderGrid(filtered);
}

function populateRegionFilter(countries) {
    const regions = [...new Set(countries.map(c => c.region).filter(Boolean))];
    const select = $("#filterRegion");
    select.find("option:not(:first)").remove();
    regions.forEach(region => {
        select.append(`<option value="${region}">${region}</option>`);
    });
}

function renderGrid(countries) {
    const grid = $("#countriesGrid");
    grid.empty();

    if(countries.length === 0) {
        grid.html('<div class="loading-spinner">No countries match your parameters.</div>');
        return;
    }

    countries.forEach(c => {
        const flagDisplay = c.flagUrl 
            ? `<img src="${c.flagUrl}" class="card-flag" alt="${c.nameCommon} flag" onerror="this.style.display='none'; $(this).next().style.display='flex'">` 
            : '';
        const fallbackFlag = `<div class="card-flag-fallback" style="${c.flagUrl ? 'display:none;' : 'display:flex;'}"><i class="fa-solid fa-flag"></i></div>`;

        const langTags = c.languages && c.languages.length > 0 
            ? c.languages.map(l => `<span class="tag tag-lang">${l}</span>`).join('') 
            : '<span class="no-data">None Specified</span>';
            
        const currTags = c.currencies && c.currencies.length > 0 
            ? c.currencies.map(curr => `<span class="tag tag-curr">${curr.currencyCode} (${curr.currencyName})</span>`).join('') 
            : '<span class="no-data">None Specified</span>';

        const card = `
            <div class="country-card" data-id="${c.countryId}">
                <div class="card-flag-container">
                    ${flagDisplay}
                    ${fallbackFlag}
                </div>
                <div class="card-body">
                    <h3>${c.nameCommon || 'Unknown'}</h3>
                    <p class="official-name">${c.nameOfficial || ''}</p>
                    
                    <div class="info-row"><span class="info-label">Capital:</span><span class="info-value">${c.capitalCity || 'N/A'}</span></div>
                    <div class="info-row"><span class="info-label">Region:</span><span class="info-value">${c.region || 'N/A'} (${c.subregion || 'N/A'})</span></div>
                    <div class="info-row"><span class="info-label">Population:</span><span class="info-value">${(c.population || 0).toLocaleString()}</span></div>
                    <div class="info-row"><span class="info-label">Area:</span><span class="info-value">${(c.areaKm2 || 0).toLocaleString()} Km²</span></div>
                    
                    <div class="meta-section">
                        <div class="meta-row">
                            <span class="meta-label"><i class="fa-regular fa-comment-dots"></i> Languages:</span>
                            <div class="tags-container">${langTags}</div>
                        </div>
                        <div class="meta-row">
                            <span class="meta-label"><i class="fa-solid fa-coins"></i> Currencies:</span>
                            <div class="tags-container">${currTags}</div>
                        </div>
                    </div>
                </div>
                <div class="card-actions">
                    <button class="btn btn-update" onclick="handleEditClick(${c.countryId})"><i class="fa-solid fa-pen-to-square"></i> Update</button>
                    <button class="btn btn-delete" onclick="handleDeleteClick(${c.countryId})"><i class="fa-solid fa-trash-can"></i> Delete</button>
                    <button class="btn btn-toggle-visit" onclick="toggleUserCountryState(${c.countryId}, 'VISITED')"><i class="fa-solid fa-circle-check"></i> Visited</button>
                    <button class="btn btn-toggle-wish" onclick="toggleUserCountryState(${c.countryId}, 'WISH')"><i class="fa-solid fa-star"></i> Wish</button>
                    <button class="btn btn-shares" onclick="openSharesModal(${c.countryId})">
                        <i class="fa-solid fa-comments"></i> Reviews
                    </button>
                </div>
            </div>
        `;
        grid.append(card);
    });
}

function toggleUserCountryState(id, targetListMode) {
    const encryptedUserToken = localStorage.getItem("mytoken");
    const countryPayload = {
        CountryId: id,
        ListType: targetListMode
    };

    const url = `${USER_COUNTRY_API}postUserCountry?token=${encodeURIComponent(encryptedUserToken)}`;
    ajaxCall("POST", url, JSON.stringify(countryPayload), function(response) {
        alert("Successfully added to your personal list.");
    }, function(err) {
        alert("Operation failed. Could not alter status registry.");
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


    $(document).off("click", "#sidebarLogout").on("click", "#sidebarLogout", function (e) {
        e.preventDefault();
        
        if (confirm("Are you sure you want to log out?")) {
            const token = localStorage.getItem("mytoken") || localStorage.getItem("token");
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