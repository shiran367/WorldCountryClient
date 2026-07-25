    const USER_API = "https://proj.ruppin.ac.il/cgroup25/test2/tar1/api/User/";


$(document).ready(function () {
    
    const token = localStorage.getItem("mytoken"); 
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    const passwordStrictRegex = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{6,}$/; 
    const usernameRegex = /^[a-zA-Z0-9]{3,15}$/;

    let fullUserObject = null;

    if (!token) {
        alert("Session expired. Please log in again.");
        window.location.href = "login.html"; // תיקון קטן ל-lowercase בהתאם לשאר הקישורים
        return;
    }

    setupSidebarEvents();

    ajaxCall("GET", `${USER_API}getUser?token=${encodeURIComponent(token)}`, null, success, error);
        
    function success(user) {
        if (user) {
            fullUserObject = user;

            $("#usernameInput").val(user.username);
            $("#emailInput").val(user.email);
            $("#fullNameInput").val(user.fullName);
            $("#passwordInput").val(""); // משאירים ריק כברירת מחדל כדי לא לחשוף האש

            // שינוי 1: הזנקת המחלקות החדשות לעיצוב הריבועים הזוהרים
            setBooleanBoxColor("#isAdminStatus", fullUserObject.isAdmin);
            setBooleanBoxColor("#isLockedStatus", fullUserObject.isLocked);
            setBooleanBoxColor("#isActiveStatus", fullUserObject.isActive);
        }
    }

    function error(xhr) {
        console.error("Failed to load user data. Status:", xhr.status);
        alert("Error loading profile data.");
    }

    function setBooleanBoxColor(elementId, isTrue) {
        const $el = $(elementId);
        if (isTrue === true) {
            $el.addClass("true").removeClass("false").attr("title", "True / Active");
        } else {
            $el.addClass("false").removeClass("true").attr("title", "False / Disabled");
        }
    }

    $("#updateProfileForm").submit(function (e) {
        e.preventDefault();

        if (!fullUserObject) {
            alert("User data is not fully loaded yet. Please wait.");
            return;
        }

        let username = $("#usernameInput").val().trim();
        let email = $("#emailInput").val().trim();
        let fullName = $("#fullNameInput").val().trim();
        let password = $("#passwordInput").val().trim(); 

        if (!usernameRegex.test(username)) {
            alert("Invalid Username! It must be between 3 to 15 alphanumeric characters.");
            return;
        }

        if (!emailRegex.test(email)) {
            alert("Invalid Email format! Please enter a valid email address.");
            return;
        }

        if (fullName.length < 2) {
            alert("Full Name must be at least 2 characters long.");
            return;
        }

        if (password.length > 0) {
            if (!passwordStrictRegex.test(password)) {
                alert("Invalid Password! It must be at least 6 characters long and contain both letters and numbers.");
                return;
            }
            fullUserObject.passwordHash = password; 
        } else {
            delete fullUserObject.passwordHash;
        }

        fullUserObject.username = username;
        fullUserObject.email = email;
        fullUserObject.fullName = fullName;

        $.ajax({
            url: `${USER_API}Update`,
            type: "PUT",
            contentType: "application/json",
            data: JSON.stringify(fullUserObject),
            headers: {
                "mytoken": token 
            },
            success: function (response) {
                alert(response.message || "Profile updated successfully!");
                $("#passwordInput").val(""); 
                window.location.href = "index.html"; // תיקון ל-lowercase
            },
            error: function (xhr) {
                let errorMsg = "Profile update failed.";
                if (xhr.responseJSON && xhr.responseJSON.message) {
                    errorMsg = xhr.responseJSON.message;
                }
                alert(errorMsg);
                console.error("Update error status:", xhr.status);
            }
        });
    });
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