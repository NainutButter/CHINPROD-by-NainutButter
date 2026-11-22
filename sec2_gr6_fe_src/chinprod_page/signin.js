
/* ==================================
   CHINPROD - SIGN IN JAVASCRIPT
   Bootstrap Form Validation
   Front-end Demo
================================== */

document.addEventListener("DOMContentLoaded", function () {

    // =========================
    // 1. SELECT ELEMENTS
    // =========================

    const signinForm = document.getElementById("signin-form");
    const emailInput = document.getElementById("signin-email");
    const passwordInput = document.getElementById("signin-password");

    const signinMessage = document.getElementById("signin-message");

    const togglePassword = document.getElementById("toggle-password");
    const eyeIcon = togglePassword.querySelector(".eye-icon");

    const successOverlay = document.getElementById("success-overlay");
    const successButton = document.getElementById("success-button");

    // =========================
    // 2. SHOW / HIDE PASSWORD
    // =========================
    togglePassword.addEventListener("click", function () {

        const isHidden = passwordInput.type === "password";

        passwordInput.type = isHidden ? "text" : "password";
        eyeIcon.src = isHidden
            ? "image/eye-open.png"
            : "image/eye-off.png";

        togglePassword.setAttribute(
            "aria-label",
            isHidden ? "Hide password" : "Show password"
        );

        togglePassword.setAttribute(
            "aria-pressed",
            String(isHidden)
        );
    });

    // =========================
    // 3. VALIDATION FUNCTIONS
    // =========================

    function validateEmail(value) {
        const email = value.trim();
        if (email === "") {
            return "Please enter your email address.";
        }
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (
             email.length > 100 || !emailPattern.test(email)
        ){
            return "Please enter a valid email address.";
        }
        return null;
    }

    function validatePassword(value) {

        if (value === "") {
            return "Please enter your password.";
        }
        return null;
    }
    // =========================
    // 4. BOOTSTRAP VALIDATION
    // =========================
    const validationFields = [
        {
            input: emailInput,
            feedbackId: "email-feedback",
            validate: validateEmail
        },
        {
            input: passwordInput,
            feedbackId: "password-feedback",
            validate: validatePassword
        }
    ];
    function validateField(field) {
        const error = field.validate(field.input.value);
        const isValid = error === null;
        // Bootstrap validation styles
        field.input.classList.toggle("is-valid", isValid);
        field.input.classList.toggle("is-invalid", !isValid);
        // Display error message
        const feedback = document.getElementById(
            field.feedbackId
        );
        if (feedback) {
            feedback.textContent = error || "";
        }
        return isValid;
    }

    // =========================
    // 5. VALIDATE ON BLUR / INPUT
    // =========================
    validationFields.forEach(function (field) {
        field.input.addEventListener("blur", function () {
            validateField(field);
        });
        field.input.addEventListener("input", function () {
            if (
                field.input.classList.contains("is-valid") ||
                field.input.classList.contains("is-invalid")
            ) {
                validateField(field);
            }
            signinMessage.textContent = "";
        });
    });
    // =========================
    // 6. SUCCESS POPUP
    // =========================

    function showSuccessPopup() {

        // Open popup
        successOverlay.hidden = false;

        // Prevent background scrolling
        document.body.classList.add("modal-open");

        // Focus popup button
        successButton.focus();
    }

    // Redirect to Home
    successButton.addEventListener("click", function () {

        successOverlay.hidden = true;
        document.body.classList.remove("modal-open");

        window.location.href = "home.html";
    });

    // =========================
    // 7. SIGN IN FORM SUBMISSION
    // =========================

    signinForm.addEventListener("submit", async function (event) {

        // Prevent page reload
        event.preventDefault();

        let allValid = true;
        let firstInvalid = null;

        // Validate Email and Password
        validationFields.forEach(function (field) {

            const valid = validateField(field);

            if (!valid) {
                allValid = false;

                if (!firstInvalid) {
                    firstInvalid = field.input;
                }
            }
        });

        // Stop if validation fails
        if (!allValid) {

            signinMessage.textContent =
                "Please correct the highlighted fields.";

            if (firstInvalid) {
                firstInvalid.focus();
            }

            return;
        }

        signinMessage.textContent = "";
        const submitButton = signinForm.querySelector('button[type="submit"]');
        submitButton.disabled = true;
        try {
            await window.ChinprodAuth.login({
                email: emailInput.value.trim(),
                password: passwordInput.value
            });
            showSuccessPopup();
        } catch (error) {
            signinMessage.textContent = error.message;
        } finally {
            submitButton.disabled = false;
        }
    });

});
