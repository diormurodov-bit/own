/* =========================================================
   JOURNAL APP
   Groups / Students / Attendance / Marks / Exams
========================================================= */

const STORAGE_KEY = "journal_v3_data";

const state = {
    groups: [],
    attendanceDays: [],
    markDays: [],
    exams: [],
    notifications: [],
    currentAttendanceGroup: "",
    currentMarksGroup: "",
    calendarDate: new Date()
};


/* =========================================================
   HELPERS
========================================================= */

function generateId(prefix = "id") {
    return (
        prefix +
        "_" +
        Date.now().toString(36) +
        "_" +
        Math.random().toString(36).slice(2, 8)
    );
}


function saveData() {
    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
            groups: state.groups,
            attendanceDays: state.attendanceDays,
            markDays: state.markDays,
            exams: state.exams,
            notifications: state.notifications
        })
    );
}


function loadData() {
    try {
        const saved = JSON.parse(
            localStorage.getItem(STORAGE_KEY)
        );

        if (!saved) return;

        state.groups = Array.isArray(saved.groups)
            ? saved.groups
            : [];

        state.attendanceDays = Array.isArray(saved.attendanceDays)
            ? saved.attendanceDays
            : [];

        state.markDays = Array.isArray(saved.markDays)
            ? saved.markDays
            : [];

        state.exams = Array.isArray(saved.exams)
            ? saved.exams
            : [];

        state.notifications = Array.isArray(saved.notifications)
            ? saved.notifications
            : [];
    } catch (error) {
        console.error("Could not load journal data:", error);
    }
}


function escapeHTML(value) {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}


function formatDate(dateString) {
    const date = new Date(dateString + "T00:00:00");

    return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric"
    });
}


function dateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}


function todayKey() {
    return dateKey(new Date());
}


function getInitials(name) {
    return String(name)
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(word => word[0])
        .join("")
        .toUpperCase();
}


/* =========================================================
   NAVIGATION
========================================================= */

const pages = {
    overview: {
        title: "Overview"
    },

    groups: {
        title: "Groups"
    },

    attendance: {
        title: "Attendance"
    },

    marks: {
        title: "Marks"
    }
};


function showPage(pageName) {
    if (!pages[pageName]) return;

    document
        .querySelectorAll(".page")
        .forEach(page => {
            page.classList.remove("active");
        });

    const page = document.getElementById(
        `${pageName}Page`
    );

    if (page) {
        page.classList.add("active");
    }

    document
        .querySelectorAll(".nav-item, .mobile-nav-item")
        .forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.page === pageName
            );
        });

    const title = document.getElementById("pageTitle");

    if (title) {
        title.textContent = pages[pageName].title;
    }

    if (pageName === "overview") {
        renderOverview();
    }

    if (pageName === "groups") {
        renderGroups();
    }

    if (pageName === "attendance") {
        renderGroupSelects();
        renderAttendance();
    }

    if (pageName === "marks") {
        renderGroupSelects();
        renderMarks();
        renderCalendar();
    }
}


document
    .querySelectorAll(".nav-item, .mobile-nav-item")
    .forEach(button => {
        button.addEventListener("click", () => {
            showPage(button.dataset.page);
        });
    });


document
    .getElementById("viewGroupsButton")
    .addEventListener("click", () => {
        showPage("groups");
    });


/* =========================================================
   MODALS
========================================================= */

function openModal(id) {
    const modal = document.getElementById(id);

    if (modal) {
        modal.classList.add("open");
    }
}


function closeModal(id) {
    const modal = document.getElementById(id);

    if (modal) {
        modal.classList.remove("open");
    }
}


document
    .getElementById("createGroupButton")
    .addEventListener("click", () => {

        document.getElementById(
            "groupNameInput"
        ).value = "";

        openModal("groupModal");

        setTimeout(() => {
            document
                .getElementById("groupNameInput")
                .focus();
        }, 100);
    });


document
    .getElementById("closeGroupModal")
    .addEventListener("click", () => {
        closeModal("groupModal");
    });


document
    .getElementById("closeStudentModal")
    .addEventListener("click", () => {
        closeModal("studentModal");
    });


document
    .getElementById("closeDeleteGroupModal")
    .addEventListener("click", () => {
        closeModal("deleteGroupModal");
    });


document
    .getElementById("cancelDeleteGroup")
    .addEventListener("click", () => {
        closeModal("deleteGroupModal");
    });


document
    .querySelectorAll(".modal")
    .forEach(modal => {

        modal.addEventListener("click", event => {

            if (event.target === modal) {
                modal.classList.remove("open");
            }

        });

    });


/* =========================================================
   GROUPS
========================================================= */

let groupToDelete = null;
let groupForStudent = null;


function createGroup(name) {

    const cleanName = name.trim();

    if (!cleanName) {
        alert("Please enter a group name.");
        return;
    }

    const exists = state.groups.some(
        group =>
            group.name.toLowerCase() ===
            cleanName.toLowerCase()
    );

    if (exists) {
        alert("A group with this name already exists.");
        return;
    }

    const group = {
        id: generateId("group"),
        name: cleanName,
        students: []
    };

    state.groups.push(group);

    saveData();

    closeModal("groupModal");

    renderAll();

    showPage("groups");
}


document
    .getElementById("confirmGroup")
    .addEventListener("click", () => {

        createGroup(
            document.getElementById(
                "groupNameInput"
            ).value
        );

    });


document
    .getElementById("groupNameInput")
    .addEventListener("keydown", event => {

        if (event.key === "Enter") {
            createGroup(event.target.value);
        }

    });


function renderGroups() {

    const grid = document.getElementById("groupsGrid");

    if (!grid) return;

    if (state.groups.length === 0) {

        grid.innerHTML = `
            <div class="empty-state">

                <div class="empty-state-icon">
                    <svg viewBox="0 0 24 24">
                        <circle cx="9" cy="8" r="3"/>
                        <path d="M3.5 19c.5-3.2 2.4-5 5.5-5s5 1.8 5.5 5"/>
                        <path d="M17 8v6"/>
                        <path d="M14 11h6"/>
                    </svg>
                </div>

                <h3>No groups yet</h3>

                <p>
                    Create your first group and start
                    adding students.
                </p>

                <button
                    class="primary-button"
                    style="margin-top:16px"
                    onclick="document.getElementById('createGroupButton').click()"
                >
                    Create group
                </button>

            </div>
        `;

        return;
    }

    grid.innerHTML = state.groups
        .map(group => {

            const count = group.students.length;

            return `
                <article class="group-card">

                    <div class="group-card-header">

                        <div class="group-card-title">

                            <div class="group-card-icon">
                                ${escapeHTML(
                                    group.name
                                        .slice(0, 1)
                                        .toUpperCase()
                                )}
                            </div>

                            <div>

                                <h3>
                                    ${escapeHTML(group.name)}
                                </h3>

                                <small>
                                    ${count}
                                    ${count === 1
                                        ? "student"
                                        : "students"}
                                </small>

                            </div>

                        </div>

                        <button
                            class="group-menu"
                            title="Delete group"
                            data-delete-group="${group.id}"
                        >

                            <svg viewBox="0 0 24 24">
                                <path d="M6 7h12"/>
                                <path d="M9 7V5h6v2"/>
                                <path d="m8 7 .7 12h6.6L16 7"/>
                            </svg>

                        </button>

                    </div>


                    <div class="group-card-body">

                        <div class="student-count">

                            <strong>
                                ${count}
                            </strong>

                            students

                        </div>


                        <div class="group-card-actions">

                            <button
                                class="small-button"
                                data-add-student="${group.id}"
                            >
                                + Student
                            </button>

                            <button
                                class="small-button"
                                data-open-group="${group.id}"
                            >
                                Open
                            </button>

                        </div>

                    </div>

                    ${
                        count > 0
                            ? `
                                <div class="group-student-list"
                                     style="
                                        margin-top:16px;
                                        display:flex;
                                        flex-direction:column;
                                        gap:7px;
                                     ">

                                    ${group.students
                                        .map(student => `
                                            <div
                                                style="
                                                    display:flex;
                                                    align-items:center;
                                                    justify-content:space-between;
                                                    padding:8px 10px;
                                                    border-radius:11px;
                                                    background:#faf9fc;
                                                "
                                            >

                                                <div
                                                    style="
                                                        display:flex;
                                                        align-items:center;
                                                        gap:8px;
                                                    "
                                                >

                                                    <div
                                                        class="student-avatar"
                                                        style="
                                                            width:30px;
                                                            height:30px;
                                                            font-size:9px;
                                                        "
                                                    >
                                                        ${escapeHTML(
                                                            getInitials(
                                                                student.name
                                                            )
                                                        )}
                                                    </div>

                                                    <span
                                                        style="
                                                            font-size:11px;
                                                            font-weight:650;
                                                        "
                                                    >
                                                        ${escapeHTML(
                                                            student.name
                                                        )}
                                                    </span>

                                                </div>

                                                <button
                                                    class="remove-student"
                                                    data-group-id="${group.id}"
                                                    data-student-id="${student.id}"
                                                    title="Remove student"
                                                    style="
                                                        width:27px;
                                                        height:27px;
                                                        border-radius:8px;
                                                        background:#fef2f2;
                                                        color:#ef4444;
                                                        display:grid;
                                                        place-items:center;
                                                    "
                                                >

                                                    <svg
                                                        viewBox="0 0 24 24"
                                                        style="width:14px;height:14px;"
                                                    >
                                                        <path d="M6 7h12"/>
                                                        <path d="M9 7V5h6v2"/>
                                                        <path d="m8 7 .7 12h6.6L16 7"/>
                                                    </svg>

                                                </button>

                                            </div>
                                        `)
                                        .join("")}

                                </div>
                            `
                            : ""
                    }

                </article>
            `;

        })
        .join("");


    grid
        .querySelectorAll("[data-delete-group]")
        .forEach(button => {

            button.addEventListener("click", () => {

                groupToDelete =
                    button.dataset.deleteGroup;

                openModal("deleteGroupModal");

            });

        });


    grid
        .querySelectorAll("[data-add-student]")
        .forEach(button => {

            button.addEventListener("click", () => {

                groupForStudent =
                    button.dataset.addStudent;

                document.getElementById(
                    "studentNameInput"
                ).value = "";

                openModal("studentModal");

                setTimeout(() => {
                    document
                        .getElementById("studentNameInput")
                        .focus();
                }, 100);

            });

        });


    grid
        .querySelectorAll("[data-open-group]")
        .forEach(button => {

            button.addEventListener("click", () => {

                const groupId =
                    button.dataset.openGroup;

                state.currentAttendanceGroup =
                    groupId;

                state.currentMarksGroup =
                    groupId;

                showPage("attendance");

            });

        });


    grid
        .querySelectorAll(".remove-student")
        .forEach(button => {

            button.addEventListener("click", () => {

                const group =
                    state.groups.find(
                        g =>
                            g.id ===
                            button.dataset.groupId
                    );

                if (!group) return;

                group.students =
                    group.students.filter(
                        student =>
                            student.id !==
                            button.dataset.studentId
                    );

                saveData();

                renderAll();

            });

        });
}


/* DELETE GROUP */

document
    .getElementById("confirmDeleteGroup")
    .addEventListener("click", () => {

        if (!groupToDelete) return;

        state.groups =
            state.groups.filter(
                group =>
                    group.id !== groupToDelete
            );

        state.attendanceDays =
            state.attendanceDays.filter(
                day =>
                    !day.groupId ||
                    day.groupId !== groupToDelete
            );

        state.markDays =
            state.markDays.filter(
                day =>
                    !day.groupId ||
                    day.groupId !== groupToDelete
            );

        state.exams =
            state.exams.filter(
                exam =>
                    !exam.groupId ||
                    exam.groupId !== groupToDelete
            );

        if (
            state.currentAttendanceGroup ===
            groupToDelete
        ) {
            state.currentAttendanceGroup = "";
        }

        if (
            state.currentMarksGroup ===
            groupToDelete
        ) {
            state.currentMarksGroup = "";
        }

        saveData();

        groupToDelete = null;

        closeModal("deleteGroupModal");

        renderAll();

    });


/* ADD STUDENT */

function addStudent(name) {

    const cleanName = name.trim();

    if (!cleanName) {
        alert("Please enter the student's name.");
        return;
    }

    const group =
        state.groups.find(
            g => g.id === groupForStudent
        );

    if (!group) return;

    const exists = group.students.some(
        student =>
            student.name.toLowerCase() ===
            cleanName.toLowerCase()
    );

    if (exists) {
        alert("This student is already in the group.");
        return;
    }

    group.students.push({
        id: generateId("student"),
        name: cleanName
    });

    saveData();

    closeModal("studentModal");

    renderAll();

    groupForStudent = null;
}


document
    .getElementById("confirmStudent")
    .addEventListener("click", () => {

        addStudent(
            document.getElementById(
                "studentNameInput"
            ).value
        );

    });


document
    .getElementById("studentNameInput")
    .addEventListener("keydown", event => {

        if (event.key === "Enter") {
            addStudent(event.target.value);
        }

    });


/* =========================================================
   GROUP SELECTS
========================================================= */

function renderGroupSelects() {

    const attendanceSelect =
        document.getElementById(
            "attendanceGroupSelect"
        );

    const marksSelect =
        document.getElementById(
            "marksGroupSelect"
        );


    const options = `
        <option value="">
            Select group
        </option>

        ${state.groups
            .map(group => `
                <option value="${group.id}">
                    ${escapeHTML(group.name)}
                </option>
            `)
            .join("")}
    `;


    attendanceSelect.innerHTML = options;
    marksSelect.innerHTML = options;


    attendanceSelect.value =
        state.currentAttendanceGroup || "";


    marksSelect.value =
        state.currentMarksGroup || "";
}


document
    .getElementById("attendanceGroupSelect")
    .addEventListener("change", event => {

        state.currentAttendanceGroup =
            event.target.value;

        renderAttendance();

    });


document
    .getElementById("marksGroupSelect")
    .addEventListener("change", event => {

        state.currentMarksGroup =
            event.target.value;

        renderMarks();

    });


/* =========================================================
   ATTENDANCE DAYS
========================================================= */

function addAttendanceDay() {

    const groupId =
        state.currentAttendanceGroup;

    if (!groupId) {
        alert("Please select a group first.");
        return;
    }

    const date = todayKey();

    let nextDate = date;

    if (
        state.attendanceDays.some(
            day =>
                day.groupId === groupId &&
                day.date === nextDate
        )
    ) {

        const dates =
            state.attendanceDays
                .filter(
                    day =>
                        day.groupId === groupId
                )
                .map(day => day.date)
                .sort();

        const lastDate =
            dates[dates.length - 1];

        if (lastDate) {

            const next =
                new Date(
                    lastDate + "T00:00:00"
                );

            next.setDate(
                next.getDate() + 1
            );

            nextDate = dateKey(next);
        }
    }


    state.attendanceDays.push({
        id: generateId("attendance"),
        groupId,
        date: nextDate,
        records: {}
    });


    saveData();

    renderAttendance();

    updateOverview();

}


document
    .getElementById("addAttendanceDay")
    .addEventListener(
        "click",
        addAttendanceDay
    );


function renderAttendance() {

    const table =
        document.getElementById(
            "attendanceTable"
        );

    const groupId =
        state.currentAttendanceGroup;

    if (!groupId) {

        table.querySelector("thead").innerHTML = "";

        table.querySelector("tbody").innerHTML = `
            <tr>
                <td style="height:220px;text-align:center;">
                    <div
                        style="
                            display:flex;
                            flex-direction:column;
                            align-items:center;
                            justify-content:center;
                            gap:8px;
                            color:#aaa4b7;
                        "
                    >
                        <strong style="color:#29243a;">
                            Select a group
                        </strong>

                        <span style="font-size:11px;">
                            Choose a group above to view attendance.
                        </span>
                    </div>
                </td>
            </tr>
        `;

        return;
    }


    const group =
        state.groups.find(
            g => g.id === groupId
        );

    if (!group) return;


    const days =
        state.attendanceDays
            .filter(
                day =>
                    day.groupId === groupId
            )
            .sort(
                (a, b) =>
                    a.date.localeCompare(b.date)
            );


    const thead =
        table.querySelector("thead");

    const tbody =
        table.querySelector("tbody");


    thead.innerHTML = `
        <tr>

            <th>
                STUDENT
            </th>

            ${days
                .map(day => `
                    <th>
                        ${formatDate(day.date)}
                    </th>
                `)
                .join("")}

        </tr>
    `;


    if (group.students.length === 0) {

        tbody.innerHTML = `
            <tr>
                <td
                    colspan="${Math.max(
                        days.length + 1,
                        1
                    )}"
                    style="
                        height:220px;
                        text-align:center;
                        color:#aaa4b7;
                        font-size:12px;
                    "
                >
                    Add students to this group first.
                </td>
            </tr>
        `;

        return;
    }


    tbody.innerHTML =
        group.students
            .map(student => {

                return `
                    <tr>

                        <td>

                            <div class="student-cell">

                                <div class="student-avatar">
                                    ${escapeHTML(
                                        getInitials(
                                            student.name
                                        )
                                    )}
                                </div>

                                <span class="student-name">
                                    ${escapeHTML(
                                        student.name
                                    )}
                                </span>

                            </div>

                        </td>


                        ${days
                            .map(day => {

                                const status =
                                    day.records[
                                        student.id
                                    ] || "";


                                return `
                                    <td>

                                        <button
                                            class="attendance-cell ${
                                                status
                                                    ? status
                                                    : ""
                                            }"
                                            data-attendance-day="${day.id}"
                                            data-attendance-student="${student.id}"
                                        >

                                            ${
                                                status === "present"
                                                    ? `
                                                        <svg viewBox="0 0 24 24">
                                                            <path d="m5 12 4 4L19 6"/>
                                                        </svg>
                                                        <span>PRESENT</span>
                                                    `
                                                    : status === "absent"
                                                    ? `
                                                        <svg viewBox="0 0 24 24">
                                                            <path d="m7 7 10 10"/>
                                                            <path d="m17 7-10 10"/>
                                                        </svg>
                                                        <span>ABSENT</span>
                                                    `
                                                    : status === "excused"
                                                    ? `
                                                        <svg viewBox="0 0 24 24">
                                                            <path d="M12 3v18"/>
                                                            <path d="M3 12h18"/>
                                                        </svg>
                                                        <span>EXCUSED</span>
                                                    `
                                                    : `
                                                        <svg viewBox="0 0 24 24">
                                                            <circle cx="12" cy="12" r="8"/>
                                                        </svg>
                                                        <span>MARK</span>
                                                    `
                                            }

                                        </button>

                                    </td>
                                `;

                            })
                            .join("")}

                    </tr>
                `;

            })
            .join("");


    tbody
        .querySelectorAll("[data-attendance-day]")
        .forEach(button => {

            button.addEventListener(
                "click",
                () => {

                    cycleAttendance(
                        button.dataset.attendanceDay,
                        button.dataset.attendanceStudent
                    );

                }
            );

        });

}


function cycleAttendance(
    dayId,
    studentId
) {

    const day =
        state.attendanceDays.find(
            item => item.id === dayId
        );

    if (!day) return;

    const current =
        day.records[studentId] || "";

    const sequence = [
        "",
        "present",
        "absent",
        "excused"
    ];

    const currentIndex =
        sequence.indexOf(current);

    const next =
        sequence[
            (currentIndex + 1) %
            sequence.length
        ];

    if (next) {
        day.records[studentId] = next;
    } else {
        delete day.records[studentId];
    }

    saveData();

    renderAttendance();

    updateOverview();

}


/* =========================================================
   MARK DAYS
========================================================= */

function addMarkDay() {

    const groupId =
        state.currentMarksGroup;

    if (!groupId) {
        alert("Please select a group first.");
        return;
    }


    const date = todayKey();

    let nextDate = date;

    if (
        state.markDays.some(
            day =>
                day.groupId === groupId &&
                day.date === nextDate
        )
    ) {

        const dates =
            state.markDays
                .filter(
                    day =>
                        day.groupId === groupId
                )
                .map(day => day.date)
                .sort();

        const lastDate =
            dates[dates.length - 1];

        if (lastDate) {

            const next =
                new Date(
                    lastDate + "T00:00:00"
                );

            next.setDate(
                next.getDate() + 1
            );

            nextDate = dateKey(next);
        }
    }


    state.markDays.push({
        id: generateId("mark"),
        groupId,
        date: nextDate,
        records: {}
    });


    saveData();

    renderMarks();

    updateOverview();

}


document
    .getElementById("addMarkDay")
    .addEventListener(
        "click",
        addMarkDay
    );


function renderMarks() {

    const table =
        document.getElementById(
            "marksTable"
        );

    const groupId =
        state.currentMarksGroup;


    if (!groupId) {

        table.querySelector("thead").innerHTML = "";

        table.querySelector("tbody").innerHTML = `
            <tr>
                <td style="height:220px;text-align:center;">
                    <div
                        style="
                            display:flex;
                            flex-direction:column;
                            align-items:center;
                            justify-content:center;
                            gap:8px;
                            color:#aaa4b7;
                        "
                    >
                        <strong style="color:#29243a;">
                            Select a group
                        </strong>

                        <span style="font-size:11px;">
                            Choose a group above to view marks.
                        </span>
                    </div>
                </td>
            </tr>
        `;

        return;
    }


    const group =
        state.groups.find(
            g => g.id === groupId
        );

    if (!group) return;


    const days =
        state.markDays
            .filter(
                day =>
                    day.groupId === groupId
            )
            .sort(
                (a, b) =>
                    a.date.localeCompare(b.date)
            );


    const thead =
        table.querySelector("thead");

    const tbody =
        table.querySelector("tbody");


    thead.innerHTML = `
        <tr>

            <th>
                STUDENT
            </th>

            ${days
                .map(day => {

                    const exam =
                        state.exams.some(
                            item =>
                                item.groupId === groupId &&
                                item.date === day.date
                        );

                    return `
                        <th>
                            ${formatDate(day.date)}

                            ${
                                exam
                                    ? `
                                        <div
                                            style="
                                                color:#ef4444;
                                                font-size:7px;
                                                margin-top:3px;
                                            "
                                        >
                                            EXAM
                                        </div>
                                    `
                                    : ""
                            }

                        </th>
                    `;

                })
                .join("")}

        </tr>
    `;


    if (group.students.length === 0) {

        tbody.innerHTML = `
            <tr>
                <td
                    colspan="${Math.max(
                        days.length + 1,
                        1
                    )}"
                    style="
                        height:220px;
                        text-align:center;
                        color:#aaa4b7;
                        font-size:12px;
                    "
                >
                    Add students to this group first.
                </td>
            </tr>
        `;

        return;
    }


    tbody.innerHTML =
        group.students
            .map(student => {

                return `
                    <tr>

                        <td>

                            <div class="student-cell">

                                <div class="student-avatar">
                                    ${escapeHTML(
                                        getInitials(
                                            student.name
                                        )
                                    )}
                                </div>

                                <span class="student-name">
                                    ${escapeHTML(
                                        student.name
                                    )}
                                </span>

                            </div>

                        </td>


                        ${days
                            .map(day => {

                                const exam =
                                    state.exams.some(
                                        item =>
                                            item.groupId === groupId &&
                                            item.date === day.date
                                    );


                                if (exam) {

                                    return `
                                        <td>

                                            <div
                                                class="mark-cell exam-mark-cell"
                                            >
                                                <span>
                                                    EXAM
                                                </span>
                                            </div>

                                        </td>
                                    `;

                                }


                                const value =
                                    day.records[
                                        student.id
                                    ] ?? "";


                                return `
                                    <td>

                                        <input
                                            class="mark-cell"
                                            type="number"
                                            min="0"
                                            max="10"
                                            step="1"
                                            value="${escapeHTML(
                                                value
                                            )}"
                                            placeholder="—"
                                            data-mark-day="${day.id}"
                                            data-mark-student="${student.id}"
                                        >

                                    </td>
                                `;

                            })
                            .join("")}

                    </tr>
                `;

            })
            .join("");


    tbody
        .querySelectorAll("[data-mark-day]")
        .forEach(input => {

            input.addEventListener(
                "change",
                () => {

                    saveMark(
                        input.dataset.markDay,
                        input.dataset.markStudent,
                        input.value
                    );

                }
            );

        });

}


function saveMark(
    dayId,
    studentId,
    value
) {

    const day =
        state.markDays.find(
            item => item.id === dayId
        );

    if (!day) return;


    if (value === "") {

        delete day.records[studentId];

        saveData();

        updateOverview();

        return;
    }


    let number =
        Number.parseInt(value, 10);


    if (Number.isNaN(number)) {
        return;
    }


    number =
        Math.max(
            0,
            Math.min(
                10,
                number
            )
        );


    day.records[studentId] =
        number;


    saveData();

    updateOverview();

    renderMarks();

}


/* =========================================================
   EXAM CALENDAR
========================================================= */

function renderCalendar() {

    const calendar =
        document.getElementById(
            "examCalendar"
        );

    const monthTitle =
        document.getElementById(
            "calendarMonth"
        );


    const year =
        state.calendarDate.getFullYear();

    const month =
        state.calendarDate.getMonth();


    monthTitle.textContent =
        state.calendarDate.toLocaleDateString(
            "en-US",
            {
                month: "long",
                year: "numeric"
            }
        );


    const firstDay =
        new Date(
            year,
            month,
            1
        );


    const lastDay =
        new Date(
            year,
            month + 1,
            0
        );


    let startDay =
        firstDay.getDay();

    startDay =
        startDay === 0
            ? 6
            : startDay - 1;


    const totalDays =
        lastDay.getDate();


    const names = [
        "Mon",
        "Tue",
        "Wed",
        "Thu",
        "Fri",
        "Sat",
        "Sun"
    ];


    let html =
        names
            .map(name => `
                <div class="calendar-day-name">
                    ${name}
                </div>
            `)
            .join("");


    for (
        let i = 0;
        i < startDay;
        i++
    ) {

        html += `
            <div class="calendar-day empty"></div>
        `;

    }


    for (
        let day = 1;
        day <= totalDays;
        day++
    ) {

        const date =
            `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;


        const isToday =
            date === todayKey();


        const exam =
            state.exams.find(
                item =>
                    item.date === date &&
                    (
                        !state.currentMarksGroup ||
                        item.groupId ===
                        state.currentMarksGroup
                    )
            );


        html += `
            <button
                class="
                    calendar-day
                    ${isToday ? "today" : ""}
                    ${exam ? "exam" : ""}
                "
                data-calendar-date="${date}"
            >
                ${day}
            </button>
        `;

    }


    calendar.innerHTML = html;


    calendar
        .querySelectorAll("[data-calendar-date]")
        .forEach(button => {

            button.addEventListener(
                "click",
                () => {

                    toggleExamDate(
                        button.dataset.calendarDate
                    );

                }
            );

        });

}


document
    .getElementById("previousMonth")
    .addEventListener("click", () => {

        state.calendarDate.setMonth(
            state.calendarDate.getMonth() - 1
        );

        renderCalendar();

    });


document
    .getElementById("nextMonth")
    .addEventListener("click", () => {

        state.calendarDate.setMonth(
            state.calendarDate.getMonth() + 1
        );

        renderCalendar();

    });


function toggleExamDate(date) {

    const groupId =
        state.currentMarksGroup;

    if (!groupId) {
        alert("Please select a group first.");
        return;
    }


    const existingIndex =
        state.exams.findIndex(
            exam =>
                exam.groupId === groupId &&
                exam.date === date
        );


    if (existingIndex !== -1) {

        state.exams.splice(
            existingIndex,
            1
        );

        state.notifications.unshift({
            id: generateId("notification"),
            title: "Exam day removed",
            text: `${formatDate(date)} is no longer an exam day.`,
            createdAt: Date.now()
        });

    } else {

        state.exams.push({
            id: generateId("exam"),
            groupId,
            date
        });


        const group =
            state.groups.find(
                g => g.id === groupId
            );


        state.notifications.unshift({
            id: generateId("notification"),
            title: "Exam day scheduled",
            text:
                `${formatDate(date)} — ${
                    group
                        ? group.name
                        : "Group"
                }`,
            createdAt: Date.now()
        });

    }


    state.notifications =
        state.notifications.slice(0, 30);


    saveData();

    renderCalendar();

    renderMarks();

    renderNotifications();

    updateNotificationDot();

}


/* =========================================================
   NOTIFICATIONS
========================================================= */

const notificationButton =
    document.getElementById(
        "notificationButton"
    );

const notificationsPanel =
    document.getElementById(
        "notificationsPanel"
    );


notificationButton.addEventListener(
    "click",
    () => {

        notificationsPanel.classList.toggle(
            "open"
        );

    }
);


document
    .getElementById("closeNotifications")
    .addEventListener("click", () => {

        notificationsPanel.classList.remove(
            "open"
        );

    });


document.addEventListener(
    "click",
    event => {

        if (
            !notificationsPanel.contains(
                event.target
            ) &&
            !notificationButton.contains(
                event.target
            )
        ) {

            notificationsPanel.classList.remove(
                "open"
            );

        }

    }
);


function renderNotifications() {

    const list =
        document.getElementById(
            "notificationsList"
        );


    if (
        state.notifications.length === 0
    ) {

        list.innerHTML = `
            <div class="empty-notification">
                No notifications yet.
            </div>
        `;

        return;
    }


    list.innerHTML =
        state.notifications
            .map(notification => `
                <div class="notification-item">

                    <div class="notification-item-icon">

                        <svg viewBox="0 0 24 24">
                            <rect
                                x="3"
                                y="4"
                                width="18"
                                height="17"
                                rx="3"
                            />
                            <path d="M8 2v4"/>
                            <path d="M16 2v4"/>
                            <path d="M3 9h18"/>
                        </svg>

                    </div>

                    <div>

                        <strong>
                            ${escapeHTML(
                                notification.title
                            )}
                        </strong>

                        <p>
                            ${escapeHTML(
                                notification.text
                            )}
                        </p>

                    </div>

                </div>
            `)
            .join("");

}


function updateNotificationDot() {

    const dot =
        document.getElementById(
            "notificationDot"
        );

    if (!dot) return;

    dot.style.display =
        state.notifications.length
            ? "block"
            : "none";

}


/* =========================================================
   OVERVIEW
========================================================= */

function calculateAttendance() {

    let total = 0;
    let present = 0;


    state.groups.forEach(group => {

        group.students.forEach(student => {

            state.attendanceDays
                .filter(
                    day =>
                        day.groupId === group.id
                )
                .forEach(day => {

                    const status =
                        day.records[
                            student.id
                        ];

                    if (
                        status === "present" ||
                        status === "absent"
                    ) {

                        total++;

                        if (
                            status === "present"
                        ) {
                            present++;
                        }

                    }

                });

        });

    });


    if (!total) return 0;

    return Math.round(
        (present / total) * 100
    );

}


function calculateAverageMark() {

    const marks = [];


    state.markDays.forEach(day => {

        Object.values(
            day.records
        ).forEach(value => {

            const number =
                Number(value);

            if (
                Number.isFinite(number)
            ) {
                marks.push(number);
            }

        });

    });


    if (!marks.length) {
        return 0;
    }


    const average =
        marks.reduce(
            (sum, value) =>
                sum + value,
            0
        ) / marks.length;


    return Math.round(
        average * 10
    ) / 10;

}


function updateOverview() {

    const totalStudents =
        state.groups.reduce(
            (sum, group) =>
                sum + group.students.length,
            0
        );


    const totalDays =
        state.attendanceDays.length +
        state.markDays.length;


    const attendance =
        calculateAttendance();


    const average =
        calculateAverageMark();


    document.getElementById(
        "totalStudents"
    ).textContent =
        totalStudents;


    document.getElementById(
        "totalDays"
    ).textContent =
        totalDays;


    document.getElementById(
        "averageMark"
    ).textContent =
        average.toFixed(1);


    document.getElementById(
        "overviewProgress"
    ).textContent =
        `${attendance}%`;


    const circle =
        document.getElementById(
            "overviewProgressCircle"
        );


    if (circle) {

        const circumference =
            2 * Math.PI * 50;

        const offset =
            circumference -
            (
                attendance / 100
            ) * circumference;

        circle.style.strokeDasharray =
            circumference;

        circle.style.strokeDashoffset =
            offset;

    }

}


function renderOverviewGroups() {

    const container =
        document.getElementById(
            "overviewGroups"
        );


    if (
        state.groups.length === 0
    ) {

        container.innerHTML = `
            <div class="empty-state">

                <div class="empty-state-icon">

                    <svg viewBox="0 0 24 24">
                        <circle cx="9" cy="8" r="3"/>
                        <path d="M3.5 19c.5-3.2 2.4-5 5.5-5s5 1.8 5.5 5"/>
                    </svg>

                </div>

                <h3>
                    No groups yet
                </h3>

                <p>
                    Create a group to see it here.
                </p>

            </div>
        `;

        return;
    }


    container.innerHTML =
        state.groups
            .slice(0, 6)
            .map(group => `
                <div class="group-preview-card">

                    <div class="group-preview-top">

                        <div class="group-color">
                            ${escapeHTML(
                                group.name
                                    .slice(0, 1)
                                    .toUpperCase()
                            )}
                        </div>

                        <span
                            style="
                                color:#77718b;
                                font-size:10px;
                            "
                        >
                            ${group.students.length}
                            students
                        </span>

                    </div>

                    <h3>
                        ${escapeHTML(
                            group.name
                        )}
                    </h3>

                    <p>
                        Attendance and marks
                    </p>

                </div>
            `)
            .join("");

}


function renderOverview() {
    updateOverview();
    renderOverviewGroups();
}


/* =========================================================
   GLOBAL RENDER
========================================================= */

function renderAll() {

    renderGroups();

    renderGroupSelects();

    renderAttendance();

    renderMarks();

    renderCalendar();

    renderNotifications();

    updateNotificationDot();

    renderOverview();

}


/* =========================================================
   INITIALIZE
========================================================= */

loadData();

renderAll();

showPage("overview");