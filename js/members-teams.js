
document.addEventListener("DOMContentLoaded", function () {

    "use strict";

    console.log("WorshipHub Members & Teams loaded.");

    const STORAGE_KEY = "worshiphub_members";
    const DEMO_MEMBER_SEED_KEY = "worshiphub_demo_member_profiles_seeded";

    // =========================================
    // ELEMENTS
    // =========================================

    const membersTableBody = document.getElementById("membersTableBody");
    const memberSearch = document.getElementById("memberSearch");
    const teamFilter = document.getElementById("teamFilter");
    const statusFilter = document.getElementById("statusFilter");

    const memberModalElement = document.getElementById("memberModal");
    const viewMemberModalElement = document.getElementById("viewMemberModal");
    const deleteMemberModalElement = document.getElementById("deleteMemberModal");

    const memberForm = document.getElementById("memberForm");
    const addMemberBtn = document.getElementById("addMemberBtn");
    const confirmDeleteMemberBtn = document.getElementById("confirmDeleteMemberBtn");

    // =========================================
    // VALIDATE REQUIRED ELEMENTS
    // =========================================

    const requiredElements = [
        membersTableBody,
        memberSearch,
        teamFilter,
        statusFilter,
        memberModalElement,
        viewMemberModalElement,
        deleteMemberModalElement,
        memberForm,
        addMemberBtn,
        confirmDeleteMemberBtn
    ];

    if (requiredElements.some(element => !element)) {
        console.error("Members & Teams: Required HTML elements are missing.");
        return;
    }

    const memberModal = bootstrap.Modal.getOrCreateInstance(memberModalElement);
    const viewMemberModal = bootstrap.Modal.getOrCreateInstance(viewMemberModalElement);
    const deleteMemberModal = bootstrap.Modal.getOrCreateInstance(deleteMemberModalElement);

    let memberToDelete = null;

    // =========================================
    // AVAILABLE POSITIONS
    // =========================================

    const musicianPositions = [
        "LEAD GUITARIST",
        "RHYTHM GUITARIST",
        "BASS",
        "KEYBOARDIST",
        "ACOUSTIC",
        "DRUMMER"
    ];

    const singerPositions = [
        "LEAD VOCALIST",
        "BACKUP VOCALIST"
    ];

    const allPositions = [
        ...musicianPositions,
        ...singerPositions
    ];

    // =========================================
    // DEFAULT DEMO MEMBERS
    // =========================================

    const demoMembers = [
        {
            id: 1,
            name: "John Anderson",
            team: "Musician",
            position: "LEAD GUITARIST",
            status: "Active"
        },
        {
            id: 2,
            name: "Sarah Williams",
            team: "Singer",
            position: "LEAD VOCALIST",
            status: "Active"
        },
        {
            id: 3,
            name: "Michael Brown",
            team: "Musician",
            position: "KEYBOARDIST",
            status: "Active"
        },
        {
            id: 4,
            name: "David Garcia",
            team: "Musician",
            position: "DRUMMER",
            status: "Active"
        },
        {
            id: 5,
            name: "Emily Davis",
            team: "Singer",
            position: "BACKUP VOCALIST",
            status: "Active"
        },
        {
            id: 6,
            name: "Daniel Wilson",
            team: "Musician",
            position: "BASS",
            status: "Inactive"
        },
        {
            id: 7,
            name: "Jessica Martinez",
            team: "Singer",
            position: "BACKUP VOCALIST",
            status: "Active"
        }
    ];

    // =========================================
    // DEMO LOGIN ACCOUNT PROFILES
    // Must match auth.js member IDs
    // =========================================

    const demoAccountMembers = [
        {
            id: "demo-musician-member",
            name: "Demo Musician",
            team: "Musician",
            position: "LEAD GUITARIST",
            status: "Active"
        },
        {
            id: "demo-singer-member",
            name: "Demo Singer",
            team: "Singer",
            position: "LEAD VOCALIST",
            status: "Active"
        }
    ];

    // =========================================
    // MIGRATE OLD POSITION NAMES
    // =========================================

    function migratePosition(position, team) {

        const oldPositionMap = {
            "Guitarist": "LEAD GUITARIST",
            "Keyboardist": "KEYBOARDIST",
            "Drummer": "DRUMMER",
            "Bass Guitarist": "BASS",
            "Lead Vocalist": "LEAD VOCALIST",
            "Backing Vocalist": "BACKUP VOCALIST",
            "Choir Singer": "BACKUP VOCALIST",
            "Other Instrumentalist": "ACOUSTIC"
        };

        if (oldPositionMap[position]) {
            return oldPositionMap[position];
        }

        const normalizedPosition = String(position || "")
            .toUpperCase()
            .trim();

        if (allPositions.includes(normalizedPosition)) {
            return normalizedPosition;
        }

        return team === "Singer"
            ? "BACKUP VOCALIST"
            : "LEAD GUITARIST";
    }

    // =========================================
    // LOAD MEMBERS
    // =========================================

    function loadMembers() {

        const savedMembers = localStorage.getItem(STORAGE_KEY);

        let parsedMembers = [];

        try {

            if (!savedMembers) {

                // First-time initialization.
                parsedMembers = demoMembers.map(member => ({
                    ...member
                }));

            } else {

                parsedMembers = JSON.parse(savedMembers);

                if (!Array.isArray(parsedMembers)) {
                    throw new Error("Invalid member data.");
                }

            }

            // -------------------------------------
            // RESTORE DEMO ACCOUNT PROFILES ONCE
            // -------------------------------------

            const alreadySeeded =
                localStorage.getItem(DEMO_MEMBER_SEED_KEY) === "true";

            if (!alreadySeeded) {

                demoAccountMembers.forEach(demoMember => {

                    const exists = parsedMembers.some(member =>
                        String(member.id) === String(demoMember.id)
                    );

                    if (!exists) {
                        parsedMembers.push({ ...demoMember });
                    }

                });

                localStorage.setItem(DEMO_MEMBER_SEED_KEY, "true");

            }

            // -------------------------------------
            // MIGRATE EXISTING MEMBER RECORDS
            // -------------------------------------

            return parsedMembers.map(member => {

                let team = member.team;

                // Migrate old team names.
                if (team === "Worship Team") {

                    team = "Singer";

                } else if (
                    team === "Music Team" ||
                    team === "Technical Team" ||
                    team === "Media Team"
                ) {

                    team = "Musician";

                }

                if (team !== "Musician" && team !== "Singer") {
                    team = "Musician";
                }

                return {
                    ...member,
                    team: team,
                    position: migratePosition(member.position, team)
                };

            });

        } catch (error) {

            console.error("Unable to load members:", error);

            // Recover using default records and demo accounts.
            localStorage.setItem(DEMO_MEMBER_SEED_KEY, "true");

            return [
                ...demoMembers.map(member => ({ ...member })),
                ...demoAccountMembers.map(member => ({ ...member }))
            ];

        }
    }

    let members = loadMembers();

    // =========================================
    // SAVE MEMBERS
    // =========================================

    function saveMembers() {

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(members)
        );

    }

    // =========================================
    // ESCAPE HTML
    // =========================================

    function escapeHTML(value) {

        return String(value ?? "").replace(/[&<>"']/g, function (character) {

            const replacements = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            };

            return replacements[character];

        });

    }

    // =========================================
    // UPDATE STATISTICS
    // =========================================

    function updateStatistics() {

        const totalMembers = members.length;

        const totalMusicians = members.filter(member =>
            member.team === "Musician"
        ).length;

        const totalSingers = members.filter(member =>
            member.team === "Singer"
        ).length;

        const totalMembersElement = document.getElementById("totalMembers");
        const totalMusiciansElement = document.getElementById("totalMusicians");
        const totalSingersElement = document.getElementById("totalSingers");

        if (totalMembersElement) {
            totalMembersElement.textContent = totalMembers;
        }

        if (totalMusiciansElement) {
            totalMusiciansElement.textContent = totalMusicians;
        }

        if (totalSingersElement) {
            totalSingersElement.textContent = totalSingers;
        }

    }

    // =========================================
    // RENDER MEMBERS
    // =========================================

    function renderMembers() {

        const searchValue = memberSearch.value.toLowerCase().trim();
        const selectedTeam = teamFilter.value;
        const selectedStatus = statusFilter.value;

        const filteredMembers = members.filter(member => {

            const matchesSearch =
                String(member.name || "")
                    .toLowerCase()
                    .includes(searchValue);

            const matchesTeam =
                selectedTeam === "" || member.team === selectedTeam;

            const matchesStatus =
                selectedStatus === "" || member.status === selectedStatus;

            return matchesSearch && matchesTeam && matchesStatus;

        });

        membersTableBody.innerHTML = "";

        if (filteredMembers.length === 0) {

            membersTableBody.innerHTML = `
                <tr>
                    <td colspan="5" class="text-center text-muted py-4">
                        No members found.
                    </td>
                </tr>
            `;

            updateStatistics();
            return;

        }

        filteredMembers.forEach(member => {

            const row = document.createElement("tr");

            const statusClass = member.status === "Active"
                ? "bg-success"
                : "bg-secondary";

            row.innerHTML = `
                <td>
                    <strong>${escapeHTML(member.name)}</strong>
                </td>

                <td>
                    <span class="badge bg-light text-dark">
                        ${escapeHTML(member.team)}
                    </span>
                </td>

                <td>${escapeHTML(member.position)}</td>

                <td>
                    <span class="badge ${statusClass}">
                        ${escapeHTML(member.status)}
                    </span>
                </td>

                <td>
                    <div class="d-flex gap-1">

                        <button
                            type="button"
                            class="btn btn-sm btn-outline-primary"
                            data-action="view"
                            data-id="${escapeHTML(member.id)}"
                            title="View Member">

                            <i class="bi bi-eye"></i>

                        </button>

                        <button
                            type="button"
                            class="btn btn-sm btn-outline-warning"
                            data-action="edit"
                            data-id="${escapeHTML(member.id)}"
                            title="Edit Member">

                            <i class="bi bi-pencil"></i>

                        </button>

                        <button
                            type="button"
                            class="btn btn-sm btn-outline-danger"
                            data-action="delete"
                            data-id="${escapeHTML(member.id)}"
                            title="Delete Member">

                            <i class="bi bi-trash"></i>

                        </button>

                    </div>
                </td>
            `;

            membersTableBody.appendChild(row);

        });

        updateStatistics();

    }

    // =========================================
    // RESET FORM
    // =========================================

    function resetMemberForm() {

        memberForm.reset();

        document.getElementById("memberId").value = "";

        document.getElementById("memberModalTitle").textContent =
            "Add Member";

        document.getElementById("saveMemberBtn").textContent =
            "Save Member";

        document.getElementById("memberStatus").value = "Active";

    }

    // =========================================
    // OPEN ADD MEMBER MODAL
    // =========================================

    addMemberBtn.addEventListener("click", function () {

        resetMemberForm();
        memberModal.show();

    });

    // =========================================
    // ADD / UPDATE MEMBER
    // =========================================

    memberForm.addEventListener("submit", function (event) {

        event.preventDefault();

        const memberId = document.getElementById("memberId").value;

        const name = document.getElementById("memberName").value.trim();
        const team = document.getElementById("memberTeam").value;
        const position = document.getElementById("memberPosition").value;
        const status = document.getElementById("memberStatus").value;

        if (!name || !team || !position || !status) {

            alert("Please complete all required fields.");
            return;

        }

        if (team !== "Musician" && team !== "Singer") {

            alert("Please select either Musician or Singer.");
            return;

        }

        if (!allPositions.includes(position)) {

            alert("Please select a valid musical position.");
            return;

        }

        const isSingerPosition = singerPositions.includes(position);
        const isMusicianPosition = musicianPositions.includes(position);

        if (
            (team === "Singer" && !isSingerPosition) ||
            (team === "Musician" && !isMusicianPosition)
        ) {

            alert("Please select a position that matches the selected team.");
            return;

        }

        // -------------------------------------
        // UPDATE EXISTING MEMBER
        // -------------------------------------

        if (memberId) {

            const memberIndex = members.findIndex(member =>
                String(member.id) === String(memberId)
            );

            if (memberIndex === -1) {

                alert("Member not found.");
                return;

            }

            // Preserve existing optional properties.
            members[memberIndex] = {
                ...members[memberIndex],
                name,
                team,
                position,
                status
            };

            alert("Member updated successfully!");

        } else {

            // ---------------------------------
            // ADD NEW MEMBER
            // ---------------------------------

            const newMember = {
                id: Date.now(),
                name,
                team,
                position,
                status
            };

            members.push(newMember);

            alert("Member added successfully!");

        }

        saveMembers();
        renderMembers();

        memberModal.hide();

    });

    // =========================================
    // TABLE ACTIONS: VIEW / EDIT / DELETE
    // =========================================

    membersTableBody.addEventListener("click", function (event) {

        const button = event.target.closest("button[data-action]");

        if (!button) {
            return;
        }

        const action = button.dataset.action;
        const memberId = button.dataset.id;

        const member = members.find(item =>
            String(item.id) === String(memberId)
        );

        if (!member) {

            alert("Member not found.");
            return;

        }

        if (action === "view") {
            viewMember(member);
        }

        if (action === "edit") {
            editMember(member);
        }

        if (action === "delete") {
            openDeleteConfirmation(member);
        }

    });

    // =========================================
    // VIEW MEMBER
    // =========================================

    function viewMember(member) {

        document.getElementById("viewMemberName").textContent = member.name;
        document.getElementById("viewMemberTeam").textContent = member.team;
        document.getElementById("viewMemberPosition").textContent = member.position;
        document.getElementById("viewMemberStatus").textContent = member.status;

        viewMemberModal.show();

    }

    // =========================================
    // EDIT MEMBER
    // =========================================

    function editMember(member) {

        resetMemberForm();

        document.getElementById("memberId").value = member.id;
        document.getElementById("memberName").value = member.name;
        document.getElementById("memberTeam").value = member.team;
        document.getElementById("memberPosition").value = member.position;
        document.getElementById("memberStatus").value = member.status;

        document.getElementById("memberModalTitle").textContent =
            "Edit Member";

        document.getElementById("saveMemberBtn").textContent =
            "Update Member";

        memberModal.show();

    }

    // =========================================
    // OPEN DELETE CONFIRMATION
    // =========================================

    function openDeleteConfirmation(member) {

        memberToDelete = member.id;

        document.getElementById("deleteMemberName").textContent =
            "Member: " + member.name;

        deleteMemberModal.show();

    }

    // =========================================
    // CONFIRM DELETE
    // =========================================

    confirmDeleteMemberBtn.addEventListener("click", function () {

        if (memberToDelete === null) {
            return;
        }

        members = members.filter(member =>
            String(member.id) !== String(memberToDelete)
        );

        saveMembers();
        renderMembers();

        memberToDelete = null;

        deleteMemberModal.hide();

        alert("Member deleted successfully!");

    });

    // =========================================
    // SEARCH AND FILTER EVENTS
    // =========================================

    memberSearch.addEventListener("input", renderMembers);
    teamFilter.addEventListener("change", renderMembers);
    statusFilter.addEventListener("change", renderMembers);

    // =========================================
    // MODAL RESET EVENTS
    // =========================================

    memberModalElement.addEventListener(
        "hidden.bs.modal",
        resetMemberForm
    );

    deleteMemberModalElement.addEventListener(
        "hidden.bs.modal",
        function () {
            memberToDelete = null;
        }
    );

    // =========================================
    // INITIALIZE
    // =========================================

    saveMembers();
    renderMembers();

    console.log("Members & Teams initialized successfully.");

});
