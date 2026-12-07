
/* SMARTCARE - DASHBOARD MODULE */

const DashboardModule = (() => {
    "use strict";

    const $ = (id) => document.getElementById(id);

    let patientChartInstance = null;
    let appointmentChartInstance = null;

    const getPatients = () => SmartCareStorage.patients.getAll();
    const getDoctors = () => SmartCareStorage.doctors.getAll();
    const getAppointments = () => SmartCareStorage.appointments.getAll();
    const getRecords = () => SmartCareStorage.records.getAll();

    function getToday() {
        return SmartCareStorage.getCurrentDate();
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
        if (!time) return "";

        const [hours, minutes] = time.split(":").map(Number);
        const date = new Date();

        date.setHours(hours, minutes, 0, 0);

        return date.toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true
        });
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(
            /[&<>"']/g,
            (char) => ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            })[char]
        );
    }

    function getInitials(name = "") {
        return name.trim().split(/\s+/)
            .slice(0, 2)
            .map((part) => part.charAt(0).toUpperCase())
            .join("");
    }

    function getStatusClass(status) {
        const classes = {
            Scheduled: "status-pending",
            Confirmed: "status-active",
            Completed: "status-completed",
            Cancelled: "status-inactive"
        };

        return classes[status] || "status-pending";
    }

   function init() {
    // Connect Dashboard New Appointment button
    const addAppointmentButton = $("dashboardAddAppointment");

    if (addAppointmentButton) {
        addAppointmentButton.onclick = () => {
            if (typeof window.openAppointmentModal === "function") {
                window.openAppointmentModal();
            } else {
                console.error("Appointment modal function is not available.");
            }
        };
    }

    render();
}

    function render() {
        updateStatistics();
        renderPatientChart();
        renderAppointmentChart();
        renderRecentAppointments();
        renderDepartmentOverview();
        renderTodaySchedule();
    }

    /* 1. DASHBOARD STATISTICS*/

    function updateStatistics() {
        const patients = getPatients();
        const doctors = getDoctors();
        const appointments = getAppointments();

        const activeAppointments = appointments.filter(
            (appointment) => appointment.status !== "Cancelled"
        );

       const pendingAppointments = appointments.filter(
    (appointment) =>
        ["pending", "scheduled"].includes(
            String(appointment.status || "").toLowerCase()
        )
);

        const todayAppointments = appointments.filter(
            (appointment) =>
                appointment.date === getToday() &&
                appointment.status !== "Cancelled"
        );

        const statistics = {
            totalPatients: patients.length,
            totalDoctors: doctors.filter(
                (doctor) => doctor.status === "Active"
            ).length,
            totalAppointments: activeAppointments.length,
            pendingAppointments: pendingAppointments.length
        };

        setText("totalPatients", statistics.totalPatients);
        setText("totalDoctors", statistics.totalDoctors);
        setText("totalAppointments", statistics.totalAppointments);
        setText("pendingAppointments", statistics.pendingAppointments);

        setText("todayAppointments", todayAppointments.length);
        setText("totalMedicalRecords", getRecords().length);
    }

    function setText(id, value) {
        const element = $(id);
        if (element) element.textContent = value;
    }

    /* 2. PATIENT REGISTRATION CHART*/

    function renderPatientChart() {
        const canvas = $("patientChart");

        if (!canvas || typeof Chart === "undefined") return;

        const patients = getPatients();

        const labels = [];
        const values = [];

        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);

            const dateKey = [
                date.getFullYear(),
                String(date.getMonth() + 1).padStart(2, "0"),
                String(date.getDate()).padStart(2, "0")
            ].join("-");

            labels.push(
                date.toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short"
                })
            );

            values.push(
                patients.filter((patient) => {
                    const createdDate = String(
                        patient.createdAt || ""
                    ).slice(0, 10);

                    return createdDate === dateKey;
                }).length
            );
        }

        if (patientChartInstance) {
            patientChartInstance.destroy();
        }

        patientChartInstance = new Chart(canvas, {
            type: "line",
            data: {
                labels,
                datasets: [{
                    label: "New Patients",
                    data: values,
                    borderColor: "#3978f6",
                    backgroundColor: "rgba(57, 120, 246, 0.12)",
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 4,
                    pointHoverRadius: 6,
                    pointBackgroundColor: "#3978f6"
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        backgroundColor: "#17243e",
                        padding: 12,
                        cornerRadius: 8
                    }
                },
                scales: {
                    x: {
                        grid: {
                            display: false
                        },
                        border: {
                            display: false
                        }
                    },
                    y: {
                        beginAtZero: true,
                        ticks: {
                            precision: 0
                        },
                        grid: {
                            color: "rgba(150, 160, 180, 0.12)"
                        },
                        border: {
                            display: false,
                            dash: [4, 4]
                        }
                    }
                }
            }
        });
    }

    /* 3. APPOINTMENT STATUS CHART */

    function renderAppointmentChart() {
        const canvas = $("appointmentChart");

        if (!canvas || typeof Chart === "undefined") return;

        const appointments = getAppointments();

        const statuses = [
            "Scheduled",
            "Confirmed",
            "Completed",
            "Cancelled"
        ];

        const values = statuses.map((status) =>
            appointments.filter(
                (appointment) => appointment.status === status
            ).length
        );

        if (appointmentChartInstance) {
            appointmentChartInstance.destroy();
        }

        appointmentChartInstance = new Chart(canvas, {
            type: "doughnut",
            data: {
                labels: statuses,
                datasets: [{
                    data: values,
                    backgroundColor: [
                        "#f5b942",
                        "#3978f6",
                        "#20b486",
                        "#ed6a7c"
                    ],
                    borderWidth: 0,
                    hoverOffset: 7
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: "72%",
                plugins: {
                    legend: {
                        position: "bottom",
                        labels: {
                            usePointStyle: true,
                            padding: 18,
                            boxWidth: 8,
                            font: {
                                family: "DM Sans",
                                size: 11
                            }
                        }
                    },
                    tooltip: {
                        backgroundColor: "#17243e",
                        padding: 12,
                        cornerRadius: 8
                    }
                }
            }
        });
    }

    /* 4. RECENT APPOINTMENTS */

    
function renderRecentAppointments() {
    const tbody = $("recentAppointmentsBody");
    if (!tbody) return;

    const appointments = [...getAppointments()]
        .sort((a, b) => {
            return `${b.date || ""} ${b.time || ""}`.localeCompare(
                `${a.date || ""} ${a.time || ""}`
            );
        })
        .slice(0, 5);

    if (!appointments.length) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="empty-state">
                    No recent appointments available.
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = appointments.map((appointment) => `
        <tr>
            <td>
                <div class="table-user">
                    <div class="user-avatar">
                        ${escapeHTML(getInitials(appointment.patientName))}
                    </div>
                    <div>
                        <strong>${escapeHTML(appointment.patientName)}</strong>
                        <small>${escapeHTML(appointment.appointmentId || appointment.id || "—")}</small>
                    </div>
                </div>
            </td>
            <td>${escapeHTML(appointment.doctorName)}</td>
            <td>${escapeHTML(formatDate(appointment.date))}</td>
            <td>${escapeHTML(formatTime(appointment.time))}</td>
            <td>${escapeHTML(appointment.department || "—")}</td>
            <td>
                <span class="status-badge ${getStatusClass(appointment.status)}">
                    ${escapeHTML(appointment.status)}
                </span>
            </td>
        </tr>
    `).join("");
}


    /*  5. DEPARTMENT OVERVIEW */

    function renderDepartmentOverview() {
        const container = $("departmentOverview");
        if (!container) return;

        const doctors = getDoctors();
        const appointments = getAppointments();

        const departments = {};

        doctors.forEach((doctor) => {
            if (!doctor.department) return;

            if (!departments[doctor.department]) {
                departments[doctor.department] = {
                    doctors: 0,
                    appointments: 0
                };
            }

            departments[doctor.department].doctors++;
        });

        appointments.forEach((appointment) => {
            if (!appointment.department) return;

            if (!departments[appointment.department]) {
                departments[appointment.department] = {
                    doctors: 0,
                    appointments: 0
                };
            }

            departments[appointment.department].appointments++;
        });

        const departmentList = Object.entries(departments)
            .sort((a, b) => b[1].appointments - a[1].appointments)
            .slice(0, 5);

        if (!departmentList.length) {
            container.innerHTML = `
                <p class="empty-state">No department information available.</p>
            `;
            return;
        }

        const maxAppointments = Math.max(
            1,
            ...departmentList.map((item) => item[1].appointments)
        );

        container.innerHTML = departmentList.map(([name, data]) => {
            const percentage = Math.round(
                (data.appointments / maxAppointments) * 100
            );

            return `
                <div class="department-item">
                    <div class="department-info">
                        <div>
                            <strong>${escapeHTML(name)}</strong>
                            <small>${data.doctors} doctor${data.doctors !== 1 ? "s" : ""}</small>
                        </div>
                        <span>${data.appointments} appointments</span>
                    </div>
                    <div class="department-progress">
                        <div class="department-progress-bar"
                            style="width: ${percentage}%"></div>
                    </div>
                </div>
            `;
        }).join("");
    }

    /* 6. TODAY'S APPOINTMENT SCHEDULE */

    function renderTodaySchedule() {
        const container = $("todaySchedule");
        if (!container) return;

        const today = getToday();

        const appointments = getAppointments()
            .filter((appointment) =>
                appointment.date === today &&
                appointment.status !== "Cancelled"
            )
            .sort((a, b) =>
                String(a.time || "").localeCompare(String(b.time || ""))
            );

        if (!appointments.length) {
            container.innerHTML = `
                <div class="empty-state">
                    <p>No appointments scheduled for today.</p>
                </div>
            `;
            return;
        }

        container.innerHTML = appointments.slice(0, 6).map(
            (appointment) => `
                <div class="schedule-item">
                    <div class="schedule-time">
                        <strong>${escapeHTML(formatTime(appointment.time))}</strong>
                    </div>
                    <div class="schedule-indicator"></div>
                    <div class="schedule-details">
                        <strong>${escapeHTML(appointment.patientName)}</strong>
                        <small>
                            ${escapeHTML(appointment.doctorName)}
                            · ${escapeHTML(appointment.department)}
                        </small>
                    </div>
                    <span class="status-badge ${getStatusClass(appointment.status)}">
                        ${escapeHTML(appointment.status)}
                    </span>
                </div>
            `
        ).join("");
    }

    return {
        init,
        render,
        updateStatistics,
        renderPatientChart,
        renderAppointmentChart,
        renderRecentAppointments,
        renderDepartmentOverview,
        renderTodaySchedule
    };
})();

/* GLOBAL DASHBOARD FUNCTIONS */

window.initDashboard = () => DashboardModule.init();
window.renderDashboard = () => DashboardModule.render();
