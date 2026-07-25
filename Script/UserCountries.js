const USER_COUNTRY_API = "https://proj.ruppin.ac.il/cgroup25/test2/tar1/api/UserCountry/";
const SHARES_API = "https://proj.ruppin.ac.il/cgroup25/test2/tar1/api/Shares/";
const USER_API = "https://proj.ruppin.ac.il/cgroup25/test2/tar1/api/User/";


let activeFilterMode = "ALL";
let currentUserReviewsList = [];

$(document).ready(function () {
    loadUserPersonalGrid();
    setupSidebarEvents();
    setupMyReviewsEvents();

    $(".filter-btn").click(function () {
        $(".filter-btn").removeClass("active");
        $(this).addClass("active");
        
        activeFilterMode = $(this).data("type");
        loadUserPersonalGrid();
    });
});


function setupMyReviewsEvents() {
    $("#btnOpenReviewsModal").on("click", function() {
        $("#editReviewSection").hide();
        $("#userReviewsModal").addClass("active");
        loadUserPersonalReviews();
    });

    $("#btnCloseReviewsModal, #btnCancelReviewsModal").on("click", function() {
        $("#userReviewsModal").removeClass("active");
    });

    $("#editReviewForm .rating-picker .fa-star").on("click", function() {
        const selectedRating = $(this).data("value");
        $("#editReviewRatingValue").val(selectedRating);
        
        $("#editReviewForm .rating-picker .fa-star").each(function() {
            if ($(this).data("value") <= selectedRating) {
                $(this).addClass("fa-solid").removeClass("fa-regular");
            } else {
                $(this).addClass("fa-regular").removeClass("fa-solid");
            }
        });
    });

    $("#btnCancelEditReview").on("click", function() {
        $("#editReviewSection").slideUp();
    });

    $("#editReviewForm").on("submit", function(e) {
        e.preventDefault();

        const token = localStorage.getItem("mytoken");
        let userId = 0;
        try {
            userId = parseInt(atob(token.trim()).split('_')[0]);
        } catch(ex) { return; }

        const payload = {
            ShareId: parseInt($("#editReviewShareId").val()),
            UserId: userId,
            CountryId: parseInt($("#editReviewCountryId").val()),
            Content: $("#txtEditReviewComment").val().trim(),
            Rating: parseInt($("#editReviewRatingValue").val()),
            CreatedAt: new Date().toISOString() 
        };

        const url = `${SHARES_API}PutShare`;
        ajaxCall("PUT", url, JSON.stringify(payload), function(res) {
            $("#editReviewSection").slideUp();
            loadUserPersonalReviews(); 
        }, function(err) {
            alert("Error updating your review.");
        });
    });
}

function loadUserPersonalReviews() {
    const token = localStorage.getItem("mytoken");
    let userId = 0;
    try {
        userId = parseInt(atob(token.trim()).split('_')[0]);
    } catch(ex) {
        alert("Session invalid.");
        return;
    }

    const container = $("#myReviewsListContainer");
    container.html('<div style="text-align:center; padding:20px; color:var(--text-muted);"><i class="fa-solid fa-circle-notch fa-spin"></i> Fetching your footprint diary...</div>');

    const url = `${SHARES_API}UserShares?UserId=${userId}`;
    ajaxCall("GET", url, null, function(reviews) {
        container.empty();
        currentUserReviewsList = reviews || [];

        if (!reviews || reviews.length === 0) {
            container.html('<div style="text-align:center; padding:20px; color:var(--text-muted);">You haven\'t shared any reviews yet.</div>');
            return;
        }

        reviews.forEach(rev => {
            const starHtml = Array(5).fill('<i class="fa-regular fa-star"></i>')
                .map((s, idx) => idx < rev.rating ? '<i class="fa-solid fa-star"></i>' : s).join('');

            const dateFormatted = new Date(rev.createdAt).toLocaleDateString('en-US', {
                month: 'short', day: 'numeric', year: 'numeric'
            });

            const row = `
                <div class="feed-comment-card" style="background: rgba(15, 23, 42, 0.4); padding: 15px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.03); display: flex; flex-direction: column; gap: 6px;">
                    <div style="display: flex; justify-content: space-between; font-size: 0.85rem;">
                        <span style="color: var(--accent-cyan); font-weight: 600;"><i class="fa-solid fa-earth-europe"></i> Country ID: ${rev.countryId}</span>
                        <span style="color: var(--text-muted);">${dateFormatted}</span>
                    </div>
                    <div style="color: #cbd5e1; font-size: 0.95rem; margin: 4px 0;">"${rev.content}"</div>
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 4px;">
                        <div style="color: var(--accent-gold); font-size: 0.8rem; display: flex; gap: 3px;">${starHtml}</div>
                        <div style="display: flex; gap: 8px;">
                            <button class="btn" style="background: rgba(6, 182, 212, 0.15); color: #22d3ee; padding: 4px 10px; font-size: 0.8rem;" onclick="openEditReviewFormInModal(${rev.shareId})"><i class="fa-solid fa-pen"></i> Edit</button>
                            <button class="btn" style="background: rgba(244, 63, 94, 0.15); color: #f43f5e; padding: 4px 10px; font-size: 0.8rem;" onclick="deleteUserReview(${rev.shareId})"><i class="fa-solid fa-trash-can"></i> Delete</button>
                        </div>
                    </div>
                </div>
            `;
            container.append(row);
        });
    }, function(err) {
        container.html('<div style="text-align:center; padding:20px; color:var(--danger);">Error synchronizing reviews list.</div>');
    });
}

function openEditReviewFormInModal(shareId) {
    const rev = currentUserReviewsList.find(r => r.shareId === shareId);
    if (!rev) return;

    $("#editReviewShareId").val(rev.shareId);
    $("#editReviewCountryId").val(rev.countryId);
    $("#txtEditReviewComment").val(rev.content);
    $("#editReviewRatingValue").val(rev.rating);

    $("#editReviewForm .rating-picker .fa-star").each(function() {
        if ($(this).data("value") <= rev.rating) {
            $(this).addClass("fa-solid").removeClass("fa-regular");
        } else {
            $(this).addClass("fa-regular").removeClass("fa-solid");
        }
    });

    $("#editReviewSection").slideDown();
}

function deleteUserReview(shareId) {
    if (!confirm("Are you sure you want to permanently delete this travel recommendation?")) return;

    const url = `${SHARES_API}DeleteShare?Shareid=${shareId}`;
    ajaxCall("DELETE", url, null, function(res) {
        loadUserPersonalReviews(); 
    }, function(err) {
        alert("Failed to delete review.");
    });
}


function loadUserPersonalGrid() {
    const encryptedUserToken = localStorage.getItem("mytoken");
    if (!encryptedUserToken) {
        alert("Authentication required. Please log in to view your journey.");
        return;
    }

    const url = `${USER_COUNTRY_API}getUserCountry?token=${encodeURIComponent(encryptedUserToken)}&listType=${activeFilterMode}`;
    $("#countriesGrid").html('<div class="loading-spinner"><i class="fa-solid fa-circle-notch fa-spin"></i> Loading your map...</div>');

    ajaxCall("GET", url, null, renderUserCountriesGrid, function(err) {
        console.error("Error fetching user data map", err);
        $("#countriesGrid").html('<div class="loading-spinner" style="color:var(--danger)">Failed to synchronize data with server.</div>');
    });
}

function renderUserCountriesGrid(countries) {
    const $grid = $("#countriesGrid");
    $grid.empty();

    if (!countries || countries.length === 0) {
        $grid.html('<div class="loading-spinner">No countries recorded inside this category parameters.</div>');
        return;
    }

    countries.forEach(c => {
        let stateBadgeHtml = "";
        if (activeFilterMode === "VISITED") {
            stateBadgeHtml = `<span class="user-status-badge badge-visited"><i class="fa-solid fa-location-dot"></i> Visited</span>`;
        } else if (activeFilterMode === "WISH") {
            stateBadgeHtml = `<span class="user-status-badge badge-wish"><i class="fa-solid fa-wand-magic-sparkles"></i> Wishlist</span>`;
        } else {
            stateBadgeHtml = `<span class="user-status-badge" style="background: var(--primary); color: white;"><i class="fa-solid fa-map-pin"></i> My Tracked</span>`;
        }

        const flagDisplay = c.flagUrl 
            ? `<img src="${c.flagUrl}" class="card-flag" alt="${c.nameCommon} flag" onerror="this.onerror=null; this.src='https://images-assets.nasa.gov/image/PIA18033/PIA18033~orig.jpg';">` 
            : '<div class="card-flag-fallback"><i class="fa-solid fa-flag"></i></div>';

        const langTags = c.languages && c.languages.length > 0 
            ? c.languages.map(l => `<span class="tag tag-lang">${l}</span>`).join('') 
            : '<span class="no-data">None Specified</span>';
            
        const currTags = c.currencies && c.currencies.length > 0 
            ? c.currencies.map(curr => `<span class="tag tag-curr">${curr.currencyCode} (${curr.currencyName})</span>`).join('') 
            : '<span class="no-data">None Specified</span>';

        const countryCardNode = `
            <div class="country-card" data-id="${c.countryId}">
                ${stateBadgeHtml}
                <div class="card-flag-container">
                    ${flagDisplay}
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
                    <button class="btn btn-toggle-visit" onclick="toggleUserCountryState(${c.countryId}, 'VISITED')"><i class="fa-solid fa-circle-check"></i> Visited</button>
                    <button class="btn btn-toggle-wish" onclick="toggleUserCountryState(${c.countryId}, 'WISH')"><i class="fa-solid fa-star"></i> Wish</button>
                    <button class="btn btn-delete-link" onclick="removeUserCountryConnection(${c.countryId})"><i class="fa-solid fa-trash-can"></i> Drop</button>
                </div>
            </div>
        `;
        $grid.append(countryCardNode);
    });
}

function toggleUserCountryState(id, targetListMode) {
    const encryptedUserToken = localStorage.getItem("mytoken");
    const countryPayload = { CountryId: id, ListType: targetListMode };
    const url = `${USER_COUNTRY_API}postUserCountry?token=${encodeURIComponent(encryptedUserToken)}`;

    ajaxCall("POST", url, JSON.stringify(countryPayload), function(response) {
        loadUserPersonalGrid(); 
    }, function(err) {
        alert("Operation failed. Could not alter status registry.");
    });
}

function removeUserCountryConnection(id) {
    if (!confirm("Are you sure you want to completely remove this country from your profile list records?")) return;

    const encryptedUserToken = localStorage.getItem("mytoken");
    const url = `${USER_COUNTRY_API}DeleteUserCountry?token=${encodeURIComponent(encryptedUserToken)}&countryId=${id}`;

    ajaxCall("DELETE", url, null, function(response) {
        loadUserPersonalGrid();
    }, function(err) {
        alert("Error dropping record file connection link from database.");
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