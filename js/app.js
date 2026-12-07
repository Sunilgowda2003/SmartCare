
/* ==SMARTCARE - MAIN APPLICATION CONTROLLER=== */

const SmartCareApp = (() => {
    "use strict";

    const $ = (id) => document.getElementById(id);

    let confirmCallback = null;
    let toastTimer = null;

    /*  1. APPLICATION INITIALIZATION*/

    function init() {
        try {
            SmartCareStorage.initialize();

            initializeNavigation();
            initializeSidebar();
            initializeTheme();
            initializeSettings();
            initializeDataActions();
            initializeConfirmationModal();
            initializeNotifications();
            initializeAnalytics();

            // Initialize application modules.
            window.initDashboard?.();
            window.initPatients?.();
            window.initDoctors?.();
            window.initAppointments?.();
            window.initRecords?.();

            loadSettings();
            showPage("dashboard");

            console.log("SmartCare application initialized successfully.");
        } catch (error) {
            console.error("SmartCare initialization error:", error);
            showToast("Application Error", "Unable to initialize SmartCare.", "error");
        }
    }

    /* 2. PAGE NAVIGATION */

    function initializeNavigation() {
        document.querySelectorAll("[data-page]").forEach((link) => {
            link.addEventListener("click", (event) => {
                event.preventDefault();

                const page = link.dataset.page;
                if (page) showPage(page);

                closeSidebar();
            });
        });

        // Support navigation buttons that use data-target.
        document.querySelectorAll("[data-navigate]").forEach((button) => {
            button.addEventListener("click", () => {
                const page = button.dataset.navigate;
                if (page) showPage(page);
            });
        });
    }

    function showPage(page) {
        const allowedPages = [
            "dashboard",
            "patients",
            "doctors",
            "appointments",
            "records",
            "analytics",
            "settings"
        ];

        if (!allowedPages.includes(page)) return;

        // Hide all application sections.
        allowedPages.forEach((pageName) => {
            const section = $(pageName);

            if (section) {
                section.classList.toggle("active", pageName === page);
                section.classList.toggle("page-active", pageName === page);
                section.hidden = pageName !== page;
            }
        });

        // Update sidebar navigation.
        document.querySelectorAll("[data-page]").forEach((link) => {
            const isActive = link.dataset.page === page;

            link.classList.toggle("active", isActive);

            if (isActive) {
                link.setAttribute("aria-current", "page");
            } else {
                link.removeAttribute("aria-current");
            }
        });

        // Update page title.
        const pageTitles = {
            dashboard: "Dashboard",
            patients: "Patients",
            doctors: "Doctors",
            appointments: "Appointments",
            records: "Medical Records",
            analytics: "Analytics",
            settings: "Settings"
        };

        const title = $("pageTitle");

        if (title) {
            title.textContent = pageTitles[page];
        }

        // Refresh the active page.
        refreshPage(page);

        // Close mobile sidebar.
        closeSidebar();

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    }

    function refreshPage(page) {
        switch (page) {
            case "dashboard":
                window.renderDashboard?.();
                break;

            case "patients":
                window.renderPatients?.();
                break;

            case "doctors":
                window.renderDoctors?.();
                break;

            case "appointments":
                window.renderAppointments?.();
                break;

            case "records":
                window.renderRecords?.();
                break;

            case "analytics":
                renderAnalytics();
                break;

            case "settings":
                loadSettings();
                break;
        }
    }

    /* 3. SIDEBAR / MOBILE NAVIGATION */

    function initializeSidebar() {
        const sidebar = $("sidebar");
        const menuToggle = $("menuToggle");
        const sidebarClose = $("sidebarClose");

        if (!sidebar) return;

        // Create mobile backdrop because the supplied
        // HTML does not contain a sidebar backdrop.
        let backdrop = $("sidebarBackdrop");

        if (!backdrop) {
            backdrop = document.createElement("div");
            backdrop.id = "sidebarBackdrop";
            backdrop.className = "sidebar-backdrop";

            document.body.appendChild(backdrop);
        }

        menuToggle?.addEventListener("click", openSidebar);
        sidebarClose?.addEventListener("click", closeSidebar);

        backdrop.addEventListener("click", closeSidebar);

        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape") closeSidebar();
        });
    }

    function openSidebar() {
        const sidebar = $("sidebar");
        const backdrop = $("sidebarBackdrop");

        sidebar?.classList.add("open");
        backdrop?.classList.add("active");
    }

    function closeSidebar() {
        const sidebar = $("sidebar");
        const backdrop = $("sidebarBackdrop");

        sidebar?.classList.remove("open");
        backdrop?.classList.remove("active");
    }

    /* 4. DARK MODE / THEME */

    function initializeTheme() {
        const savedTheme = localStorage.getItem("smartcare_theme");
        const prefersDark = window.matchMedia?.(
            "(prefers-color-scheme: dark)"
        ).matches;

        const darkMode = savedTheme
            ? savedTheme === "dark"
            : Boolean(prefersDark);

        applyTheme(darkMode);

        $("themeToggle")?.addEventListener("click", () => {
            const isDark = !document.body.classList.contains("dark-mode");
            applyTheme(isDark);
        });

        $("darkModeSwitch")?.addEventListener("change", (event) => {
            applyTheme(event.target.checked);
        });
    }

    function applyTheme(isDark) {
        document.body.classList.toggle("dark-mode", isDark);

        const switchElement = $("darkModeSwitch");

        if (switchElement) {
            switchElement.checked = isDark;
        }

        const toggle = $("themeToggle");

        if (toggle) {
            toggle.innerHTML = isDark
                ? '<i class="fas fa-sun"></i>'
                : '<i class="fas fa-moon"></i>';

            toggle.setAttribute(
                "aria-label",
                isDark ? "Switch to light mode" : "Switch to dark mode"
            );
        }

        localStorage.setItem(
            "smartcare_theme",
            isDark ? "dark" : "light"
        );
    }

    /* 5. SETTINGS MANAGEMENT */

    function initializeSettings() {
        $("hospitalSettingsForm")?.addEventListener(
            "submit",
            saveHospitalSettings
        );

        $("profileSettingsForm")?.addEventListener(
            "submit",
            saveProfileSettings
        );
    }

    function loadSettings() {
        const settings = SmartCareStorage.settings.get() || {};

        const hospital = settings.hospital || {};
        const profile = settings.profile || {};

        setValue("hospitalName", hospital.name);
        setValue("hospitalEmail", hospital.email);
        setValue("hospitalPhone", hospital.phone);
        setValue("hospitalAddress", hospital.address);

        setValue("adminName", profile.name);
        setValue("adminEmail", profile.email);
        setValue("adminPhone", profile.phone);

        const hospitalName = hospital.name || "SmartCare Hospital";

        const brandName = $("hospitalBrandName");
        if (brandName) brandName.textContent = hospitalName;

        const headerName = $("hospitalHeaderName");
        if (headerName) headerName.textContent = hospitalName;
    }

    function setValue(id, value) {
        const element = $(id);

        if (element && value !== undefined && value !== null) {
            element.value = value;
        }
    }

    function saveHospitalSettings(event) {
        event.preventDefault();

        const hospital = {
            name: $("hospitalName")?.value.trim() || "",
            email: $("hospitalEmail")?.value.trim() || "",
            phone: $("hospitalPhone")?.value.trim() || "",
            address: $("hospitalAddress")?.value.trim() || ""
        };

        if (!hospital.name || !hospital.email || !hospital.phone) {
            showToast(
                "Missing Information",
                "Please complete all required hospital fields.",
                "error"
            );
            return;
        }

        if (!isValidEmail(hospital.email)) {
            showToast(
                "Invalid Email",
                "Please enter a valid hospital email address.",
                "error"
            );
            return;
        }

        const settings = SmartCareStorage.settings.get() || {};

        SmartCareStorage.settings.save({
            ...settings,
            hospital
        });

        loadSettings();

        showToast(
            "Settings Saved",
            "Hospital information updated successfully."
        );
    }

    function saveProfileSettings(event) {
        event.preventDefault();

        const profile = {
            name: $("adminName")?.value.trim() || "",
            email: $("adminEmail")?.value.trim() || "",
            phone: $("adminPhone")?.value.trim() || ""
        };

        if (!profile.name || !profile.email) {
            showToast(
                "Missing Information",
                "Please enter your name and email address.",
                "error"
            );
            return;
        }

        if (!isValidEmail(profile.email)) {
            showToast(
                "Invalid Email",
                "Please enter a valid email address.",
                "error"
            );
            return;
        }

        const settings = SmartCareStorage.settings.get() || {};

        SmartCareStorage.settings.save({
            ...settings,
            profile
        });

        showToast(
            "Profile Updated",
            "Administrator profile saved successfully."
        );
    }

    function isValidEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    }

    

/* 6. TOAST NOTIFICATIONS - FINAL FIX*/

function initializeNotifications() {
    const container = $("toastContainer");

    if (!container) return;

    // Use event delegation so different close button
    // selectors can all work.
    container.addEventListener("click", (event) => {
        const closeButton = event.target.closest(
            "#toastClose, .toast-close, .toast-close-btn, [data-toast-close]"
        );

        if (closeButton) {
            event.preventDefault();
            hideToast();
        }
    });
}

function showToast(title, message = "", type = "success") {
    const container = $("toastContainer");
    const toast = $("toast");

    if (!container || !toast) {
        console.log(`${title}: ${message}`);
        return;
    }

    // Clear the previous timer.
    if (toastTimer) {
        clearTimeout(toastTimer);
        toastTimer = null;
    }

    const titleElement = $("toastTitle");
    const messageElement = $("toastMessage");

    if (titleElement) {
        titleElement.textContent = title;
    }

    if (messageElement) {
        messageElement.textContent = message;
    }

    const validTypes = ["success", "error", "warning", "info"];

    const notificationType = validTypes.includes(type)
        ? type
        : "success";

    toast.classList.remove(
        "success",
        "error",
        "warning",
        "info"
    );

    toast.classList.add(notificationType);

    // Update notification icon.
    const icon = toast.querySelector(".toast-icon i");

    if (icon) {
        const icons = {
            success: "fa-check-circle",
            error: "fa-times-circle",
            warning: "fa-exclamation-triangle",
            info: "fa-info-circle"
        };

        icon.className = `fas ${icons[notificationType]}`;
    }

    // Display notification.
    container.hidden = false;
    toast.hidden = false;

    container.style.display = "flex";
    toast.style.display = "flex";

    container.classList.add("show", "active", "visible");
    toast.classList.add("show", "active", "visible");

    container.setAttribute("aria-hidden", "false");
    toast.setAttribute("aria-hidden", "false");

    // Automatically dismiss after 3.5 seconds.
    toastTimer = setTimeout(() => {
        hideToast();
    }, 3500);
}

function hideToast() {
    if (toastTimer) {
        clearTimeout(toastTimer);
        toastTimer = null;
    }

    const container = $("toastContainer");
    const toast = $("toast");

    if (toast) {
        toast.classList.remove(
            "show",
            "active",
            "visible",
            "open"
        );

        toast.setAttribute("aria-hidden", "true");
        toast.hidden = true;
        toast.style.display = "none";
    }

    if (container) {
        container.classList.remove(
            "show",
            "active",
            "visible",
            "open"
        );

        container.setAttribute("aria-hidden", "true");
        container.hidden = true;
        container.style.display = "none";
    }
}

// Global functions used by other modules.
window.showToast = (message, type = "success") => {
    const titles = {
        success: "Success",
        error: "Error",
        warning: "Warning",
        info: "Information"
    };

    showToast(
        titles[type] || "Notification",
        message,
        type
    );
};

window.showNotification = window.showToast;



    /* 7. CONFIRMATION MODAL */

    function initializeConfirmationModal() {
        $("cancelConfirm")?.addEventListener(
            "click",
            closeConfirmation
        );

        $("confirmAction")?.addEventListener("click", () => {
            if (typeof confirmCallback === "function") {
                confirmCallback();
            }

            closeConfirmation();
        });

        $("confirmModal")?.addEventListener("click", (event) => {
            if (event.target === $("confirmModal")) {
                closeConfirmation();
            }
        });
    }

    function openConfirmation(title, message, callback) {
        const modal = $("confirmModal");

        if (!modal) {
            if (window.confirm(message)) callback?.();
            return;
        }

        const titleElement = $("confirmTitle");
        const messageElement = $("confirmMessage");

        if (titleElement) titleElement.textContent = title;
        if (messageElement) messageElement.textContent = message;

        confirmCallback = callback;

        modal.classList.add("active", "show");
    }

    function closeConfirmation() {
        $("confirmModal")?.classList.remove("active", "show");
        confirmCallback = null;
    }

    /* 8. DATA EXPORT*/

    function initializeDataActions() {
        $("exportDataBtn")?.addEventListener("click", exportData);

        $("resetDataBtn")?.addEventListener("click", () => {
            openConfirmation(
                "Reset Demo Data?",
                "This will permanently remove the current browser data and restore the original demo data. Continue?",
                resetData
            );
        });
    }

    function exportData() {
        try {
            const data = SmartCareStorage.exportAllData();

            const json = JSON.stringify(data, null, 2);

            downloadFile(
                json,
                `smartcare-backup-${getDateStamp()}.json`,
                "application/json"
            );

            showToast(
                "Export Successful",
                "Your SmartCare data backup has been downloaded."
            );
        } catch (error) {
            console.error("Export error:", error);

            showToast(
                "Export Failed",
                "Unable to export application data.",
                "error"
            );
        }
    }

    function downloadFile(content, filename, mimeType) {
        const blob = new Blob([content], {
            type: mimeType
        });

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = filename;

        document.body.appendChild(link);
        link.click();
        link.remove();

        URL.revokeObjectURL(url);
    }

    function getDateStamp() {
        return new Date().toISOString().slice(0, 10);
    }

    function resetData() {
        try {
            SmartCareStorage.resetAllData();

            // Refresh every application module.
            window.renderDashboard?.();
            window.renderPatients?.();
            window.renderDoctors?.();
            window.renderAppointments?.();
            window.renderRecords?.();

            renderAnalytics();
            loadSettings();

            showToast(
                "Data Reset Complete",
                "Original SmartCare demo data has been restored."
            );
        } catch (error) {
            console.error("Reset error:", error);

            showToast(
                "Reset Failed",
                "Unable to reset application data.",
                "error"
            );
        }
    }

    /* 9. ANALYTICS CHARTS */

    let analyticsPatientChart = null;
    let departmentChart = null;
    let performanceChart = null;

    function initializeAnalytics() {
        $("exportAnalyticsBtn")?.addEventListener(
            "click",
            exportAnalytics
        );
    }

    
/* ANALYTICS STATISTICS */

function renderAnalyticsStats() {
    const patients = SmartCareStorage.patients.getAll() || [];
    const doctors = SmartCareStorage.doctors.getAll() || [];
    const appointments = SmartCareStorage.appointments.getAll() || [];

    // Total patients
    const patientCount = patients.length;

    // Total doctors
    const doctorCount = doctors.length;

    // Total appointments
    const appointmentCount = appointments.length;

    // Completed appointments (case-insensitive)
    const completedCount = appointments.filter(appointment =>
        String(appointment.status || "").trim().toLowerCase() === "completed"
    ).length;

    // Completion percentage
    const completionPercentage = appointmentCount > 0
        ? Math.round((completedCount / appointmentCount) * 100)
        : 0;

    // Update analytics cards
    const statistics = {
        analyticsPatientCount: patientCount,
        analyticsDoctorCount: doctorCount,
        analyticsAppointmentCount: appointmentCount,
        completionRate: `${completionPercentage}%`
    };

    Object.entries(statistics).forEach(([id, value]) => {
        const element = document.getElementById(id);

        if (element) {
            element.textContent = value;
        }
    });
}

/*  ANALYTICS CHARTS*/

function renderAnalytics() {

    // Always update statistics, even if Chart.js is unavailable.
    renderAnalyticsStats();

    // Render charts only when Chart.js is available.
    if (typeof Chart === "undefined") {
        console.warn("Chart.js is not loaded.");
        return;
    }

    renderAnalyticsPatientChart();
    renderDepartmentChart();
    renderPerformanceChart();
}


    function renderAnalyticsPatientChart() {
        const canvas = $("analyticsPatientChart");
        if (!canvas) return;

        const patients = SmartCareStorage.patients.getAll();

        const monthlyData = Array.from({ length: 6 }, (_, index) => {
            const date = new Date();
            date.setDate(1);
            date.setMonth(date.getMonth() - (5 - index));

            const year = date.getFullYear();
            const month = date.getMonth();

            const count = patients.filter((patient) => {
                const created = new Date(patient.createdAt);

                return (
                    !Number.isNaN(created.getTime()) &&
                    created.getFullYear() === year &&
                    created.getMonth() === month
                );
            }).length;

            return {
                label: date.toLocaleDateString("en-IN", {
                    month: "short",
                    year: "2-digit"
                }),
                count
            };
        });

        if (analyticsPatientChart) {
            analyticsPatientChart.destroy();
        }

        analyticsPatientChart = new Chart(canvas, {
            type: "bar",
            data: {
                labels: monthlyData.map((item) => item.label),
                datasets: [{
                    label: "Patients Registered",
                    data: monthlyData.map((item) => item.count),
                    backgroundColor: "rgba(57, 120, 246, 0.75)",
                    borderRadius: 7,
                    maxBarThickness: 42
                }]
            },
            options: getChartOptions()
        });
    }

    function renderDepartmentChart() {
        const canvas = $("departmentChart");
        if (!canvas) return;

        const doctors = SmartCareStorage.doctors.getAll();

        const departments = {};

        doctors.forEach((doctor) => {
            const department = doctor.department || "Other";

            departments[department] =
                (departments[department] || 0) + 1;
        });

        if (departmentChart) {
            departmentChart.destroy();
        }

        departmentChart = new Chart(canvas, {
            type: "doughnut",
            data: {
                labels: Object.keys(departments),
                datasets: [{
                    data: Object.values(departments),
                    backgroundColor: [
                        "#3978f6",
                        "#20b486",
                        "#f5b942",
                        "#a78bfa",
                        "#ed6a7c",
                        "#38bdf8"
                    ],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: "68%",
                plugins: {
                    legend: {
                        position: "bottom"
                    }
                }
            }
        });
    }

    function renderPerformanceChart() {
        const canvas = $("performanceChart");
        if (!canvas) return;

        const appointments = SmartCareStorage.appointments.getAll();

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

        if (performanceChart) {
            performanceChart.destroy();
        }

        performanceChart = new Chart(canvas, {
            type: "bar",
            data: {
                labels: statuses,
                datasets: [{
                    label: "Appointments",
                    data: values,
                    backgroundColor: [
                        "#f5b942",
                        "#3978f6",
                        "#20b486",
                        "#ed6a7c"
                    ],
                    borderRadius: 7
                }]
            },
            options: {
                ...getChartOptions(),
                indexAxis: "y"
            }
        });
    }

    function getChartOptions() {
        return {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                x: {
                    grid: {
                        display: false
                    }
                },
                y: {
                    beginAtZero: true,
                    ticks: {
                        precision: 0
                    }
                }
            }
        };
    }

    function exportAnalytics() {
        const appointments = SmartCareStorage.appointments.getAll();
        const patients = SmartCareStorage.patients.getAll();
        const doctors = SmartCareStorage.doctors.getAll();

        const csvRows = [
            ["Metric", "Value"],
            ["Total Patients", patients.length],
            ["Total Doctors", doctors.length],
            ["Total Appointments", appointments.length],
            ["Scheduled Appointments", appointments.filter(a => a.status === "Scheduled").length],
            ["Confirmed Appointments", appointments.filter(a => a.status === "Confirmed").length],
            ["Completed Appointments", appointments.filter(a => a.status === "Completed").length],
            ["Cancelled Appointments", appointments.filter(a => a.status === "Cancelled").length]
        ];

        const csv = csvRows.map((row) =>
            row.map((value) =>
                `"${String(value).replace(/"/g, '""')}"`
            ).join(",")
        ).join("\n");

        downloadFile(
            csv,
            `smartcare-analytics-${getDateStamp()}.csv`,
            "text/csv;charset=utf-8"
        );

        showToast(
            "Analytics Exported",
            "Your analytics report has been downloaded."
        );
    }

    /* 10. PUBLIC API */

    return {
        init,
        showPage,
        refreshPage,
        openSidebar,
        closeSidebar,
        applyTheme,
        showToast,
        hideToast,
        openConfirmation,
        closeConfirmation,
        loadSettings,
        renderAnalytics,
        exportData,
        resetData
    };
})();

/* GLOBAL APPLICATION FUNCTIONS */

window.showPage = (page) => SmartCareApp.showPage(page);
window.openSidebar = () => SmartCareApp.openSidebar();
window.closeSidebar = () => SmartCareApp.closeSidebar();
window.renderAnalytics = () => SmartCareApp.renderAnalytics();

/* START APPLICATION */

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", SmartCareApp.init);
} else {
    SmartCareApp.init();
}
