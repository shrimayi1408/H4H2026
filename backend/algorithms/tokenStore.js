// tokenStore.js - Firebase-based token storage for Google Calendar OAuth
import { db } from '../firebase.js';

/**
 * Save Google Calendar OAuth tokens to user's Firestore document
 * @param {string} userId - The user's ID
 * @param {Object} tokens - OAuth tokens from Google (access_token, refresh_token, expiry_date, etc.)
 */
async function saveTokens(userId, tokens) {
  try {
    // merge: true creates the document if needed and keeps its other fields
    await db.collection('users').doc(userId).set({
      googleCalendarTokens: tokens,
      calendarConnected: true,
      calendarLastUpdated: new Date().toISOString()
    }, { merge: true });

    console.log(`Saved Google Calendar tokens for user ${userId}`);
    return true;
  } catch (error) {
    console.error('Error saving tokens to Firebase:', error);
    throw error;
  }
}

/**
 * Retrieve Google Calendar OAuth tokens from user's Firestore document
 * @param {string} userId - The user's ID
 * @returns {Object|null} OAuth tokens or null if not found
 */
async function getTokens(userId) {
  try {
    const userSnap = await db.collection('users').doc(userId).get();

    if (userSnap.exists) {
      const userData = userSnap.data();
      return userData.googleCalendarTokens || null;
    }

    return null;
  } catch (error) {
    console.error('Error retrieving tokens from Firebase:', error);
    return null;
  }
}

export { saveTokens, getTokens };
