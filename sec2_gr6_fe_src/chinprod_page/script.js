
/* =====================================
   CHINPROD - SIGN UP JAVASCRIPT
   Bootstrap Form Validation
   Front-end Demo
===================================== */

// =====================================
// 1. SELECT HTML ELEMENTS
// =====================================

// Sign Up form
const signupForm = document.getElementById("signup-form");

if (signupForm) {
// Input fields
const usernameInput = document.getElementById("username");
const firstnameInput = document.getElementById("first-name");
const lastnameInput = document.getElementById("last-name");
const emailInput = document.getElementById("signup-email");
const phoneInput = document.getElementById("phone");
const passwordInput = document.getElementById("signup-password");

// Form message
const signupMessage = document.getElementById("signup-message");

// Password eye button
const togglePassword = document.getElementById("toggle-password");
const eyeIcon = togglePassword.querySelector(".eye-icon");

// Success popup
const successOverlay = document.getElementById("success-overlay");
const successTitle = document.getElementById("success-title");
const successButton = document.getElementById("success-button");

// =====================================
// 2. SHOW / HIDE PASSWORD
// =====================================

togglePassword.addEventListener("click", function () {

    // Check whether password is hidden
    const isHidden = passwordInput.type === "password";

    // Show or hide password
    passwordInput.type = isHidden ? "text" : "password";

    // Change uploaded eye icon
    eyeIcon.src = isHidden
        ? "image/eye-open.png"
        : "image/eye-off.png";
    // Update accessibility attributes
    togglePassword.setAttribute(
        "aria-label",
        isHidden ? "Hide password" : "Show password"
    );
    togglePassword.setAttribute(
        "aria-pressed",
        String(isHidden)
    );
});


// =====================================
// 3. VALIDATION FUNCTIONS
// =====================================

// Validate Username: 4-50 characters
function validateUsername(value) {
    const username = value.trim();
    if (username === "") {
        return "Please enter your username.";
    }
    if (!/^[A-Za-z0-9_.]{4,50}$/.test(username)) {
        return "Username must be 4-50 characters using letters, numbers, _ or .";
    }
    return null;
}
// Validate First Name and Last Name
function validateName(value, fieldName) {
    const name = value.trim();
    if (name === "") {
        return `Please enter your ${fieldName}.`;
    }
    if (name.length > 50) {
        return `${fieldName} must not exceed 50 characters.`;
    }
    return null;
}

// Validate Email
function validateEmail(value) {
    const email = value.trim();
    if (email === "") {
        return "Please enter your email address.";
    }
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (
        email.length > 100 ||
        !emailPattern.test(email) ||
        !/^[\x00-\x7F]+$/.test(email)
    ) {
        return "Please enter a valid email address.";
    }
    return null;
}
// Validate Thai mobile phone number
function validatePhone(value) {

    const phone = value.trim();
    const cleanPhone = phone.replace(/[-\s]/g, "");

    if (phone === "") {
        return "Please enter your phone number.";
    }

    if (
        phone.length > 15 ||
        !/^0[689]\d{8}$/.test(cleanPhone)
    ) {
        return "Please enter a valid Thai mobile number.";
    }

    return null;
}

// Validate Password
function validatePassword(value) {
    if (value === "") {
        return "Please enter your password.";
    }
    if (value.length < 8) {
        return "Password must be at least 8 characters.";
    }
    if (!/[A-Z]/.test(value)) {
        return "Password must contain an uppercase letter.";
    }
    if (!/[a-z]/.test(value)) {
        return "Password must contain a lowercase letter.";
    }
    if (!/[0-9]/.test(value)) {
        return "Password must contain at least one number.";
    }
    if (new TextEncoder().encode(value).length > 72) {
        return "Password must not exceed 72 UTF-8 bytes.";
    }
    return null;
}
// =====================================
// 4. BOOTSTRAP FORM VALIDATION
// =====================================
// Match inputs with their validation functions
const validationFields = [
    {
        input: usernameInput,
        feedbackId: "username-feedback",
        validate: validateUsername
    },
    {
        input: firstnameInput,
        feedbackId: "firstname-feedback",
        validate: value => validateName(value, "first name")
    },
    {
        input: lastnameInput,
        feedbackId: "lastname-feedback",
        validate: value => validateName(value, "last name")
    },
    {
        input: emailInput,
        feedbackId: "email-feedback",
        validate: validateEmail
    },
    {
        input: phoneInput,
        feedbackId: "phone-feedback",
        validate: validatePhone
    },
    {
        input: passwordInput,
        feedbackId: "password-feedback",
        validate: validatePassword
    }
];
// Validate an individual field
function validateField(field) {
    const error = field.validate(field.input.value);
    const isValid = error === null;
    // Apply Bootstrap validation classes
    field.input.classList.toggle("is-valid", isValid);
    field.input.classList.toggle("is-invalid", !isValid);
    // Update accessibility
    field.input.setAttribute(
        "aria-invalid",
        String(!isValid)
    );
    // Display specific error message
    const feedback = document.getElementById(
        field.feedbackId
    );
    if (feedback) {
        feedback.textContent = error || "";
    }
    return isValid;
}
// =====================================
// 5. VALIDATE ON BLUR / INPUT
// =====================================
validationFields.forEach(function (field) {
    // Validate when user leaves the input
    field.input.addEventListener("blur", function () {
        validateField(field);
    });
    // Revalidate while correcting an input
    field.input.addEventListener("input", function () {
        if (
            field.input.classList.contains("is-valid") ||
            field.input.classList.contains("is-invalid")
        ) {
            validateField(field);
        }
        signupMessage.textContent = "";
    });
});
// =====================================
// 6. PREPARE REGISTRATION DATA
// =====================================
function getSignupData() {
    return {
        username: usernameInput.value.trim(),
        firstname: firstnameInput.value.trim(),
        lastname: lastnameInput.value.trim(),
        email: emailInput.value.trim(),
        phone: phoneInput.value.trim(),
        password: passwordInput.value
    };
}

 // =====================================
 // 8. SUCCESS POPUP
 // =====================================

function showSuccessPopup() {
    successTitle.textContent =
        "Registration Complete!";
    // Display popup
    successOverlay.classList.remove("hidden");
    // Prevent background scrolling
    document.body.classList.add("modal-open");
    // Focus on popup button
    successButton.focus();
}

// Redirect to Sign In page
successButton.addEventListener("click", function () {
    // Hide popup
    successOverlay.classList.add("hidden");
    // Restore scrolling
    document.body.classList.remove("modal-open");
    // Go to Sign In
    window.location.href = "signin.html";
});

// =====================================
// 9. SIGN UP FORM SUBMISSION
// =====================================
signupForm.addEventListener("submit", async function (event) {
    // Prevent page reload
    event.preventDefault();
    let allValid = true;
    let firstInvalid = null;

    // Validate all input fields
    validationFields.forEach(function (field) {

        const valid = validateField(field);

        if (!valid) {
            allValid = false;

            if (firstInvalid === null) {
                firstInvalid = field.input;
            }
        }
    });
    // Stop if any field is invalid
    if (!allValid) {
        signupMessage.textContent =
            "Please correct the highlighted fields.";
        // Focus first invalid input
        if (firstInvalid) {
            firstInvalid.focus();
        }
        return;
    }
    // Send validated signup data to the backend.
    signupMessage.textContent = "";
    const submitButton = signupForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    try {
        await window.ChinprodAuth.register(getSignupData());
        showSuccessPopup();
    } catch (error) {
        signupMessage.textContent = error.message;
    } finally {
        submitButton.disabled = false;
    }
});
}
