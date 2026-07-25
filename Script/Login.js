$(document).ready(function () {
    const API_BASE_URL = "https://proj.ruppin.ac.il/cgroup25/test2/tar1/api/User/";
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

    $("#loginForm").submit(function (e) {
        e.preventDefault();
        $("#globalError").hide();
        $(".error-msg").hide();

        let email = $("#loginEmail").val().trim();
        let password = $("#loginPassword").val();
        let isValid = true;

        if (!emailRegex.test(email)) {
            $("#loginEmailErr").show();
            isValid = false;
        }
        if (password.length < 4) {
            $("#loginPasswordErr").show();
            isValid = false;
        }

        if (!isValid) return;

        let loginUrl = `${API_BASE_URL}Login?email=${encodeURIComponent(email)}&password=${encodeURIComponent(password)}`;

        ajaxCall("POST", loginUrl, null, 
            function (response) {
               if (response.islocked === true || response.islocked === 1) {
                    $("#globalError").text("Your account has been locked by an administrator. Connection denied.").show();
                    return;
                }

                localStorage.setItem("mytoken", response.token);
                localStorage.setItem("username", response.name);
                localStorage.setItem("userEmail", response.email);
                if (response.isAdmin === true || response.isAdmin === 1) {
                    window.location.href = "AdminDashboard.html"; 
                } else {
                    window.location.href = "INDEX.html"; 
                } 
            },
            function (xhr) {
                let errorMsg = "Login failed. Please verify your credentials.";
                if (xhr.responseJSON && xhr.responseJSON.message) {
                    errorMsg = xhr.responseJSON.message;
                }
                $("#globalError").text(errorMsg).show();
            }
        );
    });
});