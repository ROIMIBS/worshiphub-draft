
document.addEventListener("DOMContentLoaded", function () {
    "use strict";

    console.log("WorshipHub Members & Teams loaded.");

    const STORAGE_KEY = "worshiphub_members";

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

    const memberIdInput = document.getElementById("memberId");
    const memberNameInput = document.getElementById("memberName");
    const memberEmailInput = document.getElementById("memberEmail");
    const memberTeamInput = document.getElementById("memberTeam");
    const memberStatusInput = document.getElementById("memberStatus");

    const totalMembersElement = document.getElementById("totalMembers");
    const totalMusiciansElement = document.getElementById("totalMusicians");
    const totalSingersElement = document.getElementById("totalSingers");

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
        confirmDeleteMemberBtn,
        memberIdInput,
        memberNameInput,
        memberEmailInput,
        memberTeamInput,
        memberStatusInput
    ];

    if (requiredElements.some(element => !element)) {
        console.error("Members & Teams: Required HTML elements are missing.");
        return;
    }

    if (!window.bootstrap || !bootstrap.Modal) {
        console.error("Members & Teams: Bootstrap Modal is unavailable.");
        return;
    }

    const memberModal = bootstrap.Modal.getOrCreateInstance(memberModalElement);
    const viewMemberModal = bootstrap.Modal.getOrCreateInstance(viewMemberModalElement);
    const deleteMemberModal = bootstrap.Modal.getOrCreateInstance(deleteMemberModalElement);

    let members = [];
    let memberToDelete = null;

    // =========================================
    // DEMO MEMBERS
    // =========================================

    const demoMembers = [
        {
            id: 1,
            name: "John Anderson",
            email: "",
            team: "Musician",
            status: "Active"
        },
        {
            id: 2,
            name: "Sarah Williams",
            email: "",
            team: "Singer",
            status: "Active"
        },
        {
            id: 3,
            name: "Michael Brown",
            email: "",
            team: "Musician",
            status: "Active"
        },
        {
            id: 4,
            name: "David Garcia",
            email: "",
            team: "Musician",
            status: "Active"
        },
        {
            id: 5,
            name: "Emily Davis",
            email: "",
            team: "Singer",
            status: "Active"
        },
        {
            id: 6,
            name: "Daniel Wilson",
            email: "",
            team: "Musician",
            status: "Inactive"
        },
        {
            id: 7,
            name: "Jessica Martinez",
            email: "",
            team: "Singer",
            status: "Active"
        }
    ];

    // =========================================
    // DEMO LOGIN ACCOUNT MEMBERS
    // =========================================

    const demoAccountMembers = [
        {
            id: "demo-musician-member",
            name: "Demo Musician",
            email: "musician@worshiphub.test",
            team: "Musician",
            status: "Active"
        },
        {
            id: "demo-singer-member",
            name: "Demo Singer",
            email: "singer@worshiphub.test",
            team: "Singer",
            status: "Active"
        }
    ];

    // =========================================
    // NORMALIZE MEMBER DATA
    // =========================================

    function normalizeMember(member) {
        const normalizedTeam = String(member.team || "").trim();

        let team = normalizedTeam;

        if (team === "Worship Team" || team === "Vocal Team") {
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

        const normalizedStatus = String(member.status || "Active")
            .trim()
            .toLowerCase();

        const status = normalizedStatus === "inactive"
            ? "Inactive"
            : "Active";

        // Deliberately remove the old permanent position field.
        const {
            position,
            ...memberWithoutPosition
        } = member;

        return {
            ...memberWithoutPosition,
            id: member.id ?? Date.now(),
            name: String(member.name || "").trim(),
            email: String(member.email || "").trim().toLowerCase(),
            team,
            status
        };
    }

    // =========================================
    // LOAD MEMBERS
    // =========================================

    function loadMembers() {
        const savedMembers = localStorage.getItem(STORAGE_KEY);

        let parsedMembers = [];

        try {
            if (!savedMembers) {
                parsedMembers = demoMembers.map(member => ({ ...member }));
            } else {
                parsedMembers = JSON.parse(savedMembers);

                if (!Array.isArray(parsedMembers)) {
                    throw new Error("Invalid member data.");
                }
            }

            // Keep demo login profiles available for assignment matching.
            demoAccountMembers.forEach(demoMember => {
                const exists = parsedMembers.some(member =>
                    String(member.id) === String(demoMember.id)
                );

                if (!exists) {
                    parsedMembers.push({ ...demoMember });
                }
            });

            return parsedMembers.map(normalizeMember);

        } catch (error) {
            console.error("Unable to load members:", error);

            return [
                ...demoMembers,
                ...demoAccountMembers
            ].map(normalizeMember);
        }
    }

    // =========================================
    // SAVE MEMBERS
    // =========================================

    function saveMembers() {
        try {
            // Normalize again so old position values are not saved.
            members = members.map(normalizeMember);

            localStorage.setItem(STORAGE_KEY, JSON.stringify(members));
            return true;

        } catch (error) {
            console.error("Unable to save members:", error);
            alert("Unable to save members. Please check your browser storage.");
            return false;
        }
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
        totalMembersElement.textContent = members.length;

        totalMusiciansElement.textContent = members.filter(member =>
            member.team === "Musician"
        ).length;

        totalSingersElement.textContent = members.filter(member =>
            member.team === "Singer"
        ).length;
    }

    // =========================================
    // RENDER MEMBERS
    // =========================================

    function renderMembers() {
        const searchValue = memberSearch.value.toLowerCase().trim();
        const selectedTeam = teamFilter.value;
        const selectedStatus = statusFilter.value;

        const filteredMembers = members.filter(member => {
            const searchableText = [
                member.name,
                member.email,
                member.team
            ].join(" ").toLowerCase();

            const matchesSearch = searchableText.includes(searchValue);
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
                    ${
                        member.email
                            ? escapeHTML(member.email)
                            : '<span class="text-muted">Not linked</span>'
                    }
                </td>

                <td>
                    <span class="badge bg-light text-dark">
                        ${escapeHTML(member.team)}
                    </span>
                </td>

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
    // RESET MEMBER FORM
    // =========================================

    function resetMemberForm() {
        memberForm.reset();

        memberIdInput.value = "";
        memberTeamInput.value = "";
        memberStatusInput.value = "Active";

        document.getElementById("memberModalTitle").textContent = "Add Member";
        document.getElementById("saveMemberBtn").textContent = "Save Member";
    }

    // =========================================
    // OPEN ADD MEMBER MODAL
    // =========================================

    addMemberBtn.addEventListener("click", function () {
        resetMemberForm();
        memberModal.show();
    });

    // =========================================
    // VALIDATE EMAIL
    // =========================================

    function isValidEmail(email) {
        if (!email) {
            return true;
        }

        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    }

    function isEmailAlreadyUsed(email, currentMemberId = "") {
        if (!email) {
            return false;
        }

        return members.some(member =>
            member.email.toLowerCase() === email &&
            String(member.id) !== String(currentMemberId)
        );
    }

    // =========================================
    // ADD / UPDATE MEMBER
    // =========================================

    memberForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const memberId = memberIdInput.value;
        const name = memberNameInput.value.trim();
        const email = memberEmailInput.value.trim().toLowerCase();
        const team = memberTeamInput.value;
        const status = memberStatusInput.value;

        if (!name || !team || !status) {
            alert("Please complete all required fields.");
            return;
        }

        if (team !== "Musician" && team !== "Singer") {
            alert("Please select either Musician or Singer.");
            return;
        }

        if (!isValidEmail(email)) {
            alert("Please enter a valid email address.");
            memberEmailInput.focus();
            return;
        }

        if (isEmailAlreadyUsed(email, memberId)) {
            alert("This email address is already linked to another member.");
            memberEmailInput.focus();
            return;
        }

        if (memberId) {
            const memberIndex = members.findIndex(member =>
                String(member.id) === String(memberId)
            );

            if (memberIndex === -1) {
                alert("Member not found.");
                return;
            }

            members[memberIndex] = {
                ...members[memberIndex],
                name,
                email,
                team,
                status
            };

        } else {
            const newMember = {
                id: `member-${Date.now()}`,
                name,
                email,
                team,
                status
            };

            members.push(newMember);
        }

        if (!saveMembers()) {
            return;
        }

        renderMembers();
        memberModal.hide();

        alert(
            memberId
                ? "Member updated successfully!"
                : "Member added successfully!"
        );
    });

    // =========================================
    // TABLE ACTIONS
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
        } else if (action === "edit") {
            editMember(member);
        } else if (action === "delete") {
            openDeleteConfirmation(member);
        }
    });

    // =========================================
    // VIEW MEMBER
    // =========================================

    function viewMember(member) {
        document.getElementById("viewMemberName").textContent =
            member.name || "-";

        document.getElementById("viewMemberEmail").textContent =
            member.email || "No email linked";

        document.getElementById("viewMemberTeam").textContent =
            member.team || "-";

        document.getElementById("viewMemberStatus").textContent =
            member.status || "-";

        viewMemberModal.show();
    }

    // =========================================
    // EDIT MEMBER
    // =========================================

    function editMember(member) {
        resetMemberForm();

        memberIdInput.value = member.id;
        memberNameInput.value = member.name || "";
        memberEmailInput.value = member.email || "";
        memberTeamInput.value = member.team || "";
        memberStatusInput.value = member.status || "Active";

        document.getElementById("memberModalTitle").textContent = "Edit Member";
        document.getElementById("saveMemberBtn").textContent = "Update Member";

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

        const originalMembers = [...members];

        members = members.filter(member =>
            String(member.id) !== String(memberToDelete)
        );

        if (!saveMembers()) {
            members = originalMembers;
            return;
        }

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

    memberModalElement.addEventListener("hidden.bs.modal", resetMemberForm);

    deleteMemberModalElement.addEventListener("hidden.bs.modal", function () {
        memberToDelete = null;
    });

    // =========================================
    // INITIALIZE
    // =========================================

    members = loadMembers();

    if (saveMembers()) {
        renderMembers();
    }

    console.log("Members & Teams initialized successfully.");
});
