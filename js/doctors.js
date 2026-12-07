
/* SMARTCARE - DOCTOR MANAGEMENT*/

const DoctorsModule = (() => {
    "use strict";

    const $ = id => document.getElementById(id);

    let currentPage = 1;
    const itemsPerPage = 8;
    let initialized = false;

    const elements = {
        table: $("doctorsTableBody"),
        search: $("doctorSearch"),
        filter: $("doctorDepartmentFilter"),
        addButton: $("addDoctorBtn"),
        modal: $("doctorModal"),
        form: $("doctorForm")
    };

    const field = id => $(id)?.value?.trim() || "";

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);
    }

    function notify(message, type = "success") {
        if (typeof window.showToast === "function") {
            window.showToast(message, type);
        } else if (typeof window.showNotification === "function") {
            window.showNotification(message, type);
        } else {
            console.log(message);
        }
    }

    function getDoctors() {
        return SmartCareStorage.doctors.getAll() || [];
    }

    function getDoctorById(id) {
        return SmartCareStorage.doctors.getById(id);
    }

    function init() {
        if (!elements.table || !elements.form || initialized) return;

        initialized = true;

        elements.addButton?.addEventListener("click", () => openModal());

        elements.search?.addEventListener("input", () => {
            currentPage = 1;
            render();
        });

        elements.filter?.addEventListener("change", () => {
            currentPage = 1;
            render();
        });

        elements.form.addEventListener("submit", handleSubmit);

        // Support both close buttons in the actual HTML.
        elements.modal?.querySelectorAll(
            '.modal-close, [data-close="doctorModal"]'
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

    /* RENDER DOCTOR TABLE */

    function render() {
        if (!elements.table) return;

        const searchTerm =
            elements.search?.value.trim().toLowerCase() || "";

        const selectedSpecialization =
            elements.filter?.value || "";

        let doctors = getDoctors().filter(doctor => {
            const searchable = [
                doctor.id,
                doctor.doctorId,
                doctor.name,
                doctor.email,
                doctor.phone,
                doctor.department,
                doctor.specialization,
                doctor.availability
            ].join(" ").toLowerCase();

            const matchesSearch = searchable.includes(searchTerm);

            const specialization =
                doctor.specialization || doctor.department || "";

            const matchesFilter =
                !selectedSpecialization ||
                specialization === selectedSpecialization;

            return matchesSearch && matchesFilter;
        });

        const totalPages = Math.max(
            1,
            Math.ceil(doctors.length / itemsPerPage)
        );

        currentPage = Math.min(currentPage, totalPages);

        const start = (currentPage - 1) * itemsPerPage;
        const visibleDoctors = doctors.slice(
            start,
            start + itemsPerPage
        );

        if (visibleDoctors.length === 0) {
            elements.table.innerHTML = `
                <tr>
                    <td colspan="7" class="empty-table">
                        No doctors found. Add a doctor to get started.
                    </td>
                </tr>
            `;
        } else {
            elements.table.innerHTML = visibleDoctors.map(doctor => {
                const availability =
                    doctor.availability ||
                    (doctor.status === "Inactive"
                        ? "Unavailable"
                        : "Available");

                const doctorCode =
                    doctor.doctorId || doctor.id || "N/A";

                let statusClass = "status-active";

                if (
                    availability.toLowerCase() === "on leave" ||
                    availability.toLowerCase() === "unavailable"
                ) {
                    statusClass = "status-inactive";
                }

                return `
                    <tr>
                        <td>
                            <strong>${escapeHTML(doctorCode)}</strong>
                        </td>

                        <td>
                            <div class="table-user">
                                <div class="user-avatar doctor-avatar">
                                    ${escapeHTML(getInitials(doctor.name))}
                                </div>

                                <div>
                                    <strong>${escapeHTML(doctor.name)}</strong>
                                    <small>
                                        ${escapeHTML(
                                            doctor.email || "Medical Professional"
                                        )}
                                    </small>
                                </div>
                            </div>
                        </td>

                        <td>
                            ${escapeHTML(
                                doctor.specialization || doctor.department || "—"
                            )}
                        </td>

                        <td>${escapeHTML(doctor.experience)} years</td>

                        <td>${escapeHTML(doctor.phone)}</td>

                        <td>
                            <span class="status-badge ${statusClass}">
                                ${escapeHTML(availability)}
                            </span>
                        </td>

                        <td>
                            <div class="table-actions">

                                <button class="action-btn"
                                    type="button"
                                    title="View doctor"
                                    onclick="viewDoctor('${escapeHTML(doctor.id)}')">
                                    <i class="fas fa-eye"></i>
                                </button>

                                <button class="action-btn"
                                    type="button"
                                    title="Edit doctor"
                                    onclick="openDoctorModal('${escapeHTML(doctor.id)}')">
                                    <i class="fas fa-edit"></i>
                                </button>

                                <button class="action-btn delete-btn"
                                    type="button"
                                    title="Delete doctor"
                                    onclick="deleteDoctor('${escapeHTML(doctor.id)}')">
                                    <i class="fas fa-trash"></i>
                                </button>

                            </div>
                        </td>
                    </tr>
                `;
            }).join("");
        }

        renderPagination(doctors.length, totalPages);
        updateStatistics();
    }

    function getInitials(name = "") {
        return String(name).trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(part => part.charAt(0).toUpperCase())
            .join("");
    }

    /*  PAGINATION */

    function renderPagination(total, totalPages) {
        const container = $("doctorPagination");
        const resultCount = $("doctorResultsCount");

        if (resultCount) {
            resultCount.textContent =
                `Showing ${total === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1}–` +
                `${Math.min(currentPage * itemsPerPage, total)} of ${total} doctors`;
        }

        if (!container) return;

        if (total <= itemsPerPage) {
            container.innerHTML = "";
            return;
        }

        container.innerHTML = `
            <button class="pagination-btn"
                type="button"
                ${currentPage === 1 ? "disabled" : ""}
                data-page="${currentPage - 1}">
                <i class="fas fa-chevron-left"></i>
            </button>

            <span class="pagination-current">
                ${currentPage} / ${totalPages}
            </span>

            <button class="pagination-btn"
                type="button"
                ${currentPage === totalPages ? "disabled" : ""}
                data-page="${currentPage + 1}">
                <i class="fas fa-chevron-right"></i>
            </button>
        `;

        container.querySelectorAll("[data-page]").forEach(button => {
            button.addEventListener("click", () => {
                currentPage = Number(button.dataset.page);
                render();
            });
        });
    }

    /*  DOCTOR STATISTICS*/

    function updateStatistics() {
        const doctors = getDoctors();

        const total = doctors.length;

        const available = doctors.filter(doctor => {
            const value = (
                doctor.availability ||
                (doctor.status === "Inactive"
                    ? "Unavailable"
                    : "Available")
            ).toLowerCase();

            return value === "available";
        }).length;

        const onLeave = doctors.filter(doctor =>
            (doctor.availability || "").toLowerCase() === "on leave"
        ).length;

        const specializations = new Set(
            doctors.map(doctor =>
                doctor.specialization || doctor.department
            ).filter(Boolean)
        ).size;

        // These IDs match the actual index.html.
        if ($("doctorTotalCount")) {
            $("doctorTotalCount").textContent = total;
        }

        if ($("availableDoctors")) {
            $("availableDoctors").textContent = available;
        }

        if ($("specializationCount")) {
            $("specializationCount").textContent = specializations;
        }

        if ($("doctorsOnLeave")) {
            $("doctorsOnLeave").textContent = onLeave;
        }

        // Update sidebar count if a doctor count is added later.
        if ($("doctorNavCount")) {
            $("doctorNavCount").textContent = total;
        }
    }

    /* OPEN / EDIT DOCTOR MODAL */

    function openModal(id = null) {
        if (!elements.modal || !elements.form) return;

        elements.form.reset();

        $("doctorId").value = "";

        const title = $("doctorModalTitle");

        if (id) {
            const doctor = getDoctorById(id);
            if (!doctor) return;

            title.textContent = "Edit Doctor";

            $("doctorId").value = doctor.id || "";
            $("doctorName").value = doctor.name || "";
            $("doctorSpecialization").value =
                doctor.specialization || doctor.department || "";
            $("doctorExperience").value = doctor.experience ?? "";
            $("doctorPhone").value = doctor.phone || "";
            $("doctorEmail").value = doctor.email || "";
            $("doctorAvailability").value =
                doctor.availability ||
                (doctor.status === "Inactive"
                    ? "Unavailable"
                    : "Available");
        } else {
            title.textContent = "Add New Doctor";
            $("doctorAvailability").value = "Available";
        }

        elements.modal.classList.add("active", "show");
    }

    function closeModal() {
        elements.modal?.classList.remove("active", "show");
    }

    /* ADD / UPDATE DOCTOR */

    function handleSubmit(event) {
        event.preventDefault();

        const name = field("doctorName");
        const specialization = field("doctorSpecialization");
        const experienceValue = field("doctorExperience");
        const phone = field("doctorPhone");
        const email = field("doctorEmail").toLowerCase();
        const availability =
            field("doctorAvailability") || "Available";

        const experience = Number(experienceValue);
        const id = field("doctorId");

        if (!name || !specialization || !experienceValue || !phone) {
            notify("Please complete all required fields.", "error");
            return;
        }

        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            notify("Please enter a valid email address.", "error");
            return;
        }

        if (!/^\d{10}$/.test(phone)) {
            notify("Enter a valid 10-digit phone number.", "error");
            return;
        }

        if (
            !Number.isFinite(experience) ||
            experience < 0 ||
            experience > 70
        ) {
            notify("Enter experience between 0 and 70 years.", "error");
            return;
        }

        const duplicate = getDoctors().find(doctor =>
            email &&
            (doctor.email || "").toLowerCase() === email &&
            String(doctor.id) !== String(id)
        );

        if (duplicate) {
            notify("A doctor with this email already exists.", "error");
            return;
        }

        const doctorData = {
            name,
            email,
            phone,
            department: specialization,
            specialization,
            experience,
            qualification: "",
            availability,
            status: availability === "Unavailable" ? "Inactive" : "Active"
        };

        try {
            if (id) {
                SmartCareStorage.doctors.update(id, doctorData);
                notify("Doctor details updated successfully.");
            } else {
                SmartCareStorage.doctors.add(doctorData);
                notify("Doctor registered successfully.");
            }

            closeModal();
            currentPage = 1;
            render();

            if (typeof window.renderDashboard === "function") {
                window.renderDashboard();
            }

        } catch (error) {
            console.error("Doctor save error:", error);
            notify("Unable to save doctor. Check the console.", "error");
        }
    }

    /*  DELETE DOCTOR*/

    function deleteDoctor(id) {
        const doctor = getDoctorById(id);
        if (!doctor) return;

        const hasAppointments = SmartCareStorage.appointments
            .getAll()
            .some(appointment =>
                String(appointment.doctorId) === String(id)
            );

        if (hasAppointments) {
            notify(
                "This doctor has linked appointments. Remove or update those appointments first.",
                "error"
            );
            return;
        }

        if (!window.confirm(
            `Are you sure you want to delete Dr. ${doctor.name}?`
        )) {
            return;
        }

        SmartCareStorage.doctors.delete(id);

        notify("Doctor deleted successfully.");

        render();

        if (typeof window.renderDashboard === "function") {
            window.renderDashboard();
        }
    }

    /*  VIEW DOCTOR */

    function viewDoctor(id) {
        const doctor = getDoctorById(id);
        if (!doctor) return;

        const details = [
            `Doctor: ${doctor.name}`,
            `Specialization: ${doctor.specialization || doctor.department}`,
            `Experience: ${doctor.experience} years`,
            `Phone: ${doctor.phone}`,
            `Email: ${doctor.email || "Not provided"}`,
            `Availability: ${doctor.availability || "Available"}`
        ].join("\n");

        window.alert(details);
    }

    return {
        init,
        render,
        openModal,
        closeModal,
        deleteDoctor,
        viewDoctor,
        updateStatistics,
        getDoctors
    };
})();

/* GLOBAL FUNCTIONS */

window.initDoctors = () => DoctorsModule.init();
window.renderDoctors = () => DoctorsModule.render();
window.openDoctorModal = id => DoctorsModule.openModal(id);
window.closeDoctorModal = () => DoctorsModule.closeModal();
window.deleteDoctor = id => DoctorsModule.deleteDoctor(id);
window.viewDoctor = id => DoctorsModule.viewDoctor(id);
