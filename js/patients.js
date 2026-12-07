
/* SMARTCARE - PATIENT MANAGEMENT MODULE*/

const PatientsModule = (() => {

    /* -------------------- 1. ELEMENT SELECTORS -------------------- */

    const getElement = id => document.getElementById(id);

    const patientModal = getElement("patientModal");
    const patientModalTitle = getElement("patientModalTitle");
    const patientForm = getElement("patientForm");

    const addPatientBtn = getElement("addPatientBtn");
    const patientsTableBody = getElement("patientsTableBody");

    const patientSearch = getElement("patientSearch");
    const patientGenderFilter = getElement("patientGenderFilter");

    const patientResultsCount = getElement("patientResultsCount");
    const patientPagination = getElement("patientPagination");

    const patientIdInput = getElement("patientId");
    const patientNameInput = getElement("patientName");
    const patientAgeInput = getElement("patientAge");
    const patientGenderInput = getElement("patientGender");
    const patientPhoneInput = getElement("patientPhone");
    const patientEmailInput = getElement("patientEmail");
    const patientBloodGroupInput = getElement("patientBloodGroup");
    const patientAddressInput = getElement("patientAddress");

    /* -------------------- 2. MODULE STATE -------------------- */

    let currentPage = 1;
    const itemsPerPage = 8;

    let filteredPatients = [];

    /* -------------------- 3. HELPER FUNCTIONS -------------------- */

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);
    }

    function getPatients() {
        return SmartCareStorage.patients.getAll();
    }

    function formatDate(dateValue) {
        if (!dateValue) return "—";

        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) return "—";

        return date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    }

    function generatePatientId() {
        const patients = getPatients();

        const numbers = patients
            .map(patient => {
                const match = String(patient.patientId || patient.id)
                    .match(/PAT-(\d+)/);

                return match ? Number(match[1]) : 1000;
            });

        const nextNumber = Math.max(1000, ...numbers) + 1;

        return `PAT-${nextNumber}`;
    }

    function showToast(message, type = "success") {
        if (typeof window.showToast === "function") {
            window.showToast(message, type);
            return;
        }

        if (typeof window.showNotification === "function") {
            window.showNotification(message, type);
            return;
        }

        console.log(`[${type.toUpperCase()}] ${message}`);
    }

    /* -------------------- 4. MODAL MANAGEMENT -------------------- */

    function openPatientModal(patient = null) {

        if (!patientModal || !patientForm) return;

        patientForm.reset();

        if (patient) {

            if (patientModalTitle) {
                patientModalTitle.textContent = "Edit Patient";
            }

            patientIdInput.value = patient.id || "";

            patientNameInput.value = patient.name || "";
            patientAgeInput.value = patient.age || "";
            patientGenderInput.value = patient.gender || "";
            patientPhoneInput.value = patient.phone || "";
            patientEmailInput.value = patient.email || "";
            patientBloodGroupInput.value = patient.bloodGroup || "";
            patientAddressInput.value = patient.address || "";

        } else {

            if (patientModalTitle) {
                patientModalTitle.textContent = "Register New Patient";
            }

            patientIdInput.value = "";
        }

        patientModal.classList.add("active");
        patientModal.classList.add("show");

        document.body.style.overflow = "hidden";

        setTimeout(() => {
            patientNameInput?.focus();
        }, 100);
    }

    function closePatientModal() {

        if (!patientModal) return;

        patientModal.classList.remove("active", "show");

        document.body.style.overflow = "";
    }

    /* -------------------- 5. PATIENT STATISTICS -------------------- */

    function updatePatientStatistics() {

        const patients = getPatients();

        const totalPatients = patients.length;

        const maleCount = patients.filter(
            patient => String(patient.gender).toLowerCase() === "male"
        ).length;

        const femaleCount = patients.filter(
            patient => String(patient.gender).toLowerCase() === "female"
        ).length;

        const now = new Date();

        const newPatientsCount = patients.filter(patient => {

            if (!patient.createdAt) return false;

            const createdDate = new Date(patient.createdAt);

            return (
                createdDate.getMonth() === now.getMonth() &&
                createdDate.getFullYear() === now.getFullYear()
            );

        }).length;

        const totalElement = getElement("patientTotalCount");
        const maleElement = getElement("malePatients");
        const femaleElement = getElement("femalePatients");
        const newElement = getElement("newPatients");
        const navElement = getElement("patientNavCount");

        if (totalElement) totalElement.textContent = totalPatients;
        if (maleElement) maleElement.textContent = maleCount;
        if (femaleElement) femaleElement.textContent = femaleCount;
        if (newElement) newElement.textContent = newPatientsCount;
        if (navElement) navElement.textContent = totalPatients;
    }

    /* -------------------- 6. FILTER AND SEARCH -------------------- */

    function applyPatientFilters() {

        const searchTerm = patientSearch?.value
            .toLowerCase()
            .trim() || "";

        const genderValue = patientGenderFilter?.value || "";

        filteredPatients = getPatients().filter(patient => {

            const searchableText = [
                patient.patientId,
                patient.name,
                patient.email,
                patient.phone,
                patient.gender,
                patient.bloodGroup
            ].join(" ").toLowerCase();

            const matchesSearch = searchableText.includes(searchTerm);

            const matchesGender = !genderValue ||
                String(patient.gender).toLowerCase() ===
                genderValue.toLowerCase();

            return matchesSearch && matchesGender;
        });

        currentPage = 1;

        renderPatientTable();
    }

    /* -------------------- 7. PATIENT TABLE -------------------- */

    function renderPatientTable() {

        if (!patientsTableBody) return;

        const totalPatients = filteredPatients.length;

        const startIndex = (currentPage - 1) * itemsPerPage;

        const paginatedPatients = filteredPatients.slice(
            startIndex,
            startIndex + itemsPerPage
        );

        if (totalPatients === 0) {

            patientsTableBody.innerHTML = `
                <tr>
                    <td colspan="8">
                        <div class="empty-state">
                            <i class="fas fa-user-injured"></i>
                            <h3>No Patients Found</h3>
                            <p>Try changing your search or register a new patient.</p>
                        </div>
                    </td>
                </tr>
            `;

        } else {

            patientsTableBody.innerHTML = paginatedPatients.map(patient => {

                const id = escapeHTML(patient.id);
                const patientCode = escapeHTML(patient.patientId || patient.id);
                const name = escapeHTML(patient.name);
                const age = escapeHTML(patient.age);
                const gender = escapeHTML(patient.gender);
                const phone = escapeHTML(patient.phone);
                const bloodGroup = escapeHTML(patient.bloodGroup || "—");

                const registrationDate = formatDate(
                    patient.createdAt || patient.registrationDate
                );

                const genderIcon =
                    String(patient.gender).toLowerCase() === "female"
                        ? "fa-venus"
                        : "fa-mars";

                return `
                    <tr>
                        <td>
                            <span class="text-primary">
                                <strong>${patientCode}</strong>
                            </span>
                        </td>

                        <td>
                            <div class="table-person">
                                <div class="table-avatar">
                                    <i class="fas ${genderIcon}"></i>
                                </div>
                                <div>
                                    <strong>${name}</strong>
                                    <small>${escapeHTML(patient.email)}</small>
                                </div>
                            </div>
                        </td>

                        <td>${age} yrs</td>

                        <td>${gender}</td>

                        <td>${phone}</td>

                        <td>
                            <strong>${bloodGroup}</strong>
                        </td>

                        <td>${registrationDate}</td>

                        <td>
                            <div class="table-actions">

                                <button
                                    type="button"
                                    class="action-btn"
                                    data-action="view"
                                    data-id="${id}"
                                    title="View patient"
                                >
                                    <i class="fas fa-eye"></i>
                                </button>

                                <button
                                    type="button"
                                    class="action-btn"
                                    data-action="edit"
                                    data-id="${id}"
                                    title="Edit patient"
                                >
                                    <i class="fas fa-pen"></i>
                                </button>

                                <button
                                    type="button"
                                    class="action-btn delete"
                                    data-action="delete"
                                    data-id="${id}"
                                    title="Delete patient"
                                >
                                    <i class="fas fa-trash"></i>
                                </button>

                            </div>
                        </td>
                    </tr>
                `;

            }).join("");

        }

        updatePatientResultsCount();
        renderPatientPagination();
    }

    /* -------------------- 8. RESULTS COUNT -------------------- */

    function updatePatientResultsCount() {

        if (!patientResultsCount) return;

        const total = filteredPatients.length;

        const start = total === 0
            ? 0
            : (currentPage - 1) * itemsPerPage + 1;

        const end = Math.min(
            currentPage * itemsPerPage,
            total
        );

        patientResultsCount.textContent =
            `Showing ${start}-${end} of ${total} patients`;
    }

    /* -------------------- 9. PAGINATION -------------------- */

    function renderPatientPagination() {

        if (!patientPagination) return;

        const totalPages = Math.ceil(
            filteredPatients.length / itemsPerPage
        );

        if (totalPages <= 1) {
            patientPagination.innerHTML = "";
            return;
        }

        let buttons = `
            <button
                type="button"
                data-page="${currentPage - 1}"
                ${currentPage === 1 ? "disabled" : ""}
                aria-label="Previous page"
            >
                <i class="fas fa-chevron-left"></i>
            </button>
        `;

        for (let page = 1; page <= totalPages; page++) {

            buttons += `
                <button
                    type="button"
                    data-page="${page}"
                    class="${currentPage === page ? "active" : ""}"
                    ${currentPage === page ? 'aria-current="page"' : ""}
                >
                    ${page}
                </button>
            `;
        }

        buttons += `
            <button
                type="button"
                data-page="${currentPage + 1}"
                ${currentPage === totalPages ? "disabled" : ""}
                aria-label="Next page"
            >
                <i class="fas fa-chevron-right"></i>
            </button>
        `;

        patientPagination.innerHTML = buttons;
    }

    /* -------------------- 10. SAVE PATIENT -------------------- */

    
function handlePatientSubmit(event) {
    event.preventDefault();

    const name = patientNameInput.value.trim();
    const age = Number(patientAgeInput.value);
    const gender = patientGenderInput.value;
    const phone = patientPhoneInput.value.trim();
    const email = patientEmailInput.value.trim().toLowerCase();
    const bloodGroup = patientBloodGroupInput.value;
    const address = patientAddressInput.value.trim();

    const editingId = String(patientIdInput.value || "");

    const patients = getPatients();

    // Required fields
    if (!name || !age || !gender || !phone) {
        showToast("Please complete all required fields.", "error");
        return;
    }

    if (age < 1 || age > 120) {
        showToast("Please enter a valid age.", "error");
        patientAgeInput.focus();
        return;
    }

    if (!/^[0-9]{10}$/.test(phone)) {
        showToast("Enter a valid 10-digit mobile number.", "error");
        patientPhoneInput.focus();
        return;
    }

    // Email is optional, but must be valid when provided.
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showToast("Please enter a valid email address.", "error");
        patientEmailInput.focus();
        return;
    }

    // Identify the patient currently being edited.
    const existingPatient = editingId
        ? patients.find(patient =>
            String(patient.id) === editingId
        )
        : null;

    if (editingId && !existingPatient) {
        showToast("Patient record not found.", "error");
        return;
    }

    // Check duplicate email, excluding the current patient.
    const duplicateEmail = email && patients.some(patient =>
        String(patient.id) !== editingId &&
        String(patient.email || "").trim().toLowerCase() === email
    );

    if (duplicateEmail) {
        showToast("This email address is already registered.", "error");
        patientEmailInput.focus();
        return;
    }

    // Check duplicate phone, excluding the current patient.
    const duplicatePhone = patients.some(patient =>
        String(patient.id) !== editingId &&
        String(patient.phone || "").trim() === phone
    );

    if (duplicatePhone) {
        showToast("This phone number is already registered.", "error");
        patientPhoneInput.focus();
        return;
    }

    const patientData = {
        patientId: existingPatient?.patientId || generatePatientId(),
        name,
        age,
        gender,
        phone,
        email,
        bloodGroup,
        address,
        status: existingPatient?.status || "Active"
    };

    let success = false;

    if (editingId) {
        success = SmartCareStorage.patients.update(
            existingPatient.id,
            patientData
        );

        if (success) {
            showToast("Patient details updated successfully.");
        }
    } else {
        const newPatient = SmartCareStorage.patients.add(patientData);

        success = Boolean(newPatient);

        if (success) {
            showToast("New patient registered successfully.");
        }
    }

    if (!success) {
        showToast("Unable to save patient details.", "error");
        return;
    }

    closePatientModal();

    currentPage = 1;

    applyPatientFilters();

    updatePatientStatistics();

    // Refresh dashboard statistics if available.
    if (typeof window.renderDashboard === "function") {
        window.renderDashboard();
    }
}

    /* -------------------- 11. EDIT PATIENT -------------------- */

    function editPatient(id) {

        const patient = SmartCareStorage.patients.getById(id);

        if (!patient) {
            showToast("Patient record not found.", "error");
            return;
        }

        openPatientModal(patient);
    }

    /* -------------------- 12. DELETE PATIENT -------------------- */

    function deletePatient(id) {

        const patient = SmartCareStorage.patients.getById(id);

        if (!patient) {
            showToast("Patient record not found.", "error");
            return;
        }

        const confirmed = window.confirm(
            `Are you sure you want to delete ${patient.name}'s record?`
        );

        if (!confirmed) return;

        const success = SmartCareStorage.patients.delete(id);

        if (success) {

            showToast("Patient record deleted successfully.");

            applyPatientFilters();

            updatePatientStatistics();

        } else {

            showToast("Unable to delete patient record.", "error");
        }
    }

    /* -------------------- 13. VIEW PATIENT -------------------- */

    function viewPatient(id) {

        const patient = SmartCareStorage.patients.getById(id);

        if (!patient) {
            showToast("Patient record not found.", "error");
            return;
        }

        const details = [
            `Patient ID: ${patient.patientId || patient.id}`,
            `Name: ${patient.name}`,
            `Age: ${patient.age}`,
            `Gender: ${patient.gender}`,
            `Phone: ${patient.phone}`,
            `Email: ${patient.email}`,
            `Blood Group: ${patient.bloodGroup}`,
            `Address: ${patient.address}`
        ];

        window.alert(details.join("\n"));
    }

    /* -------------------- 14. TABLE ACTION HANDLER -------------------- */

    function handleTableActions(event) {

        const button = event.target.closest("[data-action]");

        if (!button) return;

        const action = button.dataset.action;
        const id = button.dataset.id;

        if (!id) return;

        switch (action) {

            case "view":
                viewPatient(id);
                break;

            case "edit":
                editPatient(id);
                break;

            case "delete":
                deletePatient(id);
                break;

        }
    }

    /* -------------------- 15. PAGINATION HANDLER -------------------- */

    function handlePagination(event) {

        const button = event.target.closest("[data-page]");

        if (!button || button.disabled) return;

        const page = Number(button.dataset.page);

        const totalPages = Math.ceil(
            filteredPatients.length / itemsPerPage
        );

        if (page < 1 || page > totalPages) return;

        currentPage = page;

        renderPatientTable();
    }

    /* -------------------- 16. EVENT LISTENERS -------------------- */

    function bindEvents() {

        addPatientBtn?.addEventListener("click", () => {
            openPatientModal();
        });

        patientForm?.addEventListener(
            "submit",
            handlePatientSubmit
        );

        patientSearch?.addEventListener("input", () => {
            applyPatientFilters();
        });

        patientGenderFilter?.addEventListener("change", () => {
            applyPatientFilters();
        });

        patientsTableBody?.addEventListener(
            "click",
            handleTableActions
        );

        patientPagination?.addEventListener(
            "click",
            handlePagination
        );

        /* Close when clicking outside the modal */

        patientModal?.addEventListener("click", event => {

            if (event.target === patientModal) {
                closePatientModal();
            }

        });

        /* Support common close button patterns */

        patientModal?.querySelectorAll(
            ".modal-close, [data-close-modal]"
        ).forEach(button => {

            button.addEventListener("click", closePatientModal);

        });

        /* Escape key closes the patient modal */

        document.addEventListener("keydown", event => {

            if (
                event.key === "Escape" &&
                patientModal?.classList.contains("active")
            ) {
                closePatientModal();
            }

        });
    }

    /* -------------------- 17. INITIALIZE MODULE -------------------- */

    function init() {

        if (!patientsTableBody) {
            console.warn("Patient table not found.");
            return;
        }

        bindEvents();

        applyPatientFilters();

        updatePatientStatistics();

        console.log("SmartCare Patient Module initialized.");
    }

    /* -------------------- 18. PUBLIC METHODS -------------------- */

    return {
        init,
        render: applyPatientFilters,
        openModal: openPatientModal,
        closeModal: closePatientModal,
        updateStatistics: updatePatientStatistics,
        getPatients
    };

})();

/* -------------------- GLOBAL INITIALIZATION -------------------- */

window.initPatients = () => PatientsModule.init();
window.renderPatients = () => PatientsModule.render();
window.openPatientModal = patient => PatientsModule.openModal(patient);
window.closePatientModal = () => PatientsModule.closeModal();

/* Initialize after the HTML has loaded */

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
        PatientsModule.init();
    });
} else {
    PatientsModule.init();
}
