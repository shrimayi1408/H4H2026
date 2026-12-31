/** @4:22pm
 * Schedule Match Service
 * Orchestrates fetching Google Calendar events and calculating schedule compatibility
 */

import * as googleCalendar from '../algorithms/googleCalendar.js';
import * as gcalAlgorithm from '../algorithms/gcalAlgorithm.js';
import * as tokenStore from '../algorithms/tokenStore.js';


/**
 * Get calendar events for a user for the next 2 weeks
 * @param {String} userId - User ID
 * @returns {Object} - { userId, availability, rawEvents }
 */
async function getUserAvailability(userId) {
    const tokens = await tokenStore.getTokens(userId);
    if (!tokens) throw new Error(`No tokens stored for user ${userId}. Please authorize first.`);

    const now = new Date();
    const twoWeeksLater = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

    const timeMin = now.toISOString();
    const timeMax = twoWeeksLater.toISOString();

    // Fetch events from Google Calendar
    const events = await googleCalendar.listEventsFromOwnedCalendars(tokens, {
        timeMin,
        timeMax,
        maxResults: 100,
    });

    // Convert events to busy slots (format expected by algorithm)
    const availability = convertEventsToAvailability(events);

    return {
        userId,
        availability,
        rawEvents: events,
        timeRange: { from: timeMin, to: timeMax },
    };
}

/**
 * Convert Google Calendar events to availability slots compatible with algorithm
 * @param {Array} events - Google Calendar events
 * @returns {Array} - Availability slots with day, startTime, endTime
 */
function convertEventsToAvailability(events) {
    console.log(`🔄 Converting ${events.length} Google Calendar events to busy blocks`);
    const busyBlocks = events.map((event) => {
        const startDate = new Date(event.start.dateTime || event.start.date);
        const endDate = new Date(event.end.dateTime || event.end.date);

        // Use LOCAL date (not UTC) to match with local times
        const year = startDate.getFullYear();
        const month = String(startDate.getMonth() + 1).padStart(2, '0');
        const day = String(startDate.getDate()).padStart(2, '0');
        const isoDate = `${year}-${month}-${day}`;

        // Format time as HH:MM (local time)
        console.log(`START TIME END TIME Event "${event.summary}": ${isoDate} ${startDate.toLocaleTimeString()} - ${endDate.toLocaleTimeString()}`);
        const startTime = `${String(startDate.getHours()).padStart(2, '0')}:${String(startDate.getMinutes()).padStart(2, '0')}`;
        const endTime = `${String(endDate.getHours()).padStart(2, '0')}:${String(endDate.getMinutes()).padStart(2, '0')}`;

        const busyBlock = {
            date: isoDate, // YYYY-MM-DD
            day: isoDate, // Algorithm uses "day" field - we use actual date here
            startTime,
            endTime,
            title: event.summary || 'Busy',
        };

        console.log(`🔄 Event "${event.summary}": ${isoDate} ${startTime}-${endTime}`);

        return busyBlock;
    });

    console.log(`🔄 Total busy blocks created: ${busyBlocks.length}`);
    return busyBlocks;
}

/**
 * Compare two users' schedules and calculate match score
 * @param {String} userId1 - First user ID
 * @param {String} userId2 - Second user ID
 * @returns {Object} - Match data with score and overlapping times
 */
async function compareSchedules(userId1, userId2) {
    try {
        // Fetch both users' availability
        const user1Data = await getUserAvailability(userId1);
        const user2Data = await getUserAvailability(userId2);

        // Prepare user objects for algorithm
        const user1 = {
            id: userId1,
            availability: user1Data.availability,
        };

        const user2 = {
            id: userId2,
            availability: user2Data.availability,
        };

        // Calculate schedule compatibility using algorithm
        const compatibility = gcalAlgorithm.calculateScheduleCompatibility(user1, user2);

        // Format overlapping time slots as [[date], [time_range]]
        const overlappingTimes = compatibility.overlappingSlots.map((slot) => [
            [slot.day], // Date as array (e.g., ["2026-03-01"])
            [`${slot.startTime} - ${slot.endTime}`], // Time range as array
        ]);

        return {
            success: true,
            userId1,
            userId2,
            matchScore: Math.round(compatibility.score),
            matchScorePercentage: `${Math.round(compatibility.score)}%`,
            totalOverlapHours: Math.round(compatibility.totalOverlapHours * 10) / 10,
            overlappingTimes,
            user1AvailabilityCount: user1Data.availability.length,
            user2AvailabilityCount: user2Data.availability.length,
        };
    } catch (error) {
        throw new Error(`Schedule comparison failed: ${error.message}`);
    }
}

/**
 * Get all schedule matches for a user compared against multiple other users
 * @param {String} userId - User ID
 * @param {Array} otherUserIds - Array of other user IDs to compare
 * @returns {Object} - Matches sorted by score
 */


// Optimized version of findScheduleMatches in scheduleMatchService.js
async function findScheduleMatches(userId, otherUserIds) {
    const userAvailability = await getUserAvailability(userId); // Fetch current user ONCE

    // Fetch all others in parallel
    const matchPromises = otherUserIds.map(otherId => compareSchedules(userId, otherId, userAvailability));
    const results = await Promise.allSettled(matchPromises);

    return results
        .filter(r => r.status === 'fulfilled' && r.value.matchScore > 0)
        .map(r => r.value)
        .sort((a, b) => b.matchScore - a.matchScore);
}

export {
    getUserAvailability,
    compareSchedules,
    findScheduleMatches,
    convertEventsToAvailability,
};
