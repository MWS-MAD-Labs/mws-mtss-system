export const mapTierLabel = (tier) => {
    if (!tier) return "Tier 2";
    const code = tier.toString().toLowerCase();
    if (code.includes("3")) return "Tier 3";
    if (code.includes("1")) return "Tier 1";
    return "Tier 2";
};

export const normalizeTierCode = (value) => {
    if (!value) return null;
    const normalized = value.toString().toLowerCase();
    if (normalized.includes("3")) return "tier3";
    if (normalized.includes("2")) return "tier2";
    if (normalized.includes("1")) return "tier1";
    return null;
};

export const deriveFocus = (assignment) => {
    if (assignment?.focusAreas?.length) return assignment.focusAreas[0];
    if (assignment?.tier === "tier3") return "Intensive Support";
    return "Literacy & SEL";
};

export const inferProgressUnit = (assignment, student) => {
    const pool = [assignment?.metricLabel, assignment?.notes, assignment?.focusAreas?.join(" "), student?.type]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

    if (/attendance|present|absen/.test(pool)) return "%";
    if (/reading|fluency|literacy|wpm/.test(pool)) return "wpm";
    if (/math|numeracy|accuracy|score/.test(pool)) return "score";
    if (/behavior|sel|conduct|check-in|checkin/.test(pool)) return "pts";
    return "score";
};

export const isUpdateDue = (assignment) => {
    if (assignment?.status !== "active") return false;
    const lastCheckIn = assignment?.checkIns?.slice(-1)[0]?.date;
    if (!lastCheckIn) return true;
    const diffDays = (Date.now() - new Date(lastCheckIn).getTime()) / (1000 * 60 * 60 * 24);
    return diffDays >= 7;
};

export const formatDuration = (start, end) => {
    if (!start) return "Ongoing";
    const startDate = new Date(start);
    const endDate = end ? new Date(end) : new Date();
    const diffWeeks = Math.max(1, Math.round((endDate - startDate) / (1000 * 60 * 60 * 24 * 7)));
    return `${diffWeeks} wk${diffWeeks > 1 ? "s" : ""}`;
};

const CHECK_IN_INTERVAL_DAYS = { Daily: 1, Weekly: 7, "Bi-weekly": 14 };
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export const inferNextUpdate = (assignment) => {
    const checkInTimes = (assignment?.checkIns || [])
        .filter((entry) => entry?.date)
        .map((entry) => new Date(entry.date).getTime())
        .filter(Number.isFinite);
    const startTime = assignment?.startDate ? new Date(assignment.startDate).getTime() : NaN;
    const sourceTime = checkInTimes.length ? Math.max(...checkInTimes) : startTime;
    if (!Number.isFinite(sourceTime)) return "Awaiting update";

    const date = new Date(sourceTime);
    const frequency = assignment.monitoringFrequency || assignment.monitorFrequency;
    if (frequency === "Custom") {
        const days = (assignment.customFrequencyDays || []).map((day) => WEEKDAYS.indexOf(day)).filter((day) => day >= 1 && day <= 5);
        if (!days.length) return "Awaiting update";
        const offset = Math.min(...days.map((day) => (day + 7 - date.getDay()) % 7 || 7));
        date.setDate(date.getDate() + offset);
    } else {
        // Older plans without a frequency used the weekly schedule.
        date.setDate(date.getDate() + (CHECK_IN_INTERVAL_DAYS[frequency] || 7));
    }
    return date.toISOString();
};
