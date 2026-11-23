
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

/** สลับการมองเห็นรหัสผ่านและปรับไอคอนกับค่า accessibility ของปุ่ม */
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
/**
 * ตรวจชื่อผู้ใช้ว่ามีค่าและตรงรูปแบบตัวอักษร/ความยาวที่ระบบยอมรับ
 * @param {string} value ค่าชื่อผู้ใช้
 * @returns {string|null} ข้อความแจ้งข้อผิดพลาด หรือ null เมื่อผ่าน
 */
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
/**
 * ตรวจชื่อหรือนามสกุลว่ามีค่าและไม่เกินความยาวที่กำหนด
 * @param {string} value ค่าชื่อที่ต้องตรวจ
 * @param {string} fieldName ชื่อฟิลด์สำหรับประกอบข้อความแจ้งเตือน
 * @returns {string|null} ข้อความแจ้งข้อผิดพลาด หรือ null เมื่อผ่าน
 */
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
/**
 * ตรวจว่าอีเมลไม่ว่าง มีรูปแบบพื้นฐานถูกต้อง และอยู่ในขอบเขตความยาว/อักขระ
 * @param {string} value ค่าอีเมลจากฟอร์ม
 * @returns {string|null} ข้อความแจ้งข้อผิดพลาด หรือ null เมื่อผ่าน
 */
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
/**
 * ตรวจหมายเลขโทรศัพท์มือถือไทยหลังตัดขีดและช่องว่างที่ผู้ใช้ใส่
 * @param {string} value หมายเลขโทรศัพท์จากฟอร์ม
 * @returns {string|null} ข้อความแจ้งข้อผิดพลาด หรือ null เมื่อผ่าน
 */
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
/**
 * ตรวจความยาวและชนิดอักขระขั้นต่ำของรหัสผ่าน รวมถึงขนาด UTF-8 สูงสุด
 * @param {string} value รหัสผ่านที่ผู้ใช้กรอก
 * @returns {string|null} ข้อความแจ้งเงื่อนไขที่ไม่ผ่าน หรือ null เมื่อผ่านทั้งหมด
 */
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
        /** ตรวจชื่อด้วยกฎเดียวกับนามสกุล โดยระบุชื่อฟิลด์ในข้อความผิดพลาด */
        validate: value => validateName(value, "first name")
    },
    {
        input: lastnameInput,
        feedbackId: "lastname-feedback",
        /** ตรวจนามสกุลด้วยกฎความยาวเดียวกับชื่อ */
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
/**
 * ตรวจฟิลด์ที่ระบุและซิงก์คลาส/ข้อความ/aria-invalid กับผล validation
 * @param {object} field คอนฟิกฟิลด์ที่มี input, validate และ feedbackId
 * @returns {boolean} true เมื่อค่าผ่าน validation มิฉะนั้น false
 * มีผลข้างเคียงแก้คลาส CSS, aria-invalid และข้อความ feedback ใน DOM
 */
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
/** ผูกการตรวจเมื่อ blur และการตรวจซ้ำระหว่างแก้ค่าของทุกฟิลด์ */
validationFields.forEach(function (field) {
    // Validate when user leaves the input
    /** ตรวจฟิลด์เมื่อผู้ใช้ออกจากช่องกรอก */
    field.input.addEventListener("blur", function () {
        validateField(field);
    });
    // Revalidate while correcting an input
    /** อัปเดต validation เฉพาะเมื่อฟิลด์เคยถูกตรวจแล้ว พร้อมล้างข้อความสถานะ */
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
/**
 * อ่านค่าฟอร์มลงทะเบียนและคืน object ที่ตัดช่องว่างรอบข้อความแล้ว
 * @returns {{username: string, firstname: string, lastname: string, email: string, phone: string, password: string}} ข้อมูลสำหรับส่งลงทะเบียน
 * ไม่มีผลข้างเคียงนอกจากอ่านค่าจาก input
 */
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

/**
 * แสดง popup ยืนยันการลงทะเบียน ป้องกันการเลื่อนพื้นหลัง และโฟกัสปุ่มหลัก
 * @returns {void}
 * มีผลข้างเคียงแก้ข้อความ/คลาส popup และย้ายโฟกัส
 */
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
/** ปิด popup คืนการเลื่อนหน้า และนำผู้ใช้ไปยังหน้าเข้าสู่ระบบ */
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
/**
 * ตรวจฟิลด์ลงทะเบียนและส่งข้อมูลไปยัง API จากนั้นแสดงผลสำเร็จหรือข้อผิดพลาด
 * @param {SubmitEvent} event เหตุการณ์ submit ของฟอร์ม
 * @returns {Promise<void>}
 * มีผลข้างเคียงป้องกัน page reload, แสดง validation, ปิดปุ่มระหว่างส่ง และอัปเดตข้อความสถานะ
 */
signupForm.addEventListener("submit", async function (event) {
    // Prevent page reload
    event.preventDefault();
    let allValid = true;
    let firstInvalid = null;

    // Validate all input fields
    /** ตรวจทุกฟิลด์และบันทึก input แรกที่ไม่ผ่านเพื่อโฟกัสเมื่อหยุดส่ง */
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
