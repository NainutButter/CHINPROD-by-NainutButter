
/* ==================================
   CHINPROD - SIGN IN JAVASCRIPT
   Bootstrap Form Validation
   Front-end Demo
================================== */

/** เตรียมฟอร์มเข้าสู่ระบบ การตรวจข้อมูล และ popup เมื่อ DOM โหลดเสร็จ */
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
    /** สลับการมองเห็นรหัสผ่านและอัปเดตไอคอน/ค่า accessibility ของปุ่ม */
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

    /**
     * ตรวจรูปแบบอีเมลและคืนข้อความผิดพลาดที่เหมาะกับค่าที่ผู้ใช้ป้อน
     * @param {string} value ค่าอีเมลจากช่องกรอก
     * @returns {string|null} ข้อความแจ้งปัญหา หรือ null เมื่อค่าผ่านเงื่อนไข
     */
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

    /**
     * ตรวจว่าผู้ใช้กรอกรหัสผ่านแล้วหรือไม่ โดยไม่เปิดเผยหรือแก้ไขค่ารหัสผ่าน
     * @param {string} value ค่ารหัสผ่านจากช่องกรอก
     * @returns {string|null} ข้อความแจ้งเมื่อว่าง หรือ null เมื่อมีค่า
     */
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
    /**
     * ตรวจข้อมูลของฟิลด์หนึ่งรายการและอัปเดตสถานะ Bootstrap กับข้อความกำกับ
     * @param {object} field คอนฟิกที่มี input, validate และ feedbackId
     * @returns {boolean} true เมื่อผ่าน validation, false เมื่อไม่ผ่าน
     * มีผลข้างเคียงสลับคลาส validation และอัปเดตข้อความ feedback ใน DOM
     */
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
    /** ผูกการตรวจเมื่อออกจากช่องและการตรวจซ้ำขณะพิมพ์ในแต่ละฟิลด์ */
    validationFields.forEach(function (field) {
        /** ตรวจค่าฟิลด์เมื่อผู้ใช้ออกจากช่องกรอก */
        field.input.addEventListener("blur", function () {
            validateField(field);
        });
        /** ตรวจซ้ำเฉพาะฟิลด์ที่เคยแสดงสถานะแล้ว และล้างข้อความสถานะหน้า */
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

    /**
     * แสดง popup ยืนยันการเข้าสู่ระบบและย้ายโฟกัสไปยังปุ่มใน popup
     * @returns {void}
     * มีผลข้างเคียงเปิด overlay ป้องกันการเลื่อนพื้นหลัง และย้ายโฟกัส
     */
    function showSuccessPopup() {

        // Open popup
        successOverlay.hidden = false;

        // Prevent background scrolling
        document.body.classList.add("modal-open");

        // Focus popup button
        successButton.focus();
    }

    // Redirect to Home
    /** ปิด popup คืนการเลื่อนหน้า แล้วนำผู้ใช้ไปหน้าแรก */
    successButton.addEventListener("click", function () {

        successOverlay.hidden = true;
        document.body.classList.remove("modal-open");

        window.location.href = "home.html";
    });

    // =========================
    // 7. SIGN IN FORM SUBMISSION
    // =========================

    /**
     * ตรวจข้อมูลฟอร์มและส่ง credentials ไปยัง API ก่อนแสดงผลสำเร็จหรือ error
     * @param {SubmitEvent} event เหตุการณ์ submit ของฟอร์ม
     * @returns {Promise<void>}
     * มีผลข้างเคียงยกเลิกการ reload, อัปเดตข้อความ/โฟกัส และปิดปุ่มระหว่างส่งคำขอ
     */
    signinForm.addEventListener("submit", async function (event) {

        // Prevent page reload
        event.preventDefault();

        let allValid = true;
        let firstInvalid = null;

        // Validate Email and Password
        /** ตรวจทุกฟิลด์และจดจำช่องแรกที่ไม่ผ่านเพื่อย้ายโฟกัสในภายหลัง */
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
