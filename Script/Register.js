$(document).ready(function () {
    const USER_API = "https://proj.ruppin.ac.il/cgroup25/test2/tar1/api/User/";
    const PREF_API = "https://proj.ruppin.ac.il/cgroup25/test2/tar1/api/UserPreference/";
    const MY_API_URL = "https://proj.ruppin.ac.il/cgroup25/test2/tar1/api/Country/GetWorldApi";



    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    const passwordStrictRegex = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{6,}$/; 
    const usernameRegex = /^[a-zA-Z0-9]{3,15}$/;
    const REST_COUNTRIES_KEY = "rc_live_a01fe77413dd4045b9dd2d1f64af50cb";
    let userLanguages = [];
  

    $.ajax({
        url: MY_API_URL,
        type: "GET",
        success: function (response) {
            let languagesSet = new Set();
            let serverResponse = response;

            if (typeof response === "string") {
                try {
                    serverResponse = JSON.parse(response);
                } catch (e) {
                    console.error("Parsing error", e);
                }
            }

            let countriesArray = null;
            if (serverResponse && serverResponse.data && serverResponse.data.objects) {
                countriesArray = serverResponse.data.objects; 
            }

            if (countriesArray && Array.isArray(countriesArray)) {
                countriesArray.forEach(country => {
                    
                    if (country && country.languages) {
                        
                        if (Array.isArray(country.languages)) {
                            country.languages.forEach(langObj => {
                                if (langObj && langObj.name) {
                                    languagesSet.add(langObj.name.trim());
                                }
                            });
                        } 
                        else if (typeof country.languages === 'object') {
                            Object.values(country.languages).forEach(langValue => {
                                if (langValue && typeof langValue === 'string') {
                                    languagesSet.add(langValue.trim());
                                } else if (langValue && langValue.name) {
                                    languagesSet.add(langValue.name.trim());
                                }
                            });
                        }
                    }
                });
            }

            let sortedLanguages = Array.from(languagesSet).sort();
            let selectHtml = '<option value="">-- Select Language --</option>';
            
            if (sortedLanguages.length > 0) {
                sortedLanguages.forEach(lang => {
                    selectHtml += `<option value="${lang}">${lang}</option>`;
                });
            } else {
                selectHtml = '<option value="">No languages found in objects array</option>';
            }

            $("#regLanguage").html(selectHtml);
        },
        error: function (xhr) {
            console.error("Error loading languages from local server:", xhr.status);
            $("#regLanguage").html('<option value="">Failed to load languages</option>');
        }
    });



    $("#addLanguageBtn").click(function () {
        let langName = $("#regLanguage").val();
        let langLevel = $("#regLangLevel").val();

        if (!langName) return;

        let alreadyExists = userLanguages.some(l => l.name === langName);
        if (alreadyExists) {
            alert("You already added this language!");
            return;
        }

        userLanguages.push({ name: langName, level: langLevel });

        renderLanguageBadges();
    });

    $(document).on("click", ".remove-lang-btn", function () {
        let indexToRemove = $(this).data("index");
        userLanguages.splice(indexToRemove, 1);
        renderLanguageBadges();
    });

    function renderLanguageBadges() {
        let html = "";
        userLanguages.forEach((lang, index) => {
            html += `
                <div class="lang-badge">
                    <span><strong>${lang.name}</strong> (${lang.level})</span>
                    <button type="button" class="remove-lang-btn" data-index="${index}">✕</button>
                </div>`;
        });
        $("#selectedLanguages").html(html);
        if (userLanguages.length > 0) $("#regLanguageErr").hide();
    }

    $("#registerForm").submit(function (e) {
        e.preventDefault();
        $("#globalError").hide();
        $(".error-msg").hide();

        let username = $("#regUsername").val().trim();
        let fullName = $("#regFullName").val().trim();
        let email = $("#regEmail").val().trim();
        let password = $("#regPassword").val();
        
        let selectedContinents = [];
        $("input[name='continents']:checked").each(function () {
            selectedContinents.push($(this).val());
        });

        let isValid = true;

        if (!usernameRegex.test(username)) {
            $("#regUsernameErr").show();
            isValid = false;
        }
        if (fullName.length < 2) {
            $("#regFullNameErr").show();
            isValid = false;
        }
        if (!emailRegex.test(email)) {
            $("#regEmailErr").show();
            isValid = false;
        }
        if (!passwordStrictRegex.test(password)) {
            $("#regPasswordErr").show();
            isValid = false;
        }
        if (userLanguages.length === 0) {
            $("#regLanguageErr").show();
            isValid = false;
        }
        if (selectedContinents.length === 0) {
            $("#regContinentErr").show();
            isValid = false;
        }

        if (!isValid) return;

        let userData = {
            Username: username,
            Email: email,
            PasswordHash: password,
            FullName: fullName
        };

        ajaxCall("POST", `${USER_API}Register`, JSON.stringify(userData),
            function (numEffected) {

                let newUserId = numEffected.userId;
                if (newUserId > 0) {
                    
                    userLanguages.forEach(function (lang) {
                        let languageData = {
                            UserId: newUserId,
                            LanguageName: lang.name,
                            ProficiencyLevel: lang.level
                        };

                        ajaxCall("POST", `${PREF_API}RegisterLanguage`, JSON.stringify(languageData), 
                            function() { console.log(`Language ${lang.name} saved.`); },
                            function() { console.error(`Failed to save language: ${lang.name}`); }
                        );
                    });

                    selectedContinents.forEach(function (continentName) {
                        let continentData = {
                            UserId: newUserId,
                            ContinentName: continentName
                        };

                        ajaxCall("POST", `${PREF_API}RegisterContinentPref`, JSON.stringify(continentData),
                            function() { console.log(`Continent ${continentName} saved.`); },
                            function() { console.error(`Failed to save continent: ${continentName}`); }
                        );
                    });

                    alert("Registration completed successfully");
                    window.location.href = "LOGIN.html";
                } else {
                    $("#globalError").text("Registration failed. Please check inputs.").show();
                }
            },
            function (xhr) {
                if (xhr.responseJSON && xhr.responseJSON.message) {
                    $("#globalError").text(xhr.responseJSON.message).show();
                } else {
                    $("#globalError").text("Registration failed. Username or Email might already exist.").show();
                }
            }
        );
    });
});