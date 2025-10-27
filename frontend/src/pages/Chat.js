import React, { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import { getSocket } from "../services/socket";
import { getConversations, getMessages, searchUsers, sendFollowRequest, getSuggestedUsers, getPendingRequests, cancelFollowRequest, deleteConversation, recoverConversation } from "../services/api";
import "./Chat.css";

const Chat = () => {
  const { user, logout } = React.useContext(AuthContext);
  const [activeTab, setActiveTab] = useState("chat");
  const [conversations, setConversations] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [suggestedUsers, setSuggestedUsers] = useState([]);
  const [pendingRequestsCount, setPendingRequestsCount] = useState(0);
  const [unreadCounts, setUnreadCounts] = useState({});
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const emojiList = ["😀","😂","😍","😢","👍","🙏","🔥","🎉","😎","❤️"];
  const socket = getSocket();

  const [onlineUsers, setOnlineUsers] = useState(new Set());

  useEffect(() => {
    loadConversations();
    loadSuggestedUsers();
    loadPendingRequestsCount();
    
    // Check if URL has ?open=userId parameter or localStorage
    const params = new URLSearchParams(window.location.search);
    const openUserId = params.get('open') || localStorage.getItem('openChatWith');
    if (openUserId) {
      console.log("Opening chat with user:", openUserId);
      setTimeout(() => {
        loadMessages(openUserId);
      }, 500);
      localStorage.removeItem('openChatWith');
    }

    // Connect to socket and emit online status
    if (socket && user) {
      socket.emit('userConnected', user.id);
    }

    if (socket) {
      // Handle receiving messages
      socket.on("receiveMessage", (message) => {
        setMessages((prev) => [...prev, message]);
        
        // Update unread count
        setUnreadCounts((prev) => ({
          ...prev,
          [message.sender._id]: (prev[message.sender._id] || 0) + 1,
        }));

        // If user is currently viewing this chat, mark as seen
        if (selectedUser === message.sender._id) {
          socket.emit('messageStatus', {
            messageId: message._id,
            status: 'seen',
            receiverId: message.sender._id
          });
        } else {
          // Otherwise mark as delivered
          socket.emit('messageStatus', {
            messageId: message._id,
            status: 'delivered',
            receiverId: message.sender._id
          });
        }
        
        // Reload conversations to update last message
        loadConversations();
      });

      // Handle online status updates
      socket.on('userOnlineStatus', ({ userId, status }) => {
        setOnlineUsers(prev => {
          const newSet = new Set(prev);
          if (status === 'online') {
            newSet.add(userId);
          } else {
            newSet.delete(userId);
          }
          return newSet;
        });
      });

      // Handle message status updates
      socket.on('messageStatusUpdate', ({ messageId, status }) => {
        setMessages(prev => prev.map(msg => 
          msg._id === messageId ? { ...msg, status } : msg
        ));
      });

      socket.on("newFollowRequest", (data) => {
        const notificationsEnabled = localStorage.getItem('notificationsEnabled') !== 'false';
        if (notificationsEnabled) {
          alert(`New follow request from ${data.from}! Check your Profile to accept or reject.`);
        }
        loadPendingRequestsCount();
      });

      // Listen for data updates
      socket.on("userDataUpdated", (data) => {
        console.log("Data updated from backend:", data);
        loadConversations();
        loadPendingRequestsCount();
        loadSuggestedUsers();
      });
    }

    return () => {
      if (socket) {
        socket.off("receiveMessage");
        socket.off("newFollowRequest");
        socket.off("userDataUpdated");
      }
    };
  }, [socket]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const loadConversations = async () => {
    try {
      const response = await getConversations();
      setConversations(response.data);
      
      // Calculate unread counts
      const unreadMap = {};
      response.data.forEach((conv) => {
        unreadMap[conv.user.id] = conv.unreadCount || 0;
      });
      setUnreadCounts(unreadMap);
    } catch (error) {
      console.error("Failed to load conversations:", error);
    }
  };

  const loadSuggestedUsers = async () => {
    try {
      const response = await getSuggestedUsers();
      setSuggestedUsers(response.data);
    } catch (error) {
      console.error("Failed to load suggested users:", error);
    }
  };

  const loadPendingRequestsCount = async () => {
    try {
      const response = await getPendingRequests();
      setPendingRequestsCount(response.data.length);
    } catch (error) {
      console.error("Failed to load pending requests count:", error);
    }
  };

  const loadMessages = async (userId) => {
    try {
      const response = await getMessages(userId);
      setMessages(response.data);
      setSelectedUser(userId);
      
      // Clear unread count for this user
      setUnreadCounts((prev) => ({
        ...prev,
        [userId]: 0,
      }));
      
      // Force scroll to bottom and focus input
      setTimeout(() => {
        scrollToBottom();
        inputRef.current?.focus();
      }, 100);
    } catch (error) {
      console.error("Failed to load messages:", error);
      setSelectedUser(null);
      setMessages([]);
    }
  };

  const loadPendingRequests = async () => {
    try {
      // This would be implemented if you add the endpoint
    } catch (error) {
      console.error("Failed to load pending requests:", error);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    try {
      const response = await searchUsers(searchQuery);
      setSearchResults(response.data);
    } catch (error) {
      console.error("Search failed:", error);
    }
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedUser) return;

    if (socket) {
      socket.emit("sendMessage", {
        receiverId: selectedUser,
        content: newMessage,
      });
      setNewMessage("");
    }
  };

  const handleFollowRequest = async (userId) => {
    try {
      await sendFollowRequest(userId);
      if (socket) {
        socket.emit("followRequestSent", { receiverId: userId });
      }
      alert("Follow request sent!");
      // Refresh suggestions
      loadSuggestedUsers();
      // Refresh search results to show updated status
      if (activeTab === "search" && searchQuery) {
        handleSearch();
      }
    } catch (error) {
      alert(error.response?.data?.message || "Failed to send request");
    }
  };

  const handleCancelRequest = async (userId) => {
    try {
      await cancelFollowRequest(userId);
      alert("Request cancelled!");
      // Refresh suggestions
      loadSuggestedUsers();
      // Refresh search results to show updated status
      if (activeTab === "search" && searchQuery) {
        handleSearch();
      }
    } catch (error) {
      alert(error.response?.data?.message || "Failed to cancel request");
    }
  };

  const handleDeleteConversation = async (e, userId) => {
    e.stopPropagation();
    if (!window.confirm("Clear all messages with this user for you? You can recover them later.")) return;
    try {
      await deleteConversation(userId);
      // refresh list
      await loadConversations();
      if (selectedUser === userId) {
        setMessages([]);
      }
      alert("Conversation cleared");
    } catch (error) {
      console.error(error);
      alert("Failed to clear conversation");
    }
  };

  const handleRecoverConversation = async (e, userId) => {
    e.stopPropagation();
    if (!window.confirm("Recover the cleared messages for this conversation?")) return;
    try {
      await recoverConversation(userId);
      await loadConversations();
      if (selectedUser === userId) {
        // reload messages after recover
        await loadMessages(userId);
      }
      alert("Conversation recovered");
    } catch (error) {
      console.error(error);
      alert("Failed to recover conversation");
    }
  };

  return (
    <div className="chat-container">
      <div className="chat-sidebar">
        <div className="sidebar-header">
          <h2>{user?.username}</h2>
          <div className="header-actions">
            <Link to="/profile" className="btn btn-outline profile-link">
              Profile
              {pendingRequestsCount > 0 && (
                <span className="badge">{pendingRequestsCount}</span>
              )}
            </Link>
            <button onClick={logout} className="btn btn-secondary">
              Logout
            </button>
          </div>
        </div>

        <div className="sidebar-tabs">
          <button
            className={activeTab === "chat" ? "active" : ""}
            onClick={() => setActiveTab("chat")}
          >
            Chats
          </button>
          <button
            className={activeTab === "suggestions" ? "active" : ""}
            onClick={() => {
              setActiveTab("suggestions");
              loadSuggestedUsers();
            }}
          >
            Suggested
          </button>
          <button
            className={activeTab === "search" ? "active" : ""}
            onClick={() => setActiveTab("search")}
          >
            Search
          </button>
        </div>

        {activeTab === "chat" && (
          <div className="conversations-list">
            {conversations.length === 0 ? (
              <div className="empty-state">No conversations yet</div>
            ) : (
              conversations.map((conv) => (
                <div
                  key={conv.user.id}
                  className={`conversation-item ${
                    selectedUser && selectedUser.toString() === conv.user.id.toString() ? "active" : ""
                  }`}
                  onClick={() => loadMessages(conv.user.id)}
                >
                  <div className="avatar">
                    {conv.user.username.charAt(0).toUpperCase()}
                  </div>
                  <div className="conversation-info" style={{ flex: 1 }}>
                    <div className="conversation-name">
                      {conv.user.firstName} {conv.user.lastName}
                      {unreadCounts[conv.user.id] > 0 && (
                        <span className="unread-badge">{unreadCounts[conv.user.id]}</span>
                      )}
                      <div className={`online-indicator ${onlineUsers.has(conv.user.id) ? '' : 'offline-indicator'}`} 
                           title={onlineUsers.has(conv.user.id) ? 'Online' : 'Offline'}></div>
                    </div>
                    <div className="conversation-last-message">
                      {conv.lastMessage.isSender && "You: "}
                      {conv.lastMessage.content}
                    </div>
                  </div>
                  <div className="conversation-actions">
                    {conv.isDeletedForMe ? (
                      <button
                        className="btn-recover"
                        onClick={(e) => handleRecoverConversation(e, conv.user.id)}
                        title="Recover"
                      >
                        Restore
                      </button>
                    ) : (
                      <button
                        className="btn-delete"
                        onClick={(e) => handleDeleteConversation(e, conv.user.id)}
                        title="Clear Chat"
                      >
                        🗑️
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === "suggestions" && (
          <div className="search-container">
            <div className="section-header">
              <h3>Suggested Users</h3>
              <button onClick={loadSuggestedUsers} className="btn btn-secondary" style={{ fontSize: '12px', padding: '5px 10px' }}>
                Refresh
              </button>
            </div>

            <div className="search-results">
              {suggestedUsers.length === 0 ? (
                <div className="empty-state">No suggestions available</div>
              ) : (
                suggestedUsers.map((result) => (
                  <div key={result.id} className="search-result-item">
                    <div className="avatar">
                      {result.username.charAt(0).toUpperCase()}
                    </div>
                    <div className="search-result-info">
                      <div className="search-result-name">
                        {result.firstName} {result.lastName}
                      </div>
                      <div className="search-result-username">@{result.username}</div>
                      <div className="search-result-followers">{result.followers} followers</div>
                    </div>
                    <div className="result-actions">
                      {result.isFollowing ? (
                        <button className="btn btn-secondary" disabled>
                          Following
                        </button>
                      ) : result.hasRequested ? (
                        <button
                          className="btn btn-danger"
                          onClick={() => handleCancelRequest(result.id)}
                        >
                          Cancel Request
                        </button>
                      ) : (
                        <button
                          className="btn btn-primary"
                          onClick={() => handleFollowRequest(result.id)}
                        >
                          Follow
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === "search" && (
          <div className="search-container">
            <div className="search-box">
              <input
                type="text"
                placeholder="Search users..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && handleSearch()}
              />
              <button onClick={handleSearch} className="btn btn-primary">
                Search
              </button>
            </div>

            <div className="search-results">
              {searchResults.map((result) => (
                <div key={result.id} className="search-result-item">
                  <div className="avatar">
                    {result.username.charAt(0).toUpperCase()}
                  </div>
                  <div className="search-result-info">
                    <div className="search-result-name">
                      {result.firstName} {result.lastName}
                    </div>
                    <div className="search-result-username">@{result.username}</div>
                  </div>
                  <div className="result-actions">
                    {result.isFollowing ? (
                      <button className="btn btn-secondary" disabled>
                        Following
                      </button>
                    ) : result.hasRequested ? (
                      <button
                        className="btn btn-danger"
                        onClick={() => handleCancelRequest(result.id)}
                      >
                        Cancel Request
                      </button>
                    ) : (
                      <button
                        className="btn btn-primary"
                        onClick={() => handleFollowRequest(result.id)}
                      >
                        Follow
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="chat-main">
        {selectedUser ? (
          <>
            <div className="chat-messages">
              {messages.map((msg) => (
                <div
                  key={msg._id}
                  className={`message ${
                    msg.sender._id === user?.id ? "sent" : "received"
                  }`}
                >
                  <div className="message-content">{msg.content}</div>
                  <div className="message-footer">
                    <div className="message-time">
                      {new Date(msg.createdAt).toLocaleTimeString()}
                    </div>
                    {msg.sender._id === user?.id && (
                      <div className="message-status">
                        {msg.status === 'sent' && <span title="Sent">✓</span>}
                        {msg.status === 'delivered' && <span title="Delivered">✓✓</span>}
                        {msg.status === 'seen' && <span title="Seen" className="seen">✓✓</span>}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
            <form className="chat-input-form" onSubmit={handleSendMessage}>
              <div className="emoji-container">
                <button
                  type="button"
                  className="emoji-button"
                  onClick={(e) => {
                    e.preventDefault();
                    setShowEmojiPicker((s) => !s);
                    // focus the input when opening
                    setTimeout(() => inputRef.current?.focus(), 0);
                  }}
                  title="Insert emoji"
                >
                  😊
                </button>
                {showEmojiPicker && (
                  <div className="emoji-picker" onMouseLeave={() => setShowEmojiPicker(false)}>
                    {emojiList.map((em) => (
                      <button
                        key={em}
                        type="button"
                        className="emoji-item"
                        onClick={(ev) => {
                          ev.preventDefault();
                          setNewMessage((prev) => (prev ? prev + em : em));
                          // keep the picker open briefly then focus
                          setTimeout(() => inputRef.current?.focus(), 0);
                        }}
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <input
                ref={inputRef}
                type="text"
                placeholder="Type a message..."
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                className="chat-input"
              />
              <button type="submit" className="btn btn-primary">
                Send
              </button>
            </form>
          </>
        ) : (
          <div className="no-chat-selected">
            <h3>Select a conversation to start chatting</h3>
          </div>
        )}
      </div>
    </div>
  );
};

export default Chat;

