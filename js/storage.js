
/*  SMARTCARE - STORAGE MANAGEMENT*/

const SmartCareStorage = (() => {

    const STORAGE_KEYS = {
        patients: "smartcare_patients",
        doctors: "smartcare_doctors",
        appointments: "smartcare_appointments",
        records: "smartcare_records",
        settings: "smartcare_settings",
        initialized: "smartcare_initialized"
    };

    /* -------------------- STORAGE HELPERS -------------------- */

    function getData(key) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : [];
        } catch (error) {
            console.error("Error reading storage:", error);
            return [];
        }
    }

    function saveData(key, data) {
        try {
            localStorage.setItem(key, JSON.stringify(data));
            return true;
        } catch (error) {
            console.error("Error saving storage:", error);
            alert("Unable to save data. Your browser storage may be full.");
            return false;
        }
    }

    function generateId(prefix = "SC") {
        return `${prefix}-${Date.now()}-${Math.random()
            .toString(36)
            .substring(2, 7)
            .toUpperCase()}`;
    }

    function getCurrentDate() {
        return new Date().toISOString().split("T")[0];
    }

    /* -------------------- GENERIC CRUD -------------------- */

    function getAll(collection) {
        return getData(STORAGE_KEYS[collection]);
    }

    function getById(collection, id) {
        return getAll(collection).find(item => item.id === id) || null;
    }

    function add(collection, item) {
        if (!STORAGE_KEYS[collection]) return null;

        const items = getAll(collection);

        const newItem = {
            ...item,
            id: item.id || generateId(collection.slice(0, 3).toUpperCase()),
            createdAt: new Date().toISOString()
        };

        items.unshift(newItem);

        return saveData(STORAGE_KEYS[collection], items)
            ? newItem
            : null;
    }

    function update(collection, id, updatedData) {
        if (!STORAGE_KEYS[collection]) return false;

        const items = getAll(collection);
        const index = items.findIndex(item => item.id === id);

        if (index === -1) return false;

        items[index] = {
            ...items[index],
            ...updatedData,
            id,
            updatedAt: new Date().toISOString()
        };

        return saveData(STORAGE_KEYS[collection], items);
    }

    function remove(collection, id) {
        if (!STORAGE_KEYS[collection]) return false;

        const items = getAll(collection);
        const filteredItems = items.filter(item => item.id !== id);

        if (filteredItems.length === items.length) return false;

        return saveData(STORAGE_KEYS[collection], filteredItems);
    }

    function search(collection, searchTerm, fields = []) {
        const items = getAll(collection);
        const term = String(searchTerm || "").toLowerCase().trim();

        if (!term) return items;

        return items.filter(item =>
            fields.some(field =>
                String(item[field] || "").toLowerCase().includes(term)
            )
        );
    }

    /* -------------------- PATIENTS -------------------- */

    const patients = {
        getAll: () => getAll("patients"),
        getById: id => getById("patients", id),

        add: patient => add("patients", {
            ...patient,
            status: patient.status || "Active"
        }),

        update: (id, data) => update("patients", id, data),
        delete: id => remove("patients", id),

        search: term => search(
            "patients",
            term,
            ["name", "email", "phone", "patientId", "gender"]
        ),

        getCount: () => getAll("patients").length
    };

    /* -------------------- DOCTORS -------------------- */

    const doctors = {
        getAll: () => getAll("doctors"),
        getById: id => getById("doctors", id),

        add: doctor => add("doctors", {
            ...doctor,
            status: doctor.status || "Active"
        }),

        update: (id, data) => update("doctors", id, data),
        delete: id => remove("doctors", id),

        search: term => search(
            "doctors",
            term,
            ["name", "email", "phone", "department", "specialization"]
        ),

        getCount: () => getAll("doctors").length
    };

    /* -------------------- APPOINTMENTS -------------------- */

    const appointments = {
        getAll: () => getAll("appointments"),
        getById: id => getById("appointments", id),

        add: appointment => add("appointments", {
            ...appointment,
            status: appointment.status || "Scheduled"
        }),

        update: (id, data) => update("appointments", id, data),
        delete: id => remove("appointments", id),

        search: term => search(
            "appointments",
            term,
            ["patientName", "doctorName", "department", "appointmentId", "status"]
        ),

        getCount: () => getAll("appointments").length,

        getToday: () => {
            const today = getCurrentDate();

            return getAll("appointments").filter(
                appointment => appointment.date === today
            );
        },

        getPending: () => getAll("appointments").filter(
            appointment =>
                String(appointment.status).toLowerCase() === "pending" ||
                String(appointment.status).toLowerCase() === "scheduled"
        )
    };

    /* -------------------- MEDICAL RECORDS -------------------- */

    const records = {
        getAll: () => getAll("records"),
        getById: id => getById("records", id),

        add: record => add("records", record),

        update: (id, data) => update("records", id, data),
        delete: id => remove("records", id),

        search: term => search(
            "records",
            term,
            ["patientName", "doctorName", "diagnosis", "recordId", "department"]
        ),

        getCount: () => getAll("records").length
    };

    /* -------------------- SETTINGS -------------------- */

    const settings = {
        get: () => getData("settings"),

        save: data => {
            try {
                localStorage.setItem(
                    STORAGE_KEYS.settings,
                    JSON.stringify(data)
                );
                return true;
            } catch (error) {
                console.error("Settings save error:", error);
                return false;
            }
        }
    };

    /* -------------------- DASHBOARD STATISTICS -------------------- */

    function getDashboardStats() {
        const allPatients = patients.getAll();
        const allDoctors = doctors.getAll();
        const allAppointments = appointments.getAll();
        const allRecords = records.getAll();

        const today = getCurrentDate();

        return {
            totalPatients: allPatients.length,
            totalDoctors: allDoctors.length,
            totalAppointments: allAppointments.length,

            todayAppointments: allAppointments.filter(
                item => item.date === today
            ).length,

            pendingAppointments: allAppointments.filter(
                item => ["pending", "scheduled"].includes(
                    String(item.status).toLowerCase()
                )
            ).length,

            completedAppointments: allAppointments.filter(
                item => String(item.status).toLowerCase() === "completed"
            ).length,

            totalRecords: allRecords.length,

            activePatients: allPatients.filter(
                item => String(item.status).toLowerCase() === "active"
            ).length
        };
    }

    /* -------------------- DATA EXPORT -------------------- */

    function exportAllData() {
        const exportData = {
            application: "SmartCare Hospital Management System",
            exportedAt: new Date().toISOString(),
            patients: patients.getAll(),
            doctors: doctors.getAll(),
            appointments: appointments.getAll(),
            records: records.getAll(),
            settings: settings.get()
        };

        const blob = new Blob(
            [JSON.stringify(exportData, null, 4)],
            { type: "application/json" }
        );

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = `smartcare-backup-${getCurrentDate()}.json`;

        document.body.appendChild(link);
        link.click();
        link.remove();

        URL.revokeObjectURL(url);
    }

    /* -------------------- RESET DATA -------------------- */

    function resetAllData() {
        Object.values(STORAGE_KEYS).forEach(key => {
            localStorage.removeItem(key);
        });

        initializeDemoData();
    }

    /* -------------------- DEMO DATA -------------------- */

    function initializeDemoData() {

        if (localStorage.getItem(STORAGE_KEYS.initialized)) {
            return;
        }

        const demoPatients = [
            {
                id: "PAT-1001",
                patientId: "PAT-1001",
                name: "Aarav Sharma",
                age: 32,
                gender: "Male",
                phone: "9876543210",
                email: "aarav@example.com",
                bloodGroup: "O+",
                address: "Indiranagar, Bengaluru",
                status: "Active"
            },
            {
                id: "PAT-1002",
                patientId: "PAT-1002",
                name: "Priya Reddy",
                age: 27,
                gender: "Female",
                phone: "9876543211",
                email: "priya@example.com",
                bloodGroup: "B+",
                address: "Whitefield, Bengaluru",
                status: "Active"
            },
            {
                id: "PAT-1003",
                patientId: "PAT-1003",
                name: "Rahul Verma",
                age: 45,
                gender: "Male",
                phone: "9876543212",
                email: "rahul@example.com",
                bloodGroup: "A+",
                address: "Jayanagar, Bengaluru",
                status: "Active"
            },
            {
                id: "PAT-1004",
                patientId: "PAT-1004",
                name: "Sneha Patel",
                age: 36,
                gender: "Female",
                phone: "9876543213",
                email: "sneha@example.com",
                bloodGroup: "AB+",
                address: "Koramangala, Bengaluru",
                status: "Active"
            },
            {
                id: "PAT-1005",
                patientId: "PAT-1005",
                name: "Arjun Kumar",
                age: 51,
                gender: "Male",
                phone: "9876543214",
                email: "arjun@example.com",
                bloodGroup: "O-",
                address: "Hebbal, Bengaluru",
                status: "Active"
            }
        ];

        const demoDoctors = [
            {
                id: "DOC-1001",
                name: "Dr. Ananya Rao",
                email: "ananya@smartcare.com",
                phone: "9876501001",
                department: "Cardiology",
                specialization: "Heart Specialist",
                experience: 12,
                qualification: "MD, DM Cardiology",
                status: "Active"
            },
            {
                id: "DOC-1002",
                name: "Dr. Vikram Mehta",
                email: "vikram@smartcare.com",
                phone: "9876501002",
                department: "Neurology",
                specialization: "Neurologist",
                experience: 10,
                qualification: "MD, DM Neurology",
                status: "Active"
            },
            {
                id: "DOC-1003",
                name: "Dr. Meera Nair",
                email: "meera@smartcare.com",
                phone: "9876501003",
                department: "Pediatrics",
                specialization: "Child Specialist",
                experience: 8,
                qualification: "MD Pediatrics",
                status: "Active"
            },
            {
                id: "DOC-1004",
                name: "Dr. Karan Singh",
                email: "karan@smartcare.com",
                phone: "9876501004",
                department: "Orthopedics",
                specialization: "Bone Specialist",
                experience: 15,
                qualification: "MS Orthopedics",
                status: "Active"
            }
        ];

        const demoAppointments = [
            {
                id: "APT-1001",
                appointmentId: "APT-1001",
                patientId: "PAT-1001",
                patientName: "Aarav Sharma",
                doctorId: "DOC-1001",
                doctorName: "Dr. Ananya Rao",
                department: "Cardiology",
                date: getCurrentDate(),
                time: "09:00",
                type: "Consultation",
                status: "Confirmed",
                notes: "Regular heart checkup"
            },
            {
                id: "APT-1002",
                appointmentId: "APT-1002",
                patientId: "PAT-1002",
                patientName: "Priya Reddy",
                doctorId: "DOC-1002",
                doctorName: "Dr. Vikram Mehta",
                department: "Neurology",
                date: getCurrentDate(),
                time: "10:30",
                type: "Follow-up",
                status: "Scheduled",
                notes: "Follow-up consultation"
            },
            {
                id: "APT-1003",
                appointmentId: "APT-1003",
                patientId: "PAT-1003",
                patientName: "Rahul Verma",
                doctorId: "DOC-1003",
                doctorName: "Dr. Meera Nair",
                department: "Pediatrics",
                date: getCurrentDate(),
                time: "11:30",
                type: "Consultation",
                status: "Completed",
                notes: "General consultation"
            },
            {
                id: "APT-1004",
                appointmentId: "APT-1004",
                patientId: "PAT-1004",
                patientName: "Sneha Patel",
                doctorId: "DOC-1004",
                doctorName: "Dr. Karan Singh",
                department: "Orthopedics",
                date: getCurrentDate(),
                time: "14:00",
                type: "Consultation",
                status: "Pending",
                notes: "Knee pain consultation"
            }
        ];

        const demoRecords = [
            {
                id: "REC-1001",
                recordId: "REC-1001",
                patientId: "PAT-1001",
                patientName: "Aarav Sharma",
                doctorName: "Dr. Ananya Rao",
                department: "Cardiology",
                diagnosis: "Routine cardiac evaluation",
                treatment: "General consultation",
                date: getCurrentDate(),
                notes: "Demo medical record"
            },
            {
                id: "REC-1002",
                recordId: "REC-1002",
                patientId: "PAT-1002",
                patientName: "Priya Reddy",
                doctorName: "Dr. Vikram Mehta",
                department: "Neurology",
                diagnosis: "Migraine follow-up",
                treatment: "Clinical assessment",
                date: getCurrentDate(),
                notes: "Demo medical record"
            }
        ];

        saveData(STORAGE_KEYS.patients, demoPatients);
        saveData(STORAGE_KEYS.doctors, demoDoctors);
        saveData(STORAGE_KEYS.appointments, demoAppointments);
        saveData(STORAGE_KEYS.records, demoRecords);
        saveData(STORAGE_KEYS.settings, {
            hospitalName: "SmartCare Hospital",
            hospitalEmail: "info@smartcare.com",
            hospitalPhone: "080 4567 8900",
            hospitalAddress: "Bengaluru, Karnataka",
            currency: "INR"
        });

        localStorage.setItem(STORAGE_KEYS.initialized, "true");

        console.log("SmartCare demo data initialized successfully.");
    }

    /* -------------------- INITIALIZE APPLICATION DATA -------------------- */

    function initialize() {
        initializeDemoData();
        console.log("SmartCare storage initialized.");
    }

    /* -------------------- PUBLIC API -------------------- */

    return {
        initialize,

        patients,
        doctors,
        appointments,
        records,
        settings,

        getDashboardStats,
        exportAllData,
        resetAllData,
        generateId,
        getCurrentDate
    };

})();

/* Initialize storage when this file loads */
SmartCareStorage.initialize();
