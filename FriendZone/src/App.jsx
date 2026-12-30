import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import { useState, useEffect } from "react";
import Login from "./login.jsx";
import Signup from "./components/signup.jsx";
import { api } from "./services/api.js";

const styles = `
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { background: #eeddc2ff; font-family: sans-serif; width: 100%; }

  .top-nav {
    width: 100vw;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px 0;
    background: #eed4ffff;
    gap: 40px;
  }

  .home-screen {
    background: #eed4ffff;
    font-family: 'DM Sans', sans-serif;
    min-height: calc(100vh - 80px);
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 100vw;
    padding-top: 40px;
  }

  .home-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 40px;
    width: 80%;
    max-width: 600px;
    margin-top: 20px;
  }

  .exploreButton {
    background-image: linear-gradient(to bottom right, #e97439ff, #b74bd7ff);
    border-radius: 40px;
    height: 250px;
    width: 100%;
    padding: 20px;
    display: grid;
    grid-template-rows: 1fr 1fr;
    align-items: center;
    justify-items: center;
    font-size: 18px;
    font-weight: bold;
    color: white;
    border: none;
    cursor: pointer;
  }

  .exploreButton:hover {
    filter: brightness(0.8);
  }
`;

const navLink = {
  textDecoration: "none",
  color: "black",
  fontWeight: "bold",
  fontSize: "18px",
};

const overlayStyle = {
  position: "fixed",
  top: 0,
  left: 0,
  width: "100vw",
  height: "100vh",
  backgroundColor: "rgba(0,0,0,0.4)",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  zIndex: 1000,
};

const popupStyle = {
  background: "#fff",
  padding: "30px",
  borderRadius: "12px",
  width: "400px",
  maxHeight: "85vh",
  overflowY: "auto",
};

function App() {
  const [showPopup, setShowPopup] = useState(false);

  return (
    <>
      <style>{styles}</style>

      <BrowserRouter>
        {/* NAVBAR */}
        <div className="top-nav">
          <h1 style={{ color: "#b74bd7ff" }}>FriendZone</h1>

          <nav style={{ display: "flex", gap: "20px" }}>
            <Link to="/home" style={navLink}>Home</Link>
            <Link to="/explore" style={navLink}>Explore</Link>
            <Link to="/profile" style={navLink}>Profile Settings</Link>
          </nav>
        </div>

        <Routes>
          <Route path="/login" element={<Login />} />

          <Route path="/" element={<Login />} />
          <Route path="/home" element={<Home />} />
          <Route
            path="/explore"
            element={<Explore showPopup={showPopup} setShowPopup={setShowPopup} />}
          />
          <Route path="/profile" element={<Profile />} />

          <Route path="/signup" element={<Signup />} />
        </Routes>
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.7.2/css/all.min.css"></link>


      </BrowserRouter>
    </>
  );
}

/* ---------------- PAGES ---------------- */

function Home() {
  return (
    <div className="home-screen" style={{ color: "#e97439" }}>
      <h1>Welcome Home</h1>
      <p>This is your dashboard.</p>
    </div>
  );
}

function Explore({ showPopup, setShowPopup }) {

  console.error('Rendering Explore component. showPopup:', showPopup);
  const [matches, setMatches] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [loading, setLoading] = useState(true);
  console.error('Loaded constants. showPopup:', showPopup);

  useEffect(() => {
    const fetchMatches = async () => {
      const userId = localStorage.getItem('userId');
      if (!userId) {
        console.warn('No userId found in localStorage');
        setLoading(false);
        return;
      }

      try {
        const response = await api.getMatches(userId); // PROBLEM STARTS HERE IN FRONTEND
        console.log('📍Fetched matches:', response.matches);
        setMatches(response.matches || []);
      } catch (error) {
        console.error('Failed to fetch matches:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchMatches();
  }, []);

  if (loading) {
    return (
      <div className="home-screen">
        <h1 style={{ color: "#e97439" }}>Explore</h1>
        <p style={{ color: "white", fontSize: "18px" }}>Loading matches...</p>
      </div>
    );
  }

  return (
    <div className="home-screen">
      <h1 style={{ color: "#e97439" }}>Explore</h1>

      {matches.length === 0 ? (
        <p style={{ color: "white", fontSize: "18px" }}>No matches found. Complete your profile to find compatible friends!</p>
      ) : (
        <div className="home-grid" style={{ color: "white" }}>
          {matches.map((match) => (
            <button
              key={match.id}
              className="exploreButton"
              onClick={() => {
                setSelectedUser(match);
                setShowPopup(true);
              }}
            >
              <i className="fa-solid fa-circle-user fa-5x"></i>
              <div>{match.name || 'Anonymous'}</div>
              <div style={{ fontSize: "14px", marginTop: "8px" }}>
                Compatibility: {match.finalScore || 0}%
              </div>
            </button>
          ))}
        </div>
      )}

      {
        showPopup && selectedUser && (
          <div style={overlayStyle} onClick={() => {
            setShowPopup(false);
            setSelectedUser(null);
          }}>
            <div style={{ ...popupStyle, color: "black" }} onClick={(e) => e.stopPropagation()}>
              <h2>Name: {selectedUser.name || 'Anonymous'}</h2>
              <h3>Email: {selectedUser.email || 'N/A'}</h3>
              <p><strong>Bio:</strong> {selectedUser.bio || 'No bio provided'}</p>
              <p><strong>MBTI:</strong> {selectedUser.mbti || 'N/A'}</p>

              <div style={{ marginTop: "15px" }}>
                <p><strong>Compatibility Score: {selectedUser.finalScore}%</strong></p>
                <p style={{ fontSize: "14px", marginTop: "5px" }}>
                  • Interests: {selectedUser.scores?.interest || 0}%<br />
                  • Schedule: {selectedUser.scores?.schedule || 0}%<br />
                  • MBTI: {selectedUser.scores?.mbti || 0}%
                </p>
              </div>

              {selectedUser.matchDetails?.commonInterests?.length > 0 && (
                <div style={{ marginTop: "15px" }}>
                  <p><strong>Common Interests:</strong></p>
                  <p>{selectedUser.matchDetails.commonInterests.join(', ')}</p>
                </div>
              )}

              {/* Show overlapping times if available */}
              {selectedUser.matchDetails?.overlappingSlots?.length > 0 && (
                <div style={{ marginTop: "15px" }}>
                  <p><strong>Times You're Both Available:</strong></p>
                  {selectedUser.matchDetails.overlappingSlots.map((slot, idx) => {
                    // Debug: Log the slot data to console (first slot only)
                    if (idx === 0) console.log('Overlapping slot data:', JSON.stringify(slot, null, 2));

                    let displayDay = slot.day || 'Unknown Day';

                    // Check if day is an ISO date (YYYY-MM-DD format) or a day name (Monday, Tuesday, etc.)
                    if (slot.day) {
                      if (slot.day.match(/^\d{4}-\d{2}-\d{2}$/)) {
                        // It's an ISO date (2026-03-05)
                        try {
                          const date = new Date(`${slot.day}T00:00:00`); // local time, not UTC
                          if (!isNaN(date.getTime())) {
                            const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
                            const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                            displayDay = `${dayNames[date.getDay()]}, ${monthNames[date.getMonth()]} ${date.getDate()}`;
                          }
                        } catch (e) {
                          console.error('Date parsing error:', e);
                        }
                      } else {
                        // It's already a day name (Monday, Tuesday, etc.) - use as is
                        displayDay = slot.day;
                      }
                    }

                    return (
                      <p key={idx} style={{ fontSize: "14px" }}>
                        {displayDay}: {slot.startTime || '??:??'} - {slot.endTime || '??:??'}
                      </p>
                    );
                  })}
                </div>
              )}

              {/* Show message if no calendar connected */}
              {(!selectedUser.matchDetails?.overlappingSlots || selectedUser.matchDetails.overlappingSlots.length === 0) && (
                <div style={{ marginTop: "15px" }}>
                  <p><strong>Times You're Both Available:</strong></p>
                  <p style={{ fontSize: "14px", color: "#999" }}>
                    {selectedUser.scores?.schedule === 0
                      ? "Connect your Google Calendars to see overlapping free time!"
                      : "No overlapping times found"}
                  </p>
                </div>
              )}

              <button
                onClick={() => {
                  setShowPopup(false);
                  setSelectedUser(null);
                }}
                style={{
                  marginTop: "20px",
                  padding: "10px 20px",
                  borderRadius: "8px",
                  border: "none",
                  background: "#e97439",
                  color: "white",
                  cursor: "pointer",
                }}
              >
                Close
              </button>
            </div>
          </div>
        )
      }
    </div>
  );
}

function Profile() {
  const [calendarStatus, setCalendarStatus] = useState('unknown');
  const [isConnecting, setIsConnecting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    // Check if just returned from OAuth (calendar=connected in URL)
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('calendar') === 'connected') {
      setShowSuccess(true);
      setCalendarStatus('connected');
      // Clean up URL
      window.history.replaceState({}, document.title, '/profile');

      // Hide success message after 5 seconds
      setTimeout(() => setShowSuccess(false), 5000);
    }

    // Check if calendar is already connected
    const checkCalendarStatus = async () => {
      const userId = localStorage.getItem('userId');
      if (userId) {
        try {
          const response = await api.getProfile(userId);
          if (response.user && response.user.calendarConnected) {
            setCalendarStatus('connected');
          } else {
            setCalendarStatus('not_connected');
          }
        } catch (error) {
          console.error('Failed to check calendar status:', error);
          setCalendarStatus('error');
        }
      }
    };

    checkCalendarStatus();
  }, []);

  const handleConnectCalendar = async () => {
    const userId = localStorage.getItem('userId');
    if (!userId) {
      alert('Please login first');
      return;
    }

    setIsConnecting(true);
    try {
      const response = await api.loginWithGoogle();
      if (response?.success) {
        setCalendarStatus('connected');
        setShowSuccess(true);
        window.history.replaceState({}, document.title, '/profile');
        setTimeout(() => setShowSuccess(false), 5000);
      } else {
        alert(response?.error || 'Google Calendar access is currently blocked. Please make sure your Google account is allowed for this app and try again.');
      }
    } catch (error) {
      console.error('Error connecting calendar:', error);
      alert('Failed to connect calendar');
    } finally {
      setIsConnecting(false);
    }
  };

  return (
    <div className="home-screen" style={{ color: "#e97439" }}>
      <h1>Profile Settings</h1>
      <p>Edit your info here.</p>

      {showSuccess && (
        <div style={{
          background: "#4CAF50",
          color: "white",
          padding: "15px 25px",
          borderRadius: "8px",
          marginTop: "20px",
          animation: "fadeIn 0.5s"
        }}>
          ✅ Calendar connected successfully! Schedule matching is now enabled.
        </div>
      )}

      <div style={{ marginTop: "30px" }}>
        <h2 style={{ fontSize: "20px", marginBottom: "15px" }}>Google Calendar Integration</h2>

        {calendarStatus === 'connected' ? (
          <div style={{
            background: "#4CAF50",
            color: "white",
            padding: "15px 25px",
            borderRadius: "8px",
            display: "inline-block"
          }}>
            ✅ Calendar Connected
          </div>
        ) : (
          <button
            onClick={handleConnectCalendar}
            disabled={isConnecting}
            style={{
              background: "linear-gradient(to right, #e97439ff, #b74bd7ff)",
              color: "white",
              border: "none",
              padding: "15px 30px",
              fontSize: "16px",
              fontWeight: "bold",
              borderRadius: "8px",
              cursor: isConnecting ? "not-allowed" : "pointer",
              opacity: isConnecting ? 0.6 : 1,
            }}
          >
            {isConnecting ? "Connecting..." : "📅 Connect Google Calendar"}
          </button>
        )}

        <p style={{ marginTop: "10px", fontSize: "14px", color: "#666" }}>
          Connect your calendar to enable schedule-based matching
        </p>
      </div>
    </div>
  );
}

export default App;