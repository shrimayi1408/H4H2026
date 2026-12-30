/**
 * Schedule/Availability matching algorithm
 * Matches users based on overlapping free time and calendar availability
 */

/**
 * Find users with overlapping free time
 * @param {Object} user - The current user with their schedule
 * @param {Array} allUsers - Array of all users in the system
 * @returns {Array} - Users with schedule overlap scores
 */
export function findScheduleMatches(user, allUsers) {
  // SETTING: Minimum duration for a hangout (0.5 = 30 minutes)
  const MIN_HANGOUT_DURATION = 0.5;

  // Calculate schedule compatibility for each user
  const scheduleMatches = allUsers
    // Remove the current user
    .filter(otherUser => otherUser.id !== user.id)

    // Calculate time overlap for each potential match
    .map(otherUser => {
      // Find overlapping free time slots
      const overlappingSlots = findOverlappingTimeSlots(
        user.availability || [],
        otherUser.availability || []
      );

      // Filter out tiny fragments before calculating the total
      const qualitySlots = overlappingSlots.filter(slot => slot.duration >= MIN_HANGOUT_DURATION);

      // Calculate match score based on number of overlapping hours
      const totalOverlapHours = qualitySlots.reduce(
        (sum, slot) => sum + slot.duration,
        0
      );

      // Score: More overlapping hours = higher score (max 100)
      // Assuming 5+ hours overlap = perfect match
      const scheduleScore = Math.min((totalOverlapHours / 5) * 100, 100);

      return {
        ...otherUser,
        scheduleScore: Math.round(scheduleScore),
        overlappingSlots,              // Array of matching time slots
        totalOverlapHours,              // Total hours available together
      };
    })

    // Filter out users with no overlapping time (0% match)
    .filter(match => match.scheduleScore > 0)

    // Sort by schedule compatibility (most overlap first)
    .sort((a, b) => b.scheduleScore - a.scheduleScore);

  return scheduleMatches;
};

/**
 * Find time slots that overlap between two users
 * @param {Array} userAvailability - First user's availability slots
 * @param {Array} otherAvailability - Second user's availability slots
 * @returns {Array} - Array of overlapping time slots
 */
function findOverlappingTimeSlots(userAvailability, otherAvailability) {
  const overlaps = [];

  // Compare each of user's availability slots with other user's slots
  userAvailability.forEach(userSlot => {
    otherAvailability.forEach(otherSlot => {
      // Check if time slots overlap
      const overlap = calculateOverlap(userSlot, otherSlot);
      if (overlap) overlaps.push(overlap);
    });
  });

  return overlaps;
}

/*
 * Check if two time slots overlap
 * @param {Object} slot1 - First time slot {day, startTime, endTime}
 * @param {Object} slot2 - Second time slot {day, startTime, endTime}
 * @returns {Boolean} - True if slots overlap
function timeSlotsOverlap(slot1, slot2) {
  // Must be the same day
  if (slot1.day !== slot2.day) return false;

  // Convert times to minutes for easier comparison
  const start1 = timeToMinutes(slot1.startTime);
  const end1 = timeToMinutes(slot1.endTime);
  const start2 = timeToMinutes(slot2.startTime);
  const end2 = timeToMinutes(slot2.endTime);

  // Check if time ranges overlap
  return start1 < end2 && start2 < end1;
}
*/

/**
 * Calculate the overlapping time period between two slots
 * @param {Object} slot1 - First time slot
 * @param {Object} slot2 - Second time slot
 * @returns {Object} - Overlapping time slot with duration
 */
function calculateOverlap(slot1, slot2) {
  if (slot1.day !== slot2.day) return null;

  const start = Math.max(timeToMinutes(slot1.startTime), timeToMinutes(slot2.startTime));
  const end = Math.min(timeToMinutes(slot1.endTime), timeToMinutes(slot2.endTime));
  if (start >= end) return null;   // they don't cross

  return {
    day: slot1.day,
    startTime: minutesToTime(start),
    endTime: minutesToTime(end),
    duration: (end - start) / 60,
  };
}

/**
 * Calculate schedule compatibility between two specific users
 */
export function calculateScheduleCompatibility(user1, user2) {
  const MIN_HANGOUT_DURATION = 0.5; // Keeping this consistent

  const overlappingSlots = findOverlappingTimeSlots(
    user1.availability || [],
    user2.availability || []
  );

  // Filter out tiny fragments here as well
  const qualitySlots = overlappingSlots.filter(slot => slot.duration >= MIN_HANGOUT_DURATION);

  const totalOverlapHours = qualitySlots.reduce(
    (sum, slot) => sum + slot.duration,
    0
  );

  return {
    score: Math.min((totalOverlapHours / 5) * 100, 100),
    overlappingSlots: qualitySlots,
    totalOverlapHours,
  };
}

/**
 * Convert time string to minutes since midnight
 * @param {String} time - Time in format "HH:MM" (e.g., "14:30")
 * @returns {Number} - Minutes since midnight
 */
function timeToMinutes(time) {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

/**
 * Convert minutes since midnight to time string
 * @param {Number} minutes - Minutes since midnight
 * @returns {String} - Time in format "HH:MM"
 */
function minutesToTime(minutes) {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

/**
 * Converts busy blocks (from Google) into free time slots based on a 
 * standard window (e.g., 9 AM to 9 PM).
 * @param {Array} busyBlocks - The raw events from Google Calendar
 * @param {Object} baseWindow - {start: "09:00", end: "21:00"}
 */
export function calculateFreeSlots(busyBlocks, baseWindow = { start: "09:00", end: "21:00" }) {
  // Today through the same weekday next week, as local YYYY-MM-DD (same format as busy blocks)
  const now = new Date();
  const days = Array.from({ length: 8 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const date = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${month}-${date}`;
  });
  let allFreeSlots = [];

  days.forEach((day, dayIndex) => {
    // 1. Get busy blocks for this specific day and sort them by time
    const dayBusy = (busyBlocks || [])
      .filter(b => b.day === day)
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

    console.log(`Filtering for ${day}: kept ${dayBusy.length} of ${(busyBlocks || []).length} blocks; block days:`,
      (busyBlocks || []).map(b => b.day));

    let currentTime = timeToMinutes(baseWindow.start);
    // Today: don't offer times that have already passed
    if (dayIndex === 0) {
      currentTime = Math.max(currentTime, now.getHours() * 60 + now.getMinutes());
    }
    const endTimeLimit = timeToMinutes(baseWindow.end);

    dayBusy.forEach(block => {
      const blockStart = timeToMinutes(block.startTime);
      const blockEnd = timeToMinutes(block.endTime);

      // If there is a gap between now and the next meeting, that's FREE TIME
      if (blockStart > currentTime) {
        allFreeSlots.push({
          day,
          startTime: minutesToTime(currentTime),
          endTime: minutesToTime(blockStart),
          duration: (blockStart - currentTime) / 60
        });
      }
      // Move pointer to the end of the meeting (handle overlapping meetings)
      currentTime = Math.max(currentTime, blockEnd);
    });

    // Final gap: From the end of the last meeting to the end of the day
    if (currentTime < endTimeLimit) {
      allFreeSlots.push({
        day,
        startTime: minutesToTime(currentTime),
        endTime: minutesToTime(endTimeLimit),
        duration: (endTimeLimit - currentTime) / 60
      });
    }
  });

  return allFreeSlots;
}
