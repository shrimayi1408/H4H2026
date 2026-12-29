import { auth } from "../firebase.js"; // frontend Firebase config
import {
    signInWithPopup,
    GoogleAuthProvider,
    onAuthStateChanged,
    signOut
} from "firebase/auth";

const API_BASE_URL = 'http://localhost:5000/api';

export const api = {
    loginWithGoogle: async () => {
        try {
            const provider = new GoogleAuthProvider();
            provider.addScope('https://www.googleapis.com/auth/calendar.readonly');
            provider.addScope('https://www.googleapis.com/auth/userinfo.email');
            provider.addScope('https://www.googleapis.com/auth/userinfo.profile');

            const result = await signInWithPopup(auth, provider);
            const user = result.user;
            const credential = GoogleAuthProvider.credentialFromResult(result);
            const idToken = await user.getIdToken();

            // --- NEW: SEND DATA TO BACKEND ---
            // This registers the user and saves their calendar tokens
            await fetch(`${API_BASE_URL}/users`, { // Or your /users/login route
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userId: user.uid,
                    email: user.email,
                    name: user.displayName,
                    tokens: credential // This includes the access_token for the calendar
                }),
            });
            // ---------------------------------

            return {
                success: true,
                userId: user.uid,
                email: user.email,
                name: user.displayName,
                idToken,
                credential,
            };
        } catch (error) {
            console.error("Login error:", error);
            return { success: false, error: error.message };
        }
    },

    logout: async () => {
        try {
            await signOut(auth);
            return { success: true };
        } catch (error) {
            return { success: false, error: error.message };
        }
    },

    getCurrentUser: () => {
        return new Promise((resolve) => {
            onAuthStateChanged(auth, (user) => resolve(user));
        });
    },

    getMatches: async (userId) => {
        const response = await fetch(`${API_BASE_URL}/matches/${userId}`);
        return response.json();
    },

    getProfile: async (userId) => {
        const response = await fetch(`${API_BASE_URL}/users/${userId}`);
        return response.json();
    },

    updateProfile: async (userId, profileData) => {
        const response = await fetch(`${API_BASE_URL}/users`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId, ...profileData }),
        });
        return response.json();
    },

    compareSchedules: async (userId1, userId2) => {
        const response = await fetch(`${API_BASE_URL}/compare-schedules`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId1, userId2 }),
        });
        return response.json();
    },
    /*
    connectGoogleCalendar: async () => {
        try {
            const provider = new GoogleAuthProvider();
            provider.addScope('https://www.googleapis.com/auth/calendar.readonly');
            provider.addScope('https://www.googleapis.com/auth/userinfo.email');
            provider.addScope('https://www.googleapis.com/auth/userinfo.profile');

            const result = await signInWithPopup(auth, provider);
            const user = result.user;
            const credential = GoogleAuthProvider.credentialFromResult(result);
            const accessToken = credential?.accessToken || credential?.oauthAccessToken || result?._tokenResponse?.oauthAccessToken;
            const idToken = await user.getIdToken();

            await fetch(`${API_BASE_URL}/users`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userId: user.uid,
                    email: user.email,
                    name: user.displayName,
                    tokens: credential,
                    idToken,
                    accessToken,
                }),
            });

            return {
                success: true,
                userId: user.uid,
                email: user.email,
                name: user.displayName,
                accessToken,
                idToken,
                credential,
            };
        } catch (error) {
            console.error('Calendar connect error:', error);
            return { success: false, error: error.message };
        }
    },
    */
    // Get Google Calendar OAuth URL
    getCalendarAuthUrl: async (userId) => {
        const response = await fetch(`${API_BASE_URL}/calendar/auth?userId=${userId}`);
        return response.json();
    },
};

export default api;