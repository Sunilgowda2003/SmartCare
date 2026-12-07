
/* SMARTCARE - MEDICAL RECORDS MODULE */

const RecordsModule = (() => {
    "use strict";

    const $ = (id) => document.getElementById(id);

    let currentPage = 1;
    const itemsPerPage = 8;

    const elements = {
        table: $("recordsTableBody"),
        search: $("recordSearch"),
        departmentFilter: $("recordDepartmentFilter"),
        addButton: $("addRecordBtn"),
        modal: $("recordModal"),
        form: $("recordForm")
    };

    const escapeHTML = (value) => String(value ?? "").replace(
        /[&<>"']/g,
        (char) => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]
    );

    const notify = (message, type = "success") => {
        if (typeof window.showToast === "function") {
            window.showToast(message, type);
        } else if (typeof window.showNotification === "function") {
            window.showNotification(message, type);
        } else {
            console.log(message);
        }
    };

    const getRecords = () => SmartCareStorage.records.getAll();

    function init() {
        if (!elements.table || !elements.form) return;

        elements.addButton?.addEventListener("click", () => openModal());

        elements.search?.addEventListener("input", () => {
            currentPage = 1;
            render();
        });

        elements.departmentFilter?.addEventListener("change", () => {
            currentPage = 1;
            render();
        });

        elements.form.addEventListener("submit", handleSubmit);

        $("recordPatient")?.addEventListener("change", updatePatientDetails);
        $("recordDoctor")?.addEventListener("change", updateDoctorDetails);

       
elements.modal?.querySelectorAll(
    '.modal-close, [data-close="recordModal"], [data-close-modal]'
).forEach((button) => {
    button.addEventListener("click", (event) => {
        event.preventDefault();
        closeModal();
    });
});


        elements.modal?.addEventListener("click", (event) => {
            if (event.target === elements.modal) closeModal();
        });

        document.addEventListener("keydown", (event) => {
            if (
                event.key === "Escape" &&
                elements.modal?.classList.contains("active")
            ) {
                closeModal();
            }
        });

        render();
    }

    /* MEDICAL RECORDS STATISTICS*/

function updateStatistics() {

    const records = getRecords() || [];

    const today = SmartCareStorage.getCurrentDate();

    const total = records.length;

    const todayCount = records.filter(record =>
        record.date === today
    ).length;

    const diagnosisCount = records.filter(record =>
        String(record.diagnosis || "").trim() !== ""
    ).length;

    const recentCount = records.filter(record => {
        if (!record.date) return false;

        const recordDate = new Date(record.date + "T00:00:00");
        const currentDate = new Date(today + "T00:00:00");

        const difference =
            (currentDate - recordDate) / (1000 * 60 * 60 * 24);

        return difference >= 0 && difference < 7;
    }).length;

    // Match the actual HTML IDs
    const statistics = {
        recordTotalCount: total,
        todayRecords: todayCount,
        diagnosisCount: diagnosisCount,
        recentRecords: recentCount
    };

    Object.entries(statistics).forEach(([id, value]) => {
        const element = $(id);

        if (element) {
            element.textContent = value;
        } else {
            console.warn(`Statistics element not found: ${id}`);
        }
    });

    console.log("Medical Records Statistics:", statistics);
}

    function render() {

    // Always refresh statistics
    updateStatistics();

    const searchTerm =
        elements.search?.value.trim().toLowerCase() || "";
        const department = elements.departmentFilter?.value || "";

        let records = getRecords().filter((record) => {
            const searchable = [
                record.recordId,
                record.patientName,
                record.doctorName,
                record.department,
                record.diagnosis,
                record.treatment
            ].join(" ").toLowerCase();

            return (
                searchable.includes(searchTerm) &&
                (!department || record.department === department)
            );
        });

        records.sort((a, b) => {
            return String(b.date || "").localeCompare(String(a.date || ""));
        });

        const totalPages = Math.max(
            1,
            Math.ceil(records.length / itemsPerPage)
        );

        currentPage = Math.min(currentPage, totalPages);

        const start = (currentPage - 1) * itemsPerPage;
        const visibleRecords = records.slice(start, start + itemsPerPage);

        if (!visibleRecords.length) {
            elements.table.innerHTML = `
                <tr>
                    <td colspan="6" class="empty-state">
                        <div class="empty-state-content">
                            <span>No medical records found</span>
                            <p>Add a medical record or change your search filters.</p>
                        </div>
                    </td>
                </tr>
            `;
        } else {
            elements.table.innerHTML = visibleRecords.map((record) => `
                <tr>
                    <td>
<strong>${escapeHTML(record.recordId || record.id || "—")}</strong>
                    </td>
                    <td>
                        <div class="table-user">
                            <div class="user-avatar">
                                ${escapeHTML(getInitials(record.patientName))}
                            </div>
                            <div>
                                <strong>${escapeHTML(record.patientName)}</strong>
                                <small>${escapeHTML(record.patientId || "")}</small>
                            </div>
                        </div>
                    </td>
                    <td>${escapeHTML(record.doctorName)}</td>
                    <td>
                        <div>
                            <strong>${escapeHTML(record.diagnosis)}</strong>
                            <small>${escapeHTML(record.treatment || "Treatment not specified")}</small>
                        </div>
                    </td>
                    <td>${escapeHTML(formatDate(record.date))}</td>
                    <td>
                        <div class="table-actions">
                            <button class="action-btn" title="View record"
                                onclick="viewMedicalRecord('${escapeHTML(record.id)}')">
                                <i class="fas fa-eye"></i>
                            </button>
                            <button class="action-btn" title="Edit record"
                                onclick="openRecordModal('${escapeHTML(record.id)}')">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="action-btn delete-btn" title="Delete record"
                                onclick="deleteMedicalRecord('${escapeHTML(record.id)}')">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `).join("");
        }

        renderPagination(records.length, totalPages);
    }

    function getInitials(name = "") {
        return name.trim().split(/\s+/)
            .slice(0, 2)
            .map((part) => part.charAt(0).toUpperCase())
            .join("");
    }

    function formatDate(date) {
        if (!date) return "—";

        const parsed = new Date(`${date}T00:00:00`);

        if (Number.isNaN(parsed.getTime())) return date;

        return parsed.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    }

    function renderPagination(total, totalPages) {
        const container = $("recordPagination");
        if (!container) return;

        if (total <= itemsPerPage) {
            container.innerHTML = "";
            return;
        }

        container.innerHTML = `
            <span class="pagination-info">
                Showing ${(currentPage - 1) * itemsPerPage + 1}–
                ${Math.min(currentPage * itemsPerPage, total)} of ${total}
            </span>
            <div class="pagination-buttons">
                <button class="pagination-btn"
                    ${currentPage === 1 ? "disabled" : ""}
                    data-page="${currentPage - 1}">
                    <i class="fas fa-chevron-left"></i>
                </button>
                <span class="pagination-current">
                    ${currentPage} / ${totalPages}
                </span>
                <button class="pagination-btn"
                    ${currentPage === totalPages ? "disabled" : ""}
                    data-page="${currentPage + 1}">
                    <i class="fas fa-chevron-right"></i>
                </button>
            </div>
        `;

        container.querySelectorAll("[data-page]").forEach((button) => {
            button.addEventListener("click", () => {
                currentPage = Number(button.dataset.page);
                render();
            });
        });
    }

    function populateDropdowns() {
        const patientSelect = $("recordPatient");
        const doctorSelect = $("recordDoctor");

        const selectedPatient = patientSelect?.value || "";
        const selectedDoctor = doctorSelect?.value || "";

        if (patientSelect) {
            const patients = SmartCareStorage.patients.getAll();

            patientSelect.innerHTML = `
                <option value="">Select patient</option>
                ${patients.map((patient) => `
                    <option value="${escapeHTML(patient.id)}">
                        ${escapeHTML(patient.name)} (${escapeHTML(patient.patientId)})
                    </option>
                `).join("")}
            `;

            patientSelect.value = selectedPatient;
        }

        if (doctorSelect) {
            const doctors = SmartCareStorage.doctors.getAll();

            doctorSelect.innerHTML = `
                <option value="">Select doctor</option>
                ${doctors.map((doctor) => `
                    <option value="${escapeHTML(doctor.id)}">
                        ${escapeHTML(doctor.name)} - ${escapeHTML(doctor.department)}
                    </option>
                `).join("")}
            `;

            doctorSelect.value = selectedDoctor;
        }
    }

    function updatePatientDetails() {
        const patientId = $("recordPatient")?.value;
        const patient = SmartCareStorage.patients.getById(patientId);

        const field = $("recordPatientName");
        if (field) field.value = patient?.name || "";
    }

    function updateDoctorDetails() {
        const doctorId = $("recordDoctor")?.value;
        const doctor = SmartCareStorage.doctors.getById(doctorId);

        const departmentField = $("recordDepartment");

        if (departmentField) {
            departmentField.value = doctor?.department || "";
        }
    }

    function openModal(id = null) {
        if (!elements.modal || !elements.form) return;

        elements.form.reset();
        populateDropdowns();

        const hiddenId = $("recordId");
        if (hiddenId) hiddenId.value = "";

        const title = $("recordModalTitle");

        if (id) {
            const record = SmartCareStorage.records.getById(id);
            if (!record) return;

            if (title) title.textContent = "Edit Medical Record";

            const fields = {
                recordPatient: record.patientId,
                recordDoctor: record.doctorId,
                recordDiagnosis: record.diagnosis,
                recordTreatment: record.treatment,
                recordDate: record.date,
                recordNotes: record.notes
            };

            Object.entries(fields).forEach(([field, value]) => {
                const input = $(field);
                if (input) input.value = value ?? "";
            });

            if (hiddenId) hiddenId.value = record.id;

            updatePatientDetails();
            updateDoctorDetails();
        } else {
            if (title) title.textContent = "Add Medical Record";

            const dateField = $("recordDate");
            if (dateField) {
                dateField.value = SmartCareStorage.getCurrentDate();
            }
        }

        elements.modal.classList.add("active", "show");
    }

    function closeModal() {
        elements.modal?.classList.remove("active", "show");
    }

    
function handleSubmit(event) {
    event.preventDefault();

    const patientId = $("recordPatient")?.value || "";
    const doctorId = $("recordDoctor")?.value || "";

    const patient = SmartCareStorage.patients.getById(patientId);
    const doctor = SmartCareStorage.doctors.getById(doctorId);

    // Validate patient and doctor
    if (!patient || !doctor) {
        notify("Please select a valid patient and doctor.", "error");
        return;
    }

    const id = $("recordId")?.value;

const existingRecord = id
    ? SmartCareStorage.records.getById(id)
    : null;

const record = {
    recordId: existingRecord?.recordId ||
        SmartCareStorage.generateId("REC"),

    patientId,
    patientName: patient.name,
    doctorId,
    doctorName: doctor.name,
    department: doctor.department,
    diagnosis: $("recordDiagnosis")?.value.trim() || "",
    treatment: $("recordTreatment")?.value.trim() || "",
    date: $("recordDate")?.value || "",
    notes: $("recordNotes")?.value.trim() || ""
};
    // Required fields only
    if (!record.diagnosis || !record.date) {
        notify("Please complete all required medical record fields.", "error");
        return;
    }

    // Prevent future dates
    const today = SmartCareStorage.getCurrentDate();

    if (record.date > today) {
        notify("Medical record date cannot be in the future.", "error");
        return;
    }


    try {
        if (id) {
            SmartCareStorage.records.update(id, record);
            notify("Medical record updated successfully.");
        } else {
            SmartCareStorage.records.add(record);
            notify("Medical record created successfully.");
        }

        closeModal();
        render();

    } catch (error) {
        console.error("Medical record save error:", error);
        notify("Unable to save medical record. Please try again.", "error");
    }
}


    function viewMedicalRecord(id) {
        const record = SmartCareStorage.records.getById(id);
        if (!record) return;

        window.alert([
            `Record ID: ${record.recordId || record.id || "—"}`,
            `Patient: ${record.patientName}`,
            `Doctor: ${record.doctorName}`,
            `Department: ${record.department}`,
            `Diagnosis: ${record.diagnosis}`,
            `Treatment: ${record.treatment}`,
            `Date: ${formatDate(record.date)}`,
            `Notes: ${record.notes || "None"}`
        ].join("\n"));
    }

    function deleteMedicalRecord(id) {
        const record = SmartCareStorage.records.getById(id);
        if (!record) return;

        if (!window.confirm(
            `Delete the medical record for ${record.patientName}?`
        )) {
            return;
        }

        SmartCareStorage.records.delete(id);

        notify("Medical record deleted successfully.");
        render();
    }

    return {
        init,
        render,
        openModal,
        closeModal,
        viewMedicalRecord,
        deleteMedicalRecord,
        getRecords
    };
})();

/* GLOBAL FUNCTIONS */

window.initRecords = () => RecordsModule.init();
window.renderRecords = () => RecordsModule.render();
window.openRecordModal = (id) => RecordsModule.openModal(id);
window.closeRecordModal = () => RecordsModule.closeModal();
window.viewMedicalRecord = (id) => RecordsModule.viewMedicalRecord(id);
window.deleteMedicalRecord = (id) => RecordsModule.deleteMedicalRecord(id);
