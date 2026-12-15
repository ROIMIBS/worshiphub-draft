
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

        // Always ensure both demo login profiles exist.
        // This also repairs older LocalStorage data.
        demoAccountMembers.forEach(demoMember => {
            const exists = parsedMembers.some(member =>
                String(member.id) === String(demoMember.id)
            );

            if (!exists) {
                parsedMembers.push({ ...demoMember });
            }
        });

        return parsedMembers.map(member => {
            let team = member.team;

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

            const normalizedStatus =
                String(member.status || "Active").trim().toLowerCase();

            return {
                ...member,
                team,
                status: normalizedStatus === "active"
                    ? "Active"
                    : "Inactive",
                position: migratePosition(member.position, team)
            };
        });

    } catch (error) {
        console.error("Unable to load members:", error);

        return [
            ...demoMembers.map(member => ({ ...member })),
            ...demoAccountMembers.map(member => ({ ...member }))
        ];
    }
}
