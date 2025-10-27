import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import {
  getPendingRequests,
  acceptFollowRequest,
  rejectFollowRequest,
  getSentRequests,
  getFollowingUsers,
  getFollowers,
  unfollowUser,
  cancelFollowRequest,
} from "../services/api";
import { getSocket } from "../services/socket";
import ThemeToggle from "../components/ThemeToggle";
import { LoadingSpinner } from "../components/Loading";
import "./Profile.css";

const Profile = () => {
  const { user, logout } = React.useContext(AuthContext);
  const [activeTab, setActiveTab] = useState("following");
  const [pendingRequests, setPendingRequests] = useState([]);
  const [sentRequests, setSentRequests] = useState([]);
  const [followingUsers, setFollowingUsers] = useState([]);
  const [followers, setFollowers] = useState([]);
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    localStorage.getItem('notificationsEnabled') !== 'false'
  );
  const socket = getSocket();

  useEffect(() => {
    loadRequests();
  }, []);

  useEffect(() => {
    if (socket) {
      socket.on("newFollowRequest", (data) => {
        console.log("New follow request received:", data);
        loadRequests();
      });
      
      socket.on("followRequestAccepted", (data) => {
        console.log("Follow request accepted:", data);
        loadRequests();
      });
      
      socket.on("followRequestRejected", (data) => {
        console.log("Follow request rejected:", data);
        loadRequests();
      });

      // Listen for follow/unfollow events
      socket.on("userFollowed", () => {
        console.log("User followed someone");
        loadRequests();
      });

      socket.on("userUnfollowed", () => {
        console.log("User unfollowed someone");
        loadRequests();
      });

      // Listen for real-time data updates from backend
      socket.on("userDataUpdated", (data) => {
        console.log("Data updated from backend:", data);
        loadRequests(); // Refresh all data
      });
    }

    return () => {
      if (socket) {
        socket.off("newFollowRequest");
        socket.off("followRequestAccepted");
        socket.off("followRequestRejected");
        socket.off("userFollowed");
        socket.off("userUnfollowed");
        socket.off("userDataUpdated");
      }
    };
  }, [socket]);

  const loadRequests = async () => {
    try {
      const pendingRes = await getPendingRequests();
      const sentRes = await getSentRequests();
      const followingRes = await getFollowingUsers();
      const followersRes = await getFollowers();
      setPendingRequests(pendingRes.data);
      setSentRequests(sentRes.data);
      setFollowingUsers(followingRes.data);
      setFollowers(followersRes.data);
    } catch (error) {
      console.error("Failed to load requests:", error);
    }
  };

  const handleAccept = async (userId) => {
    try {
      await acceptFollowRequest(userId);
      if (socket) {
        socket.emit("followRequestAccepted", { requesterId: userId });
      }
      loadRequests();
      alert("Follow request accepted!");
    } catch (error) {
      alert("Failed to accept request");
    }
  };

  const handleReject = async (userId) => {
    try {
      await rejectFollowRequest(userId);
      if (socket) {
        socket.emit("followRequestRejected", { requesterId: userId });
      }
      loadRequests();
      alert("Follow request rejected");
    } catch (error) {
      alert("Failed to reject request");
    }
  };

  const handleCancelSentRequest = async (userId) => {
    try {
      await cancelFollowRequest(userId);
      loadRequests();
      alert("Sent request cancelled");
    } catch (error) {
      console.error(error);
      alert("Failed to cancel sent request");
    }
  };

  const toggleNotifications = () => {
    const newValue = !notificationsEnabled;
    setNotificationsEnabled(newValue);
    localStorage.setItem('notificationsEnabled', newValue);
  };

  const handleUnfollow = async (userId) => {
    if (window.confirm("Are you sure you want to unfollow this user?")) {
      try {
        await unfollowUser(userId);
        if (socket) {
          socket.emit("userUnfollowed", { userId });
        }
        loadRequests();
        alert("Unfollowed successfully");
      } catch (error) {
        alert("Failed to unfollow");
      }
    }
  };

  const handleChatClick = (userId, e) => {
    if (e) e.preventDefault();
    // Store the userId to open in chat
    localStorage.setItem('openChatWith', userId);
    window.location.href = '/chat';
  };

  return (
    <div className="profile-container">
      <div className="profile-header">
        <h1>{user?.username}</h1>
        <div className="header-actions">
          <ThemeToggle />
          <Link to="/chat" className="btn btn-outline">
            Back to Chat
          </Link>
          <button onClick={logout} className="btn btn-secondary">
            Logout
          </button>
        </div>
      </div>

      <div className="profile-stats">
        <div className="stat clickable-stat" onClick={() => setActiveTab("following")}>
          <div className="stat-number">{followingUsers.length}</div>
          <div className="stat-label">Following</div>
        </div>
        <div className="stat clickable-stat" onClick={() => setActiveTab("followers")}>
          <div className="stat-number">{followers.length}</div>
          <div className="stat-label">Followers</div>
        </div>
        <div className="stat clickable-stat" onClick={() => setActiveTab("requests")}>
          <div className="stat-number">{pendingRequests.length + sentRequests.length}</div>
          <div className="stat-label">Requests</div>
        </div>
      </div>

      <div className="notification-settings">
        <div className="notification-toggle">
          <label>Notifications:</label>
          <button 
            onClick={toggleNotifications}
            className={`toggle-btn ${notificationsEnabled ? 'on' : 'off'}`}
          >
            <span className="toggle-slider"></span>
            <span className="toggle-text">{notificationsEnabled ? 'ON' : 'OFF'}</span>
          </button>
        </div>
        <p className="notification-hint">
          {notificationsEnabled 
            ? 'You will receive alerts when someone sends you a follow request'
            : 'Notifications are disabled. You won\'t see alert popups.'}
        </p>
      </div>

     { /*<div className="profile-tabs">
        <button
          className={activeTab === "followers" ? "active" : ""}
          onClick={() => setActiveTab("followers")}
        >
          Followers ({followers.length})
        </button>
        <button
          className={activeTab === "following" ? "active" : ""}
          onClick={() => setActiveTab("following")}
        >
          Following ({followingUsers.length})
        </button>
        <button
          className={activeTab === "requests" ? "active" : ""}
          onClick={() => setActiveTab("requests")}
        >
          Requests ({pendingRequests.length + sentRequests.length})
        </button>
      </div>*/}

      <div className="requests-list">
        {activeTab === "followers" && (
          <>
            {followers.length === 0 ? (
              <div className="empty-state">No followers yet</div>
            ) : (
              followers.map((user) => (
                <div key={user._id} className="request-item following-item">
                  <div className="request-left">
                    <div className="avatar">
                      {user.username.charAt(0).toUpperCase()}
                    </div>
                    <div className="request-info">
                      <div className="request-name">
                        {user.firstName} {user.lastName}
                      </div>
                      <div className="request-username">@{user.username}</div>
                    </div>
                  </div>
                  <div className="request-actions">
                    <button
                      className="btn btn-primary"
                      onClick={(e) => handleChatClick(user._id, e)}
                    >
                      💬 Chat
                    </button>
                  </div>
                </div>
              ))
            )}
          </>
        )}

        {activeTab === "following" && (
          <>
            {followingUsers.length === 0 ? (
              <div className="empty-state">Not following anyone yet</div>
            ) : (
              followingUsers.map((user) => (
                <div key={user._id} className="request-item following-item">
                  <div className="request-left">
                    <div className="avatar">
                      {user.username.charAt(0).toUpperCase()}
                    </div>
                    <div className="request-info">
                      <div className="request-name">
                        {user.firstName} {user.lastName}
                      </div>
                      <div className="request-username">@{user.username}</div>
                    </div>
                  </div>
                  <div className="request-actions">
                    <button
                      className="btn btn-primary"
                      onClick={(e) => handleChatClick(user._id, e)}
                    >
                      💬 Chat
                    </button>
                    <button
                      className="btn btn-danger"
                      onClick={() => handleUnfollow(user._id)}
                    >
                      Unfollow
                    </button>
                  </div>
                </div>
              ))
            )}
          </>
        )}

        {activeTab === "requests" && (
          <>
            <h3>Incoming Requests</h3>
            {pendingRequests.length === 0 ? (
              <div className="empty-state">No incoming requests</div>
            ) : (
              pendingRequests.map((req) => (
                <div key={req._id} className="request-item">
                  <div className="avatar">
                    {req.username.charAt(0).toUpperCase()}
                  </div>
                  <div className="request-info">
                    <div className="request-name">
                      {req.firstName} {req.lastName}
                    </div>
                    <div className="request-username">@{req.username}</div>
                  </div>
                  <div className="request-actions">
                    <button
                      className="btn btn-success"
                      onClick={() => handleAccept(req._id)}
                    >
                      Accept
                    </button>
                    <button
                      className="btn btn-danger"
                      onClick={() => handleReject(req._id)}
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))
            )}

            <h3>Sent Requests</h3>
            {sentRequests.length === 0 ? (
              <div className="empty-state">No sent requests</div>
            ) : (
              sentRequests.map((req) => (
                <div key={req._id} className="request-item">
                  <div className="avatar">
                    {req.username.charAt(0).toUpperCase()}
                  </div>
                  <div className="request-info">
                    <div className="request-name">
                      {req.firstName} {req.lastName}
                    </div>
                    <div className="request-username">@{req.username}</div>
                  </div>
                  <div className="request-actions">
                    <button className="btn btn-secondary" disabled>
                      Pending
                    </button>
                    <button className="btn btn-danger" onClick={() => handleCancelSentRequest(req._id)}>
                      Cancel
                    </button>
                  </div>
                </div>
              ))
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default Profile;
