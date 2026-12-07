
/* SMARTCARE - APPOINTMENTS MODULE*/

const AppointmentsModule = (() => {
    "use strict";

    const $ = id => document.getElementById(id);

    let currentPage = 1;
    const itemsPerPage = 8;
    let initialized = false;

    const elements = {
        table: $("appointmentsTableBody"),
        search: $("appointmentSearch"),
        statusFilter: $("appointmentStatusFilter"),
        dateFilter: $("appointmentDateFilter"),
        addButton: $("addAppointmentBtn"),
        modal: $("appointmentModal"),
        form: $("appointmentForm")
    };

    const escapeHTML = value => String(value ?? "").replace(
        /[&<>"']/g,
        char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]
    );

    function notify(message, type = "success") {
        if (typeof window.showToast === "function") {
            window.showToast(message, type);
        } else {
            console.log(message);
        }
    }

    function getAppointments() {
        return SmartCareStorage.appointments.getAll() || [];
    }

    function init() {
        if (!elements.table || !elements.form || initialized) return;

        initialized = true;

        elements.addButton?.addEventListener("click", () => openModal());

        elements.search?.addEventListener("input", () => {
            currentPage = 1;
            render();
        });

        elements.statusFilter?.addEventListener("change", () => {
            currentPage = 1;
            render();
        });

        elements.dateFilter?.addEventListener("change", () => {
            currentPage = 1;
            render();
        });

        elements.form.addEventListener("submit", handleSubmit);

        $("appointmentPatient")?.addEventListener(
            "change", updatePatientDetails
        );

        $("appointmentDoctor")?.addEventListener(
            "change", updateDoctorDetails
        );

        // Match the actual index.html close attributes.
        elements.modal?.querySelectorAll(
            '.modal-close, [data-close="appointmentModal"], [data-close-modal]'
        ).forEach(button => {
            button.addEventListener("click", closeModal);
        });

        elements.modal?.addEventListener("click", event => {
            if (event.target === elements.modal) closeModal();
        });

        document.addEventListener("keydown", event => {
            if (
                event.key === "Escape" &&
                elements.modal?.classList.contains("active")
            ) {
                closeModal();
            }
        });

        render();
    }


function updateAppointmentStatistics() {
    const appointments = getAppointments();

    const total = appointments.length;
    const confirmed = appointments.filter(
        item => item.status === "Confirmed"
    ).length;
    const pending = appointments.filter(
    item =>
        ["pending", "scheduled"].includes(
            String(item.status || "").toLowerCase()
        )
).length;
    const cancelled = appointments.filter(
        item => item.status === "Cancelled"
    ).length;

    if ($("appointmentTotalCount")) {
        $("appointmentTotalCount").textContent = total;
    }

    if ($("confirmedAppointments")) {
        $("confirmedAppointments").textContent = confirmed;
    }

    if ($("pendingAppointmentCount")) {
        $("pendingAppointmentCount").textContent = pending;
    }

    if ($("cancelledAppointments")) {
        $("cancelledAppointments").textContent = cancelled;
    }

    if ($("appointmentResultsCount")) {
        $("appointmentResultsCount").textContent =
            `Showing ${total} appointments`;
    }
}


    /* TABLE RENDERING*/

    function render() {

    // Update appointment statistics
    updateAppointmentStatistics();

    if (!elements.table) return;

        const searchTerm =
            elements.search?.value.trim().toLowerCase() || "";

        const selectedStatus =
            elements.statusFilter?.value || "";

        const selectedDate =
            elements.dateFilter?.value || "";

        let appointments = getAppointments().filter(appointment => {
            const searchable = [
                appointment.appointmentId,
                appointment.patientName,
                appointment.patientId,
                appointment.doctorName,
                appointment.department,
                appointment.status
            ].join(" ").toLowerCase();

            return (
                searchable.includes(searchTerm) &&
                (!selectedStatus || appointment.status === selectedStatus) &&
                (!selectedDate || appointment.date === selectedDate)
            );
        });

        appointments.sort((a, b) =>
            `${b.date || ""} ${b.time || ""}`.localeCompare(
                `${a.date || ""} ${a.time || ""}`
            )
        );

        const totalPages = Math.max(
            1,
            Math.ceil(appointments.length / itemsPerPage)
        );

        currentPage = Math.min(currentPage, totalPages);

        const start = (currentPage - 1) * itemsPerPage;

        const visibleAppointments = appointments.slice(
            start,
            start + itemsPerPage
        );

        if (visibleAppointments.length === 0) {
            elements.table.innerHTML = `
                <tr>
                    <td colspan="8" class="empty-table">
                        <div class="empty-state-content">
                            <strong>No appointments found</strong>
                            <p>Try changing your filters or schedule a new appointment.</p>
                        </div>
                    </td>
                </tr>
            `;
        } else {
            elements.table.innerHTML = visibleAppointments.map(appointment => `
                <tr>
                    <td>
                      <strong>${escapeHTML(
    appointment.appointmentId || appointment.id || "—"
)}</strong>
                    </td>

                    <td>
                        <div class="table-user">
                            <div class="user-avatar">
                                ${escapeHTML(getInitials(appointment.patientName))}
                            </div>
                            <div>
                                <strong>${escapeHTML(appointment.patientName)}</strong>
                                <small>${escapeHTML(appointment.patientId || "")}</small>
                            </div>
                        </div>
                    </td>

                    <td>${escapeHTML(appointment.doctorName || "—")}</td>

                    <td>${escapeHTML(appointment.department || "—")}</td>

                    <td>${escapeHTML(formatDate(appointment.date))}</td>

                    <td>${escapeHTML(formatTime(appointment.time))}</td>

                    <td>
                        <span class="status-badge ${getStatusClass(appointment.status)}">
                            ${escapeHTML(appointment.status || "Pending")}
                        </span>
                    </td>

                    <td>
                        <div class="table-actions">
                            <button type="button"
                                class="action-btn"
                                title="View appointment"
                                onclick="viewAppointment('${escapeHTML(appointment.id)}')">
                                <i class="fas fa-eye"></i>
                            </button>

                            <button type="button"
                                class="action-btn"
                                title="Edit appointment"
                                onclick="openAppointmentModal('${escapeHTML(appointment.id)}')">
                                <i class="fas fa-edit"></i>
                            </button>

                            <button type="button"
                                class="action-btn delete-btn"
                                title="Cancel appointment"
                                onclick="cancelAppointment('${escapeHTML(appointment.id)}')">
                                <i class="fas fa-times"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `).join("");
        }

        renderPagination(appointments.length, totalPages);
    }

    function getInitials(name = "") {
        return String(name).trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(part => part.charAt(0).toUpperCase())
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

    function formatTime(time) {
        if (!time) return "—";

        const [hours, minutes] = time.split(":").map(Number);
        const date = new Date();

        date.setHours(hours, minutes, 0, 0);

        return date.toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true
        });
    }

    function getStatusClass(status) {
        const classes = {
            Scheduled: "status-pending",
            Pending: "status-pending",
            Confirmed: "status-active",
            Completed: "status-completed",
            Cancelled: "status-inactive"
        };

        return classes[status] || "status-pending";
    }

    /*PAGINATION */

    function renderPagination(total, totalPages) {
        const container = $("appointmentPagination");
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
                <button type="button"
                    class="pagination-btn"
                    ${currentPage === 1 ? "disabled" : ""}
                    data-page="${currentPage - 1}">
                    <i class="fas fa-chevron-left"></i>
                </button>

                <span class="pagination-current">
                    ${currentPage} / ${totalPages}
                </span>

                <button type="button"
                    class="pagination-btn"
                    ${currentPage === totalPages ? "disabled" : ""}
                    data-page="${currentPage + 1}">
                    <i class="fas fa-chevron-right"></i>
                </button>
            </div>
        `;

        container.querySelectorAll("[data-page]").forEach(button => {
            button.addEventListener("click", () => {
                currentPage = Number(button.dataset.page);
                render();
            });
        });
    }

    /*  DROPDOWNS */

    function populateDropdowns() {
        const patientSelect = $("appointmentPatient");
        const doctorSelect = $("appointmentDoctor");

        const selectedPatient = patientSelect?.value || "";
        const selectedDoctor = doctorSelect?.value || "";

        if (patientSelect) {
            const patients = SmartCareStorage.patients.getAll();

            patientSelect.innerHTML = `
                <option value="">Select Patient</option>
                ${patients.map(patient => `
                    <option value="${escapeHTML(patient.id)}">
                        ${escapeHTML(patient.name)}
                        (${escapeHTML(patient.patientId || "")})
                    </option>
                `).join("")}
            `;

            patientSelect.value = selectedPatient;
        }

        if (doctorSelect) {
            const doctors = SmartCareStorage.doctors.getAll().filter(doctor => {
                const available = (
                    doctor.availability || "Available"
                ).toLowerCase();

                return doctor.status !== "Inactive" &&
                    available !== "unavailable" &&
                    available !== "on leave";
            });

            doctorSelect.innerHTML = `
                <option value="">Select Doctor</option>
                ${doctors.map(doctor => `
                    <option value="${escapeHTML(doctor.id)}">
                        ${escapeHTML(doctor.name)}
                        - ${escapeHTML(doctor.specialization || doctor.department || "")}
                    </option>
                `).join("")}
            `;

            doctorSelect.value = selectedDoctor;
        }
    }

    function updatePatientDetails() {
        const patientId = $("appointmentPatient")?.value;
        const patient = SmartCareStorage.patients.getById(patientId);

        const nameField = $("appointmentPatientName");

        if (nameField) {
            nameField.value = patient?.name || "";
        }
    }

    function updateDoctorDetails() {
        const doctorId = $("appointmentDoctor")?.value;
        const doctor = SmartCareStorage.doctors.getById(doctorId);

        const departmentField = $("appointmentDepartment");

        if (departmentField) {
            departmentField.value =
                doctor?.department ||
                doctor?.specialization ||
                "";
        }
    }

    /*  OPEN / EDIT MODAL */

    function openModal(id = null) {
        if (!elements.modal || !elements.form) return;

        elements.form.reset();
        populateDropdowns();

        const hiddenId = $("appointmentId");
        if (hiddenId) hiddenId.value = "";

        const title = $("appointmentModalTitle");

        const dateField = $("appointmentDate");

        if (dateField) {
            dateField.min = SmartCareStorage.getCurrentDate();
        }

        if (id) {
            const appointment =
                SmartCareStorage.appointments.getById(id);

            if (!appointment) {
                notify("Appointment not found.", "error");
                return;
            }

            if (title) title.textContent = "Edit Appointment";

            if (hiddenId) hiddenId.value = appointment.id;

            setValue("appointmentPatient", appointment.patientId);
            setValue("appointmentDoctor", appointment.doctorId);
            setValue("appointmentDate", appointment.date);
            setValue("appointmentTime", appointment.time);
            setValue("appointmentStatus", appointment.status);
            setValue("appointmentReason", appointment.notes);

            updatePatientDetails();
            updateDoctorDetails();

        } else {
            if (title) title.textContent = "Book Appointment";

            setValue(
                "appointmentDate",
                SmartCareStorage.getCurrentDate()
            );

            setValue("appointmentStatus", "Pending");
        }

        elements.modal.classList.add("active", "show");
    }

    function setValue(id, value) {
        const element = $(id);

        if (element && value !== undefined && value !== null) {
            element.value = value;
        }
    }

    function closeModal() {
        elements.modal?.classList.remove("active", "show");
    }

    /* SAVE / UPDATE APPOINTMENT */

    function handleSubmit(event) {
        event.preventDefault();

        const id = $("appointmentId")?.value || "";

        const patientId = $("appointmentPatient")?.value || "";
        const doctorId = $("appointmentDoctor")?.value || "";

        const patient = SmartCareStorage.patients.getById(patientId);
        const doctor = SmartCareStorage.doctors.getById(doctorId);

        if (!patient || !doctor) {
            notify("Please select a valid patient and doctor.", "error");
            return;
        }

        const existingAppointment = id
    ? SmartCareStorage.appointments.getById(id)
    : null;

const appointment = {
    appointmentId: existingAppointment?.appointmentId ||
        SmartCareStorage.generateId("APT"),

    patientId,
    patientName: patient.name,
    doctorId,
    doctorName: doctor.name,
    department:
        doctor.department ||
        doctor.specialization ||
        $("appointmentDepartment")?.value ||
        "",
    date: $("appointmentDate")?.value || "",
    time: $("appointmentTime")?.value || "",
    type: "Consultation",
    status: $("appointmentStatus")?.value || "Pending",
    notes: $("appointmentReason")?.value.trim() || ""
};

if (!appointment.date || !appointment.time) {
    notify("Please select an appointment date and time.", "error");
    return;
}

const today = SmartCareStorage.getCurrentDate();
        // Permit editing an existing historical appointment
        // without forcing the user to change its original date.
        const dateChanged = !existingAppointment ||
            appointment.date !== existingAppointment.date;

        if (
            appointment.date < today &&
            dateChanged &&
            appointment.status !== "Completed"
        ) {
            notify("Please select today or a future date.", "error");
            return;
        }

        const conflictingAppointment = getAppointments().find(item =>
            String(item.id) !== String(id) &&
            String(item.doctorId) === String(doctorId) &&
            item.date === appointment.date &&
            item.time === appointment.time &&
            !["Cancelled", "Completed"].includes(item.status)
        );

        if (conflictingAppointment) {
            notify(
                "This doctor already has an appointment at that time.",
                "error"
            );
            return;
        }

        try {
            if (id) {
                SmartCareStorage.appointments.update(id, appointment);
                notify("Appointment updated successfully.");
            } else {
                SmartCareStorage.appointments.add(appointment);
                notify("Appointment scheduled successfully.");
            }

            closeModal();
            currentPage = 1;
            render();

            window.renderDashboard?.();

        } catch (error) {
            console.error("Appointment save error:", error);
            notify("Unable to save appointment. Please try again.", "error");
        }
    }

    /* CANCEL APPOINTMENT */

    function cancelAppointment(id) {
        const appointment =
            SmartCareStorage.appointments.getById(id);

        if (!appointment) return;

        if (appointment.status === "Completed") {
            notify("Completed appointments cannot be cancelled.", "error");
            return;
        }

        if (appointment.status === "Cancelled") {
            notify("This appointment is already cancelled.", "error");
            return;
        }

        if (!window.confirm(
            `Cancel the appointment for ${appointment.patientName}?`
        )) {
            return;
        }

        SmartCareStorage.appointments.update(id, {
            status: "Cancelled"
        });

        notify("Appointment cancelled successfully.");

        render();
        window.renderDashboard?.();
    }

    /* VIEW APPOINTMENT */

    function viewAppointment(id) {
        const appointment =
            SmartCareStorage.appointments.getById(id);

        if (!appointment) return;

        window.alert([
            `Appointment ID: ${appointment.appointmentId || appointment.id}`,
            `Patient: ${appointment.patientName}`,
            `Doctor: ${appointment.doctorName}`,
            `Department: ${appointment.department}`,
            `Date: ${formatDate(appointment.date)}`,
            `Time: ${formatTime(appointment.time)}`,
            `Status: ${appointment.status}`,
            `Reason: ${appointment.notes || "Not provided"}`
        ].join("\n"));
    }

    return {
        init,
        render,
        openModal,
        closeModal,
        cancelAppointment,
        viewAppointment,
        getAppointments
    };
})();

/* GLOBAL FUNCTIONS */

window.initAppointments = () => AppointmentsModule.init();
window.renderAppointments = () => AppointmentsModule.render();
window.openAppointmentModal = id => AppointmentsModule.openModal(id);
window.closeAppointmentModal = () => AppointmentsModule.closeModal();
window.cancelAppointment = id => AppointmentsModule.cancelAppointment(id);
window.viewAppointment = id => AppointmentsModule.viewAppointment(id);
