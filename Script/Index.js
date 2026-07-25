$(document).ready(function () {
    const USER_API = "https://proj.ruppin.ac.il/cgroup25/test2/tar1/api/User/";
    const USER_COUNTRY_API = "https://proj.ruppin.ac.il/cgroup25/test2/tar1/api/UserCountry/"; 
    const SHARES_API = "https://proj.ruppin.ac.il/cgroup25/test2/tar1/api/Shares/";
    
    const token = localStorage.getItem("mytoken");
    let userCountriesMap = { visited: [], wishlist: [] };
    let existingFeedIds = new Set(); 

    if (!token) {
        window.location.href = "login.html";
        return;
    }

    setupSidebarEvents();

    ajaxCall("GET", `${USER_API}getUser?token=${encodeURIComponent(token)}`, null, 
        function(user) {
            if (user) {
                $("#lblDashboardUser").text(user.fullName);
                loadAllUserCountries();
            }
        }, 
        function(xhr) {
            console.error("Profile initialization error", xhr);
            loadAllUserCountries();
        }
    );

    function loadAllUserCountries() {
        let visitedLoaded = false;
        let wishLoaded = false;

        ajaxCall("GET", `${USER_COUNTRY_API}getUserCountry?token=${encodeURIComponent(token)}&listType=visited`, null,
            function(countriesList) {
                if (countriesList && Array.isArray(countriesList)) {
                    userCountriesMap.visited = countriesList.map(c => c.nameCommon || c.NameCommon);
                    $("#visitedCountBadge").html(`<i class="fa-solid fa-circle" style="color: var(--success)"></i> ${userCountriesMap.visited.length}`);
                }
                visitedLoaded = true;
                checkAndInitializeGlobe();
            },
            function(err) {
                console.error("Error loading visited countries", err);
                visitedLoaded = true;
                checkAndInitializeGlobe();
            }
        );

        ajaxCall("GET", `${USER_COUNTRY_API}getUserCountry?token=${encodeURIComponent(token)}&listType=wish`, null,
            function(countriesList) {
                if (countriesList && Array.isArray(countriesList)) {
                    userCountriesMap.wishlist = countriesList.map(c => c.nameCommon || c.NameCommon);
                    $("#wishlistCountBadge").html(`<i class="fa-solid fa-circle" style="color: var(--accent-gold)"></i> ${userCountriesMap.wishlist.length}`);
                }
                wishLoaded = true;
                checkAndInitializeGlobe();
            },
            function(err) {
                console.error("Error loading wishlist countries", err);
                wishLoaded = true;
                checkAndInitializeGlobe();
            }
        );

        function checkAndInitializeGlobe() {
            if (visitedLoaded && wishLoaded) {
                initialize3DGlobeEngine();
            }
        }
    }

    streamLiveExplorerActivity();
    setInterval(streamLiveExplorerActivity, 5000); 

    function streamLiveExplorerActivity() {
        ajaxCall("GET", `${SHARES_API}AllShares`, null, 
            function(sharesList) {
                if (!sharesList || sharesList.length === 0) {
                    if (existingFeedIds.size === 0) {
                        $("#liveFeedContainer").html(`<div class="feed-placeholder">No recent activity found. Be the first to share!</div>`);
                    }
                    return;
                }

                if (existingFeedIds.size === 0) {
                    $("#liveFeedContainer").empty();
                }

                sharesList.reverse().forEach(share => {
                    if (!existingFeedIds.has(share.shareId)) {
                        existingFeedIds.add(share.shareId);
                        
                        const starHtml = Array(5).fill('<i class="fa-regular fa-star"></i>')
                            .map((s, idx) => idx < share.rating ? '<i class="fa-solid fa-star"></i>' : s).join('');
                        
                        const dateFormatted = new Date(share.createdAt).toLocaleDateString('en-US', {
                            month: 'short', day: 'numeric'
                        });

                        const commentCardHtml = `
                            <div class="feed-comment-card" data-id="${share.shareId}">
                                <div class="feed-card-header">
                                    <div class="user-meta-info">
                                        <span class="author-name"><i class="fa-solid fa-user-astronaut"></i> ${share.fullName}</span>
                                        <span class="country-tag"><i class="fa-solid fa-earth-europe"></i> Country ID: ${share.countryId}</span>
                                    </div>
                                    <span class="timestamp-meta">${dateFormatted}</span>
                                </div>
                                <div class="feed-card-body">${share.content}</div>
                                <div class="feed-card-stars">${starHtml}</div>
                            </div>
                        `;

                        $("#liveFeedContainer").prepend(commentCardHtml);
                    }
                });
            },
            function(xhr) {
                console.error("Live streaming fetch error context:", xhr.status);
            }
        );
    }


    function initialize3DGlobeEngine() {
        const container = d3.select("#globeVisualizationContainer");
        const width = 400, height = 400;
        
        container.selectAll("canvas").remove();
        
        const canvas = container.append("canvas")
            .attr("width", width)
            .attr("height", height);
            
        const context = canvas.node().getContext("2d");
        
        const projection = d3.geoOrthographic()
            .scale(190)
            .translate([width / 2, height / 2])
            .clipAngle(90);
            
        const path = d3.geoPath(projection, context);
        
        d3.json("https://unpkg.com/world-atlas@2.0.2/countries-110m.json").then(function(world) {
            const countries = topojson.feature(world, world.objects.countries).features;
            
            let rotation = [0, -15, 0];
            let isDragging = false;
            
            function renderGlobeFrame() {
                context.clearRect(0, 0, width, height);
                
                // 1. אוקיינוסים
                context.beginPath();
                context.arc(width / 2, height / 2, projection.scale(), 0, 2 * Math.PI);
                context.fillStyle = "rgba(15, 23, 42, 0.6)";
                context.fill();
                context.lineWidth = 1.5;
                context.strokeStyle = "rgba(6, 182, 212, 0.4)";
                context.stroke();
                
                // 2. מדינות
                countries.forEach(function(country) {
                    context.beginPath();
                    path(country);
                    
                    const countryNameInGlobe = country.properties ? country.properties.name : null; 

                    if (countryNameInGlobe) {
                        const currentGlobeNameLower = countryNameInGlobe.toLowerCase();
                        
                        const isVisited = userCountriesMap.visited.some(c => c && c.toLowerCase().trim() === currentGlobeNameLower.trim());
                        const isWishlist = userCountriesMap.wishlist.some(c => c && c.toLowerCase().trim() === currentGlobeNameLower.trim());

                        if (isVisited) {
                            context.fillStyle = "rgba(16, 185, 129, 0.85)";
                        } else if (isWishlist) {
                            context.fillStyle = "rgba(245, 158, 11, 0.85)";
                        } else {
                            context.fillStyle = "rgba(255, 255, 255, 0.15)";
                        }
                    } else {
                        context.fillStyle = "rgba(255, 255, 255, 0.15)";
                    }
                    
                    context.fill();
                    context.strokeStyle = "rgba(15, 23, 42, 0.6)";
                    context.lineWidth = 0.5;
                    context.stroke();
                });
            }
            
            d3.timer(function(elapsed) {
                if (!isDragging) {
                    rotation[0] += 0.25;
                    projection.rotate(rotation);
                    renderGlobeFrame();
                }
            });
            
            canvas.call(d3.drag()
                .on("start", function() { isDragging = true; })
                .on("drag", function(event) {
                    const k = 75 / projection.scale();
                    rotation[0] += event.dx * k;
                    rotation[1] -= event.dy * k;
                    projection.rotate(rotation);
                    renderGlobeFrame();
                })
                .on("end", function() { isDragging = false; })
            );
            
            renderGlobeFrame();
        }).catch(function(error) {
            console.error("Error loading globe map data:", error);
        });
    }
});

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