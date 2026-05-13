import React, { useState, useEffect } from 'react';
import { auth } from './services/firebase';
import AuthService from './services/authService';
import TravelService from './services/travelService';
import ChatService from './services/chatServices.js';
import './App.css';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentView, setCurrentView] = useState('home');
  
  // Auth form data
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    displayName: '',
    age: '',
    location: '',
    travelStyle: 'Adventure'
  });
  
  // Chat state variables
  const [currentChatRoom, setCurrentChatRoom] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [userChatRooms, setUserChatRooms] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);
  
  // Travel plan form data
  const [travelPlanData, setTravelPlanData] = useState({
    title: '',
    destination: '',
    startDate: '',
    endDate: '',
    budget: '',
    travelStyle: 'Adventure',
    maxParticipants: '4',
    description: '',
    activities: ''
  });
  
  const [userTravelPlans, setUserTravelPlans] = useState([]);
  const [allTravelPlans, setAllTravelPlans] = useState([]);
  const [authLoading, setAuthLoading] = useState(false);
  const [planLoading, setPlanLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const unsubscribe = AuthService.onAuthStateChange((user) => {
      setUser(user);
      setLoading(false);
      if (user) {
        setCurrentView('dashboard');
        loadUserTravelPlans(user.uid);
        loadUserChatRooms(user.uid);
      } else {
        setCurrentView('home');
      }
    });
    return () => unsubscribe();
  }, []);

  const loadUserTravelPlans = async (userId) => {
    const result = await TravelService.getUserTravelPlans(userId);
    if (result.success) {
      setUserTravelPlans(result.plans);
    }
  };

  // Chat functions
  const loadUserChatRooms = async (userId) => {
    const result = await ChatService.getUserChatRooms(userId);
    if (result.success) {
      setUserChatRooms(result.chatRooms);
    }
  };

  const openChat = (chatRoomId) => {
    setCurrentChatRoom(chatRoomId);
    setCurrentView('chat');
    
    const unsubscribe = ChatService.onMessagesChange(chatRoomId, (snapshot) => {
      const messageList = [];
      snapshot.forEach((doc) => {
        messageList.push({ id: doc.id, ...doc.data() });
      });
      setMessages(messageList);
    });
    
    return unsubscribe;
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !currentChatRoom) return;
    
    setChatLoading(true);
    const result = await ChatService.sendMessage(
      currentChatRoom,
      user.uid,
      user.displayName || user.email,
      newMessage.trim()
    );
    
    if (result.success) {
      setNewMessage('');
    } else {
      alert('Error sending message: ' + result.error);
    }
    setChatLoading(false);
  };

  const startChatWithUser = async (otherUserId, otherUserName, travelPlanId = null) => {
    const participants = [user.uid, otherUserId];
    const result = await ChatService.createChatRoom(participants, travelPlanId);
    
    if (result.success) {
      openChat(result.chatRoomId);
      loadUserChatRooms(user.uid);
    } else {
      alert('Error creating chat: ' + result.error);
    }
  };

  const loadAllTravelPlans = async () => {
    const result = await TravelService.getAllTravelPlans();
    if (result.success) {
      setAllTravelPlans(result.plans);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    setError('');
    
    const result = await AuthService.loginUser(formData.email, formData.password);
    
    if (result.success) {
      setUser(result.user);
      setCurrentView('dashboard');
      setFormData({ email: '', password: '', displayName: '', age: '', location: '', travelStyle: 'Adventure' });
    } else {
      setError(result.error);
    }
    
    setAuthLoading(false);
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    setError('');
    
    const result = await AuthService.registerUser(formData);
    
    if (result.success) {
      setUser(result.user);
      setCurrentView('dashboard');
      setFormData({ email: '', password: '', displayName: '', age: '', location: '', travelStyle: 'Adventure' });
    } else {
      setError(result.error);
    }
    
    setAuthLoading(false);
  };

  const handleCreateTravelPlan = async (e) => {
    e.preventDefault();
    setPlanLoading(true);
    setError('');
    
    const planDataWithUser = {
      ...travelPlanData,
      creatorId: user.uid,
      creatorName: user.displayName || user.email,
      budget: parseFloat(travelPlanData.budget) || 0,
      maxParticipants: parseInt(travelPlanData.maxParticipants) || 4
    };
    
    const result = await TravelService.createTravelPlan(planDataWithUser);
    
    if (result.success) {
      setTravelPlanData({
        title: '', destination: '', startDate: '', endDate: '', 
        budget: '', travelStyle: 'Adventure', maxParticipants: '4', 
        description: '', activities: ''
      });
      setCurrentView('dashboard');
      loadUserTravelPlans(user.uid);
      alert('🎉 Travel plan created successfully!');
    } else {
      setError(result.error);
    }
    
    setPlanLoading(false);
  };

  const handleLogout = async () => {
    await AuthService.logoutUser();
    setUser(null);
    setCurrentView('home');
    setUserTravelPlans([]);
    setUserChatRooms([]);
  };

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleTravelPlanInputChange = (e) => {
    setTravelPlanData({
      ...travelPlanData,
      [e.target.name]: e.target.value
    });
  };

  if (loading) {
    return (
      <div className="App">
        <header className="App-header">
          <h1>🌐 TravelConnect</h1>
          <div style={{ marginTop: '20px' }}>
            <div style={{ 
              width: '50px', 
              height: '50px', 
              border: '3px solid #f3f3f3',
              borderTop: '3px solid #3498db',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
              margin: '0 auto'
            }}></div>
            <p style={{ marginTop: '20px' }}>Loading...</p>
          </div>
        </header>
      </div>
    );
  }

  // Home View
  if (currentView === 'home') {
    return (
      <div className="App">
        <header className="App-header">
          <h1>🌐 TravelConnect</h1>
          <p style={{ fontSize: '18px', marginBottom: '30px' }}>
            Connect with Perfect Travel Companions Worldwide!
          </p>
          
          <div style={{ 
            backgroundColor: 'rgba(255, 255, 255, 0.1)',
            borderRadius: '15px',
            padding: '30px',
            maxWidth: '500px',
            marginBottom: '30px'
          }}>
            <h2>🌟 Welcome to TravelConnect</h2>
            <p>Connect with like-minded travelers, plan amazing trips, and explore the world together!</p>
            
            <div style={{ marginTop: '30px' }}>
              <button 
                onClick={() => setCurrentView('login')}
                style={{ 
                  margin: '10px',
                  padding: '15px 30px',
                  backgroundColor: '#007bff',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '16px',
                  cursor: 'pointer'
                }}
              >
                🔐 Login
              </button>
              
              <button 
                onClick={() => setCurrentView('register')}
                style={{ 
                  margin: '10px',
                  padding: '15px 30px',
                  backgroundColor: '#28a745',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '16px',
                  cursor: 'pointer'
                }}
              >
                🆕 Sign Up
              </button>
            </div>
          </div>

          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '15px',
            maxWidth: '600px'
          }}>
            <div style={{ 
              backgroundColor: 'rgba(0, 123, 255, 0.2)', 
              padding: '15px', 
              borderRadius: '10px',
              textAlign: 'center'
            }}>
              <h3>🗺️ Plan</h3>
              <p>Create detailed trip itineraries</p>
            </div>
            
            <div style={{ 
              backgroundColor: 'rgba(40, 167, 69, 0.2)', 
              padding: '15px', 
              borderRadius: '10px',
              textAlign: 'center'
            }}>
              <h3>🤝 Connect</h3>
              <p>Find compatible travel companions</p>
            </div>
            
            <div style={{ 
              backgroundColor: 'rgba(255, 193, 7, 0.2)', 
              padding: '15px', 
              borderRadius: '10px',
              textAlign: 'center'
            }}>
              <h3>💬 Chat</h3>
              <p>Communicate and coordinate trips</p>
            </div>
          </div>
        </header>
      </div>
    );
  }

  // Login View
  if (currentView === 'login') {
    return (
      <div className="App">
        <div style={{ 
          maxWidth: '400px', 
          margin: '50px auto', 
          padding: '30px',
          backgroundColor: 'rgba(255, 255, 255, 0.95)',
          borderRadius: '15px',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
          color: '#333'
        }}>
          <h2 style={{ textAlign: 'center', marginBottom: '30px', color: '#333' }}>
            🔐 Login to TravelConnect
          </h2>
          
          <form onSubmit={handleLogin}>
            <div style={{ marginBottom: '20px' }}>
              <input
                type="email"
                name="email"
                placeholder="Email Address"
                value={formData.email}
                onChange={handleInputChange}
                required
                style={{ 
                  width: '100%', 
                  padding: '15px', 
                  borderRadius: '8px', 
                  border: '2px solid #ddd',
                  fontSize: '16px',
                  boxSizing: 'border-box',
                  outline: 'none'
                }}
              />
            </div>
            
            <div style={{ marginBottom: '20px' }}>
              <input
                type="password"
                name="password"
                placeholder="Password"
                value={formData.password}
                onChange={handleInputChange}
                required
                style={{ 
                  width: '100%', 
                  padding: '15px', 
                  borderRadius: '8px', 
                  border: '2px solid #ddd',
                  fontSize: '16px',
                  boxSizing: 'border-box',
                  outline: 'none'
                }}
              />
            </div>
            
            {error && (
              <div style={{ 
                color: '#dc3545', 
                marginBottom: '20px',
                padding: '12px',
                backgroundColor: '#f8d7da',
                borderRadius: '8px',
                border: '1px solid #f5c6cb',
                textAlign: 'center'
              }}>
                {error}
              </div>
            )}
            
            <button 
              type="submit" 
              disabled={authLoading}
              style={{ 
                width: '100%', 
                padding: '15px', 
                backgroundColor: authLoading ? '#6c757d' : '#007bff', 
                color: 'white', 
                border: 'none', 
                borderRadius: '8px',
                fontSize: '16px',
                cursor: authLoading ? 'not-allowed' : 'pointer',
                marginBottom: '20px'
              }}
            >
              {authLoading ? '🔄 Logging in...' : '🚀 Login'}
            </button>
          </form>
          
          <div style={{ textAlign: 'center' }}>
            <button 
              onClick={() => setCurrentView('register')}
              style={{ 
                background: 'none', 
                border: 'none', 
                color: '#007bff', 
                cursor: 'pointer',
                fontSize: '14px',
                textDecoration: 'underline',
                marginRight: '15px'
              }}
            >
              Don't have an account? Sign Up
            </button>
            
            <button 
              onClick={() => setCurrentView('home')}
              style={{ 
                background: 'none', 
                border: 'none', 
                color: '#6c757d', 
                cursor: 'pointer',
                fontSize: '14px',
                textDecoration: 'underline'
              }}
            >
              ← Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Register View
  if (currentView === 'register') {
    return (
      <div className="App">
        <div style={{ 
          maxWidth: '400px', 
          margin: '50px auto', 
          padding: '30px',
          backgroundColor: 'rgba(255, 255, 255, 0.95)',
          borderRadius: '15px',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
          color: '#333'
        }}>
          <h2 style={{ textAlign: 'center', marginBottom: '30px', color: '#333' }}>
            🌐 Join TravelConnect
          </h2>
          
          <form onSubmit={handleRegister}>
            <div style={{ marginBottom: '15px' }}>
              <input
                type="text"
                name="displayName"
                placeholder="Your Name"
                value={formData.displayName}
                onChange={handleInputChange}
                required
                style={{ 
                  width: '100%', 
                  padding: '12px', 
                  borderRadius: '8px', 
                  border: '2px solid #ddd',
                  fontSize: '16px',
                  boxSizing: 'border-box',
                  outline: 'none'
                }}
              />
            </div>
            
            <div style={{ marginBottom: '15px' }}>
              <input
                type="email"
                name="email"
                placeholder="Email Address"
                value={formData.email}
                onChange={handleInputChange}
                required
                style={{ 
                  width: '100%', 
                  padding: '12px', 
                  borderRadius: '8px', 
                  border: '2px solid #ddd',
                  fontSize: '16px',
                  boxSizing: 'border-box',
                  outline: 'none'
                }}
              />
            </div>
            
            <div style={{ marginBottom: '15px' }}>
              <input
                type="password"
                name="password"
                placeholder="Password (min 6 characters)"
                value={formData.password}
                onChange={handleInputChange}
                required
                minLength={6}
                style={{ 
                  width: '100%', 
                  padding: '12px', 
                  borderRadius: '8px', 
                  border: '2px solid #ddd',
                  fontSize: '16px',
                  boxSizing: 'border-box',
                  outline: 'none'
                }}
              />
            </div>
            
            <div style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
              <input
                type="number"
                name="age"
                placeholder="Age"
                value={formData.age}
                onChange={handleInputChange}
                required
                min="18"
                max="100"
                style={{ 
                  flex: '1', 
                  padding: '12px', 
                  borderRadius: '8px', 
                  border: '2px solid #ddd',
                  fontSize: '16px',
                  boxSizing: 'border-box',
                  outline: 'none'
                }}
              />
              
              <input
                type="text"
                name="location"
                placeholder="City"
                value={formData.location}
                onChange={handleInputChange}
                required
                style={{ 
                  flex: '2', 
                  padding: '12px', 
                  borderRadius: '8px', 
                  border: '2px solid #ddd',
                  fontSize: '16px',
                  boxSizing: 'border-box',
                  outline: 'none'
                }}
              />
            </div>
            
            <div style={{ marginBottom: '20px' }}>
              <select
                name="travelStyle"
                value={formData.travelStyle}
                onChange={handleInputChange}
                style={{ 
                  width: '100%', 
                  padding: '12px', 
                  borderRadius: '8px', 
                  border: '2px solid #ddd',
                  fontSize: '16px',
                  boxSizing: 'border-box',
                  outline: 'none'
                }}
              >
                <option value="Adventure">🏔️ Adventure & Hiking</option>
                <option value="Relaxation">🏖️ Beach & Relaxation</option>
                <option value="Cultural">🏛️ Cultural & History</option>
                <option value="Backpacking">🎒 Budget & Backpacking</option>
                <option value="Luxury">✨ Luxury & Comfort</option>
              </select>
            </div>
            
            {error && (
              <div style={{ 
                color: '#dc3545', 
                marginBottom: '20px',
                padding: '12px',
                backgroundColor: '#f8d7da',
                borderRadius: '8px',
                border: '1px solid #f5c6cb',
                textAlign: 'center'
              }}>
                {error}
              </div>
            )}
            
            <button 
              type="submit" 
              disabled={authLoading}
              style={{ 
                width: '100%', 
                padding: '15px', 
                backgroundColor: authLoading ? '#6c757d' : '#28a745', 
                color: 'white', 
                border: 'none', 
                borderRadius: '8px',
                fontSize: '16px',
                cursor: authLoading ? 'not-allowed' : 'pointer',
                marginBottom: '20px'
              }}
            >
              {authLoading ? '🔄 Creating Account...' : '🚀 Create Account'}
            </button>
          </form>
          
          <div style={{ textAlign: 'center' }}>
            <button 
              onClick={() => setCurrentView('login')}
              style={{ 
                background: 'none', 
                border: 'none', 
                color: '#007bff', 
                cursor: 'pointer',
                fontSize: '14px',
                textDecoration: 'underline',
                marginRight: '15px'
              }}
            >
              Already have an account? Login
            </button>
            
            <button 
              onClick={() => setCurrentView('home')}
              style={{ 
                background: 'none', 
                border: 'none', 
                color: '#6c757d', 
                cursor: 'pointer',
                fontSize: '14px',
                textDecoration: 'underline'
              }}
            >
              ← Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Create Travel Plan View
  if (currentView === 'create-plan') {
    return (
      <div className="App">
        <div style={{ 
          maxWidth: '600px', 
          margin: '20px auto', 
          padding: '30px',
          backgroundColor: 'rgba(255, 255, 255, 0.95)',
          borderRadius: '15px',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
          color: '#333'
        }}>
          <h2 style={{ textAlign: 'center', marginBottom: '30px', color: '#333' }}>
            🗺️ Create New Travel Plan
          </h2>
          
          <form onSubmit={handleCreateTravelPlan}>
            <div style={{ marginBottom: '20px' }}>
              <input
                type="text"
                name="title"
                placeholder="Trip Title (e.g., 'Backpacking through Europe')"
                value={travelPlanData.title}
                onChange={handleTravelPlanInputChange}
                required
                style={{ 
                  width: '100%', 
                  padding: '15px', 
                  borderRadius: '8px', 
                  border: '2px solid #ddd',
                  fontSize: '16px',
                  boxSizing: 'border-box',
                  outline: 'none'
                }}
              />
            </div>

            <div style={{ marginBottom: '20px' }}>
              <input
                type="text"
                name="destination"
                placeholder="Destination (e.g., 'Paris, France')"
                value={travelPlanData.destination}
                onChange={handleTravelPlanInputChange}
                required
                style={{ 
                  width: '100%', 
                  padding: '15px', 
                  borderRadius: '8px', 
                  border: '2px solid #ddd',
                  fontSize: '16px',
                  boxSizing: 'border-box',
                  outline: 'none'
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '15px', marginBottom: '20px' }}>
              <div style={{ flex: '1' }}>
                <label style={{ display: 'block', marginBottom: '5px', fontSize: '14px', color: '#666' }}>
                  Start Date
                </label>
                <input
                  type="date"
                  name="startDate"
                  value={travelPlanData.startDate}
                  onChange={handleTravelPlanInputChange}
                  required
                  style={{ 
                    width: '100%', 
                    padding: '12px', 
                    borderRadius: '8px', 
                    border: '2px solid #ddd',
                    fontSize: '16px',
                    boxSizing: 'border-box',
                    outline: 'none'
                  }}
                />
              </div>
              
              <div style={{ flex: '1' }}>
                <label style={{ display: 'block', marginBottom: '5px', fontSize: '14px', color: '#666' }}>
                  End Date
                </label>
                <input
                  type="date"
                  name="endDate"
                  value={travelPlanData.endDate}
                  onChange={handleTravelPlanInputChange}
                  required
                  style={{ 
                    width: '100%', 
                    padding: '12px', 
                    borderRadius: '8px', 
                    border: '2px solid #ddd',
                    fontSize: '16px',
                    boxSizing: 'border-box',
                    outline: 'none'
                  }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '15px', marginBottom: '20px' }}>
              <div style={{ flex: '1' }}>
                <input
                  type="number"
                  name="budget"
                  placeholder="Budget ($)"
                  value={travelPlanData.budget}
                  onChange={handleTravelPlanInputChange}
                  required
                  min="0"
                  style={{ 
                    width: '100%', 
                    padding: '12px', 
                    borderRadius: '8px', 
                    border: '2px solid #ddd',
                    fontSize: '16px',
                    boxSizing: 'border-box',
                    outline: 'none'
                  }}
                />
              </div>
              
              <div style={{ flex: '1' }}>
                <input
                  type="number"
                  name="maxParticipants"
                  placeholder="Max Travelers"
                  value={travelPlanData.maxParticipants}
                  onChange={handleTravelPlanInputChange}
                  required
                  min="1"
                  max="20"
                  style={{ 
                    width: '100%', 
                    padding: '12px', 
                    borderRadius: '8px', 
                    border: '2px solid #ddd',
                    fontSize: '16px',
                    boxSizing: 'border-box',
                    outline: 'none'
                  }}
                />
              </div>
            </div>

            <div style={{ marginBottom: '20px' }}>
              <select
                name="travelStyle"
                value={travelPlanData.travelStyle}
                onChange={handleTravelPlanInputChange}
                style={{ 
                  width: '100%', 
                  padding: '12px', 
                  borderRadius: '8px', 
                  border: '2px solid #ddd',
                  fontSize: '16px',
                  boxSizing: 'border-box',
                  outline: 'none'
                }}
              >
                <option value="Adventure">🏔️ Adventure & Hiking</option>
                <option value="Relaxation">🏖️ Beach & Relaxation</option>
                <option value="Cultural">🏛️ Cultural & History</option>
                <option value="Backpacking">🎒 Budget & Backpacking</option>
                <option value="Luxury">✨ Luxury & Comfort</option>
              </select>
            </div>

            <div style={{ marginBottom: '20px' }}>
              <textarea
                name="description"
                placeholder="Describe your trip plans, what you want to do, and what kind of travel companion you're looking for..."
                value={travelPlanData.description}
                onChange={handleTravelPlanInputChange}
                required
                rows={4}
                style={{ 
                  width: '100%', 
                  padding: '15px', 
                  borderRadius: '8px', 
                  border: '2px solid #ddd',
                  fontSize: '16px',
                  boxSizing: 'border-box',
                  outline: 'none',
                  resize: 'vertical',
                  fontFamily: 'inherit'
                }}
              />
            </div>

            <div style={{ marginBottom: '20px' }}>
              <textarea
                name="activities"
                placeholder="List planned activities (e.g., 'hiking, museums, local food tours, nightlife')"
                value={travelPlanData.activities}
                onChange={handleTravelPlanInputChange}
                rows={3}
                style={{ 
                  width: '100%', 
                  padding: '15px', 
                  borderRadius: '8px', 
                  border: '2px solid #ddd',
                  fontSize: '16px',
                  boxSizing: 'border-box',
                  outline: 'none',
                  resize: 'vertical',
                  fontFamily: 'inherit'
                }}
              />
            </div>
            
            {error && (
              <div style={{ 
                color: '#dc3545', 
                marginBottom: '20px',
                padding: '12px',
                backgroundColor: '#f8d7da',
                borderRadius: '8px',
                border: '1px solid #f5c6cb',
                textAlign: 'center'
              }}>
                {error}
              </div>
            )}
            
            <div style={{ display: 'flex', gap: '15px' }}>
              <button 
                type="submit" 
                disabled={planLoading}
                style={{ 
                  flex: '1',
                  padding: '15px', 
                  backgroundColor: planLoading ? '#6c757d' : '#28a745', 
                  color: 'white', 
                  border: 'none', 
                  borderRadius: '8px',
                  fontSize: '16px',
                  cursor: planLoading ? 'not-allowed' : 'pointer'
                }}
              >
                {planLoading ? '🔄 Creating Plan...' : '🚀 Create Travel Plan'}
              </button>
              
              <button 
                type="button"
                onClick={() => setCurrentView('dashboard')}
                style={{ 
                  padding: '15px 20px', 
                  backgroundColor: '#6c757d', 
                  color: 'white', 
                  border: 'none', 
                  borderRadius: '8px',
                  fontSize: '16px',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // Chat View
  if (currentView === 'chat') {
    return (
      <div className="App">
        <header className="App-header" style={{ minHeight: '100vh', padding: '20px' }}>
          <div style={{ 
            maxWidth: '800px', 
            margin: '0 auto',
            backgroundColor: 'rgba(255, 255, 255, 0.1)',
            borderRadius: '20px',
            padding: '20px',
            height: '80vh',
            display: 'flex',
            flexDirection: 'column'
          }}>
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              marginBottom: '20px',
              paddingBottom: '15px',
              borderBottom: '1px solid rgba(255, 255, 255, 0.2)'
            }}>
              <h2 style={{ margin: '0', fontSize: '1.5rem' }}>💬 Chat</h2>
              <button 
                onClick={() => setCurrentView('dashboard')}
                style={{ 
                  padding: '10px 15px', 
                  backgroundColor: '#6c757d', 
                  color: 'white', 
                  border: 'none', 
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '14px'
                }}
              >
                ← Back
              </button>
            </div>

            <div style={{
              flex: 1,
              backgroundColor: 'rgba(255, 255, 255, 0.05)',
              borderRadius: '15px',
              padding: '15px',
              marginBottom: '15px',
              overflowY: 'auto',
              maxHeight: '500px'
            }}>
              {messages.length === 0 ? (
                <div style={{ 
                  textAlign: 'center', 
                  color: '#aaa', 
                  marginTop: '50px' 
                }}>
                  <p>No messages yet. Start the conversation!</p>
                </div>
              ) : (
                <div>
                  {messages.map((message) => (
                    <div 
                      key={message.id} 
                      style={{
                        marginBottom: '15px',
                        padding: '12px',
                        backgroundColor: message.senderId === user.uid 
                          ? 'rgba(0, 123, 255, 0.2)' 
                          : 'rgba(255, 255, 255, 0.1)',
                        borderRadius: '12px',
                        marginLeft: message.senderId === user.uid ? '20%' : '0',
                        marginRight: message.senderId === user.uid ? '0' : '20%'
                      }}
                    >
                      <div style={{ 
                        fontSize: '12px', 
                        color: '#bbb', 
                        marginBottom: '5px' 
                      }}>
                        {message.senderName} • {message.timestamp?.toDate?.()?.toLocaleTimeString() || 'Just now'}
                      </div>
                      <div style={{ fontSize: '16px', lineHeight: '1.4' }}>
                        {message.message}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <form onSubmit={sendMessage} style={{ display: 'flex', gap: '10px' }}>
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type your message..."
                style={{
                  flex: 1,
                  padding: '12px 15px',
                  borderRadius: '25px',
                  border: '2px solid rgba(255, 255, 255, 0.2)',
                  backgroundColor: 'rgba(255, 255, 255, 0.1)',
                  color: 'white',
                  fontSize: '16px',
                  outline: 'none'
                }}
              />
              <button
                type="submit"
                disabled={chatLoading || !newMessage.trim()}
                style={{
                  padding: '12px 20px',
                  backgroundColor: chatLoading || !newMessage.trim() ? '#6c757d' : '#007bff',
                  color: 'white',
                  border: 'none',
                  borderRadius: '25px',
                  cursor: chatLoading || !newMessage.trim() ? 'not-allowed' : 'pointer',
                  fontSize: '16px'
                }}
              >
                {chatLoading ? '⏳' : '📤'}
              </button>
            </form>
          </div>
        </header>
      </div>
    );
  }

  // Dashboard View
  if (currentView === 'dashboard' && user) {
    return (
      <div className="App">
        <header className="App-header" style={{ minHeight: '100vh', padding: '20px' }}>
          <div style={{ 
            maxWidth: '1200px', 
            margin: '0 auto',
            backgroundColor: 'rgba(255, 255, 255, 0.1)',
            borderRadius: '20px',
            padding: '30px'
          }}>
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              marginBottom: '30px'
            }}>
              <div>
                <h1 style={{ margin: '0', fontSize: '2.5rem' }}>🌐 TravelConnect</h1>
                <p style={{ margin: '5px 0 0 0', fontSize: '18px' }}>
                  Welcome back, <strong>{user.displayName || user.email}!</strong>
                </p>
              </div>
              <button 
                onClick={handleLogout}
                style={{ 
                  padding: '12px 20px', 
                  backgroundColor: '#dc3545', 
                  color: 'white', 
                  border: 'none', 
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '14px'
                }}
              >
                🚪 Logout
              </button>
            </div>
            
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '25px',
              marginBottom: '40px'
            }}>
              <div 
                onClick={() => setCurrentView('create-plan')}
                style={{ 
                  backgroundColor: 'rgba(0, 123, 255, 0.2)', 
                  padding: '25px', 
                  borderRadius: '15px',
                  textAlign: 'center',
                  cursor: 'pointer',
                  transition: 'transform 0.2s',
                  border: '2px solid rgba(0, 123, 255, 0.3)'
                }}
              >
                <h3 style={{ fontSize: '1.5rem', margin: '0 0 10px 0' }}>🗺️ Create Trip</h3>
                <p style={{ margin: '0', fontSize: '14px' }}>Plan your next adventure and set your travel preferences</p>
              </div>
              
              <div 
                onClick={() => {
                  loadAllTravelPlans();
                  setCurrentView('browse-plans');
                }}
                style={{ 
                  backgroundColor: 'rgba(40, 167, 69, 0.2)', 
                  padding: '25px', 
                  borderRadius: '15px',
                  textAlign: 'center',
                  cursor: 'pointer',
                  transition: 'transform 0.2s',
                  border: '2px solid rgba(40, 167, 69, 0.3)'
                }}
              >
                <h3 style={{ fontSize: '1.5rem', margin: '0 0 10px 0' }}>🤝 Find Companions</h3>
                <p style={{ margin: '0', fontSize: '14px' }}>Connect with travelers who share your interests</p>
              </div>
              
              <div 
                onClick={() => {
                  if (userChatRooms.length > 0) {
                    openChat(userChatRooms[0].id);
                  } else {
                    alert('No chat rooms available. Join travel plans to start chatting!');
                  }
                }}
                style={{ 
                  backgroundColor: 'rgba(255, 193, 7, 0.2)', 
                  padding: '25px', 
                  borderRadius: '15px',
                  textAlign: 'center',
                  cursor: 'pointer',
                  transition: 'transform 0.2s',
                  border: '2px solid rgba(255, 193, 7, 0.3)'
                }}
              >
                <h3 style={{ fontSize: '1.5rem', margin: '0 0 10px 0' }}>💬 Messages</h3>
                <p style={{ margin: '0', fontSize: '14px' }}>Chat with your travel buddies and plan together</p>
                {userChatRooms.length > 0 && (
                  <div style={{ 
                    marginTop: '10px', 
                    fontSize: '12px', 
                    backgroundColor: 'rgba(255, 193, 7, 0.5)',
                    padding: '4px 8px',
                    borderRadius: '12px',
                    display: 'inline-block'
                  }}>
                    {userChatRooms.length} active chats
                  </div>
                )}
              </div>
            </div>

            {/* User's Travel Plans Section */}
            <div style={{ 
              backgroundColor: 'rgba(255, 255, 255, 0.05)',
              borderRadius: '15px',
              padding: '25px',
              marginBottom: '30px'
            }}>
              <h3 style={{ marginBottom: '20px' }}>🗺️ Your Travel Plans ({userTravelPlans.length})</h3>
              
              {userTravelPlans.length === 0 ? (
                <div style={{ 
                  textAlign: 'center', 
                  padding: '40px',
                  color: '#aaa'
                }}>
                  <p style={{ fontSize: '18px', marginBottom: '15px' }}>No travel plans yet!</p>
                  <p>Create your first travel plan to find companions.</p>
                  <button
                    onClick={() => setCurrentView('create-plan')}
                    style={{
                      marginTop: '15px',
                      padding: '12px 24px',
                      backgroundColor: '#007bff',
                      color: 'white',
                      border: 'none',
                      borderRadius: '8px',
                      cursor: 'pointer'
                    }}
                  >
                    🗺️ Create Your First Trip
                  </button>
                </div>
              ) : (
                <div style={{ 
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                  gap: '20px'
                }}>
                  {userTravelPlans.map((plan) => (
                    <div key={plan.id} style={{
                      backgroundColor: 'rgba(255, 255, 255, 0.1)',
                      padding: '20px',
                      borderRadius: '12px',
                      border: '1px solid rgba(255, 255, 255, 0.2)'
                    }}>
                      <h4 style={{ margin: '0 0 10px 0', fontSize: '18px' }}>{plan.title}</h4>
                      <p style={{ margin: '5px 0', color: '#bbb' }}>📍 {plan.destination}</p>
                      <p style={{ margin: '5px 0', color: '#bbb' }}>📅 {plan.startDate} to {plan.endDate}</p>
                      <p style={{ margin: '5px 0', color: '#bbb' }}>💰 ${plan.budget}</p>
                      <p style={{ margin: '5px 0', color: '#bbb' }}>👥 {plan.participants?.length || 1}/{plan.maxParticipants} travelers</p>
                      <p style={{ margin: '10px 0', fontSize: '14px', lineHeight: '1.4' }}>
                        {plan.description?.substring(0, 100)}...
                      </p>
                      <div style={{ marginTop: '15px' }}>
                        <span style={{ 
                          backgroundColor: 'rgba(40, 167, 69, 0.3)',
                          padding: '4px 8px',
                          borderRadius: '12px',
                          fontSize: '12px'
                        }}>
                          {plan.travelStyle}
                        </span>
                        <span style={{ 
                          backgroundColor: plan.status === 'open' ? 'rgba(0, 123, 255, 0.3)' : 'rgba(255, 193, 7, 0.3)',
                          padding: '4px 8px',
                          borderRadius: '12px',
                          fontSize: '12px',
                          marginLeft: '8px'
                        }}>
                          {plan.status === 'open' ? '🟢 Open' : '🟡 In Progress'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Chat Rooms Section */}
            <div style={{ 
              backgroundColor: 'rgba(255, 255, 255, 0.05)',
              borderRadius: '15px',
              padding: '25px',
              marginBottom: '30px'
            }}>
              <h3 style={{ marginBottom: '20px' }}>💬 Your Conversations ({userChatRooms.length})</h3>
              
              {userChatRooms.length === 0 ? (
                <div style={{ 
                  textAlign: 'center', 
                  padding: '40px',
                  color: '#aaa'
                }}>
                  <p style={{ fontSize: '18px', marginBottom: '15px' }}>No conversations yet!</p>
                  <p>Join travel plans to start chatting with fellow travelers.</p>
                </div>
              ) : (
                <div style={{ 
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                  gap: '15px'
                }}>
                  {userChatRooms.map((chatRoom) => (
                    <div 
                      key={chatRoom.id}
                      onClick={() => openChat(chatRoom.id)}
                      style={{
                        backgroundColor: 'rgba(255, 255, 255, 0.1)',
                        padding: '20px',
                        borderRadius: '12px',
                        border: '1px solid rgba(255, 255, 255, 0.2)',
                        cursor: 'pointer',
                        transition: 'background-color 0.2s'
                      }}
                    >
                      <h4 style={{ margin: '0 0 10px 0', fontSize: '16px' }}>
                        Travel Chat
                      </h4>
                      <p style={{ margin: '5px 0', color: '#bbb', fontSize: '14px' }}>
                        {chatRoom.participants?.length || 0} participants
                      </p>
                      {chatRoom.lastMessage && (
                        <p style={{ 
                          margin: '10px 0 0 0', 
                          fontSize: '13px', 
                          color: '#ccc',
                          fontStyle: 'italic'
                        }}>
                          "{chatRoom.lastMessage.substring(0, 50)}..."
                        </p>
                      )}
                      <div style={{ 
                        marginTop: '10px',
                        fontSize: '12px',
                        color: '#aaa'
                      }}>
                        Click to open chat
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            
            {/* Professional Footer Section */}
            <div style={{ 
              backgroundColor: 'rgba(255, 255, 255, 0.05)',
              borderRadius: '15px',
              padding: '40px 30px',
              marginBottom: '20px'
            }}>
              {/* Main Footer Content */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                gap: '30px',
                marginBottom: '30px'
              }}>
                
                {/* About TravelConnect */}
                <div>
                  <h4 style={{ color: '#FFC107', marginBottom: '15px', fontSize: '18px' }}>
                    TRAVELCONNECT
                  </h4>
                  <p style={{ fontSize: '14px', lineHeight: '1.6', color: '#ccc', marginBottom: '15px' }}>
                    About Us, Community Guidelines, Safety Tips, Travel Insurance, Legal Notices, 
                    Privacy Policy, Terms of Service, Contact Support, Partner Program, 
                    Advertise with Us, Career Opportunities
                  </p>
                </div>

                {/* Quick Links */}
                <div>
                  <h4 style={{ color: '#FFC107', marginBottom: '15px', fontSize: '18px' }}>
                    QUICK LINKS
                  </h4>
                  <p style={{ fontSize: '14px', lineHeight: '1.6', color: '#ccc', marginBottom: '15px' }}>
                    Create Trip, Find Companions, Popular Destinations, Travel Guides, 
                    Budget Travel, Luxury Travel, Adventure Tours, Cultural Experiences, 
                    Solo Travel Tips, Group Travel, Travel Photography, Local Experiences
                  </p>
                </div>

                {/* Travel Services */}
                <div>
                  <h4 style={{ color: '#FFC107', marginBottom: '15px', fontSize: '18px' }}>
                    TRAVEL SERVICES
                  </h4>
                  <p style={{ fontSize: '14px', lineHeight: '1.6', color: '#ccc', marginBottom: '15px' }}>
                    Trip Planning, Companion Matching, Chat & Messaging, Travel Recommendations, 
                    Local Guides, Travel Insurance, Emergency Support, Currency Exchange, 
                    Travel Documents, Visa Information, Weather Updates
                  </p>
                </div>
              </div>

              {/* Popular Destinations */}
              <div style={{ marginBottom: '30px' }}>
                <h4 style={{ color: '#FFC107', marginBottom: '15px', fontSize: '18px' }}>
                  POPULAR DESTINATIONS
                </h4>
                <p style={{ fontSize: '14px', lineHeight: '1.6', color: '#ccc' }}>
                  Paris, Tokyo, New York, London, Dubai, Singapore, Bangkok, Barcelona, 
                  Rome, Amsterdam, Sydney, Bali, Iceland, Switzerland, Norway, New Zealand, 
                  India, Thailand, Japan, South Korea, Vietnam, Malaysia, Indonesia, 
                  Turkey, Greece, Egypt, Morocco, South Africa, Brazil, Argentina, Chile
                </p>
              </div>

              {/* Bottom Section */}
              <div style={{
                borderTop: '1px solid rgba(255, 255, 255, 0.1)',
                paddingTop: '20px',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                gap: '20px'
              }}>
                
                {/* Why TravelConnect */}
                <div>
                  <h4 style={{ color: '#FFC107', marginBottom: '15px', fontSize: '16px' }}>
                    Why TravelConnect?
                  </h4>
                  <p style={{ fontSize: '13px', lineHeight: '1.5', color: '#bbb' }}>
                    Established in 2025, TravelConnect has positioned itself as the leading 
                    platform for connecting travelers worldwide. We provide the best companion 
                    matching, trip planning, and travel community features. Our platform ensures 
                    safe and memorable travel experiences through verified profiles, real-time 
                    chat, and comprehensive travel planning tools.
                  </p>
                </div>

                {/* Connect with Fellow Travelers */}
                <div>
                  <h4 style={{ color: '#FFC107', marginBottom: '15px', fontSize: '16px' }}>
                    Connect with Fellow Travelers
                  </h4>
                  <p style={{ fontSize: '13px', lineHeight: '1.5', color: '#bbb' }}>
                    At TravelConnect, you can find the best travel companions for any destination. 
                    Join our community of verified travelers, share experiences, and create 
                    lasting friendships. With our advanced matching system and safety features, 
                    we help you connect with like-minded explorers who share your travel style 
                    and interests.
                  </p>
                </div>

                {/* Safe Travel Community */}
                <div>
                  <h4 style={{ color: '#FFC107', marginBottom: '15px', fontSize: '16px' }}>
                    Safe Travel Community
                  </h4>
                  <p style={{ fontSize: '13px', lineHeight: '1.5', color: '#bbb' }}>
                    TravelConnect prioritizes safety with verified profiles, secure messaging, 
                    community guidelines, and 24/7 support. Our platform includes safety tips, 
                    emergency contacts, and travel insurance options. Join millions of travelers 
                    who trust TravelConnect for safe, authentic, and unforgettable travel experiences 
                    around the world.
                  </p>
                </div>
              </div>

              {/* Copyright */}
              <div style={{
                textAlign: 'center',
                marginTop: '30px',
                paddingTop: '20px',
                borderTop: '1px solid rgba(255, 255, 255, 0.1)',
                fontSize: '12px',
                color: '#888'
              }}>
                <p style={{ margin: '0' }}>
                  © 2025 TravelConnect. All rights reserved. | 
                  Privacy Policy | Terms of Service | Cookie Policy | 
                  Safety Guidelines | Community Standards
                </p>
                <p style={{ margin: '10px 0 0 0' }}>
                  🌍 Connecting travelers worldwide • ✈️ Safe journeys • 🤝 Authentic experiences
                </p>
              </div>
            </div>
          </div>
        </header>
      </div>
    );
  }

  // Browse Travel Plans View
  if (currentView === 'browse-plans') {
    return (
      <div className="App">
        <header className="App-header" style={{ minHeight: '100vh', padding: '20px' }}>
          <div style={{ 
            maxWidth: '1200px', 
            margin: '0 auto',
            backgroundColor: 'rgba(255, 255, 255, 0.1)',
            borderRadius: '20px',
            padding: '30px'
          }}>
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              marginBottom: '30px'
            }}>
              <h2 style={{ margin: '0', fontSize: '2rem' }}>🤝 Find Travel Companions</h2>
              <button 
                onClick={() => setCurrentView('dashboard')}
                style={{ 
                  padding: '12px 20px', 
                  backgroundColor: '#6c757d', 
                  color: 'white', 
                  border: 'none', 
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '14px'
                }}
              >
                ← Back to Dashboard
              </button>
            </div>

            {allTravelPlans.length === 0 ? (
              <div style={{ 
                textAlign: 'center', 
                padding: '60px',
                color: '#aaa'
              }}>
                <p style={{ fontSize: '20px', marginBottom: '15px' }}>No travel plans available yet!</p>
                <p>Be the first to create a travel plan and inspire others.</p>
              </div>
            ) : (
              <div style={{ 
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))',
                gap: '25px'
              }}>
                {allTravelPlans
                  .filter(plan => plan.creatorId !== user.uid)
                  .map((plan) => (
                    <div key={plan.id} style={{
                      backgroundColor: 'rgba(255, 255, 255, 0.1)',
                      padding: '25px',
                      borderRadius: '15px',
                      border: '2px solid rgba(255, 255, 255, 0.2)'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '15px' }}>
                        <h3 style={{ margin: '0', fontSize: '20px' }}>{plan.title}</h3>
                        <span style={{ 
                          backgroundColor: plan.status === 'open' ? 'rgba(40, 167, 69, 0.3)' : 'rgba(255, 193, 7, 0.3)',
                          padding: '6px 12px',
                          borderRadius: '15px',
                          fontSize: '12px'
                        }}>
                          {plan.status === 'open' ? '🟢 Open' : '🟡 In Progress'}
                        </span>
                      </div>
                      
                      <p style={{ margin: '8px 0', color: '#ddd', fontSize: '16px' }}>📍 <strong>{plan.destination}</strong></p>
                      <p style={{ margin: '8px 0', color: '#ccc' }}>📅 {plan.startDate} to {plan.endDate}</p>
                      <p style={{ margin: '8px 0', color: '#ccc' }}>💰 Budget: ${plan.budget}</p>
                      <p style={{ margin: '8px 0', color: '#ccc' }}>👤 By: {plan.creatorName}</p>
                      <p style={{ margin: '8px 0', color: '#ccc' }}>👥 {plan.participants?.length || 1}/{plan.maxParticipants} travelers</p>
                      
                      <div style={{ margin: '15px 0' }}>
                        <span style={{ 
                          backgroundColor: 'rgba(0, 123, 255, 0.3)',
                          padding: '6px 12px',
                          borderRadius: '15px',
                          fontSize: '14px'
                        }}>
                          {plan.travelStyle}
                        </span>
                      </div>
                      
                      <p style={{ 
                        margin: '15px 0', 
                        fontSize: '14px', 
                        lineHeight: '1.5',
                        color: '#eee'
                      }}>
                        {plan.description}
                      </p>
                      
                      {plan.activities && (
                        <p style={{ 
                          margin: '10px 0', 
                          fontSize: '13px', 
                          color: '#bbb',
                          fontStyle: 'italic'
                        }}>
                          Activities: {plan.activities}
                        </p>
                      )}
                      
                      <div style={{ marginTop: '20px', display: 'flex', gap: '10px' }}>
                        <button
                          onClick={async () => {
                            const result = await TravelService.joinTravelPlan(plan.id, user.uid);
                            if (result.success) {
                              alert('🎉 Successfully joined the travel plan!');
                              // Create a chat room for the travel plan
                              await startChatWithUser(plan.creatorId, plan.creatorName, plan.id);
                              loadAllTravelPlans();
                            } else {
                              alert('Error joining travel plan: ' + result.error);
                            }
                          }}
                          disabled={plan.participants?.includes(user.uid)}
                          style={{
                            flex: 1,
                            padding: '12px',
                            backgroundColor: plan.participants?.includes(user.uid) 
                              ? '#6c757d' 
                              : '#28a745',
                            color: 'white',
                            border: 'none',
                            borderRadius: '8px',
                            cursor: plan.participants?.includes(user.uid) 
                              ? 'not-allowed' 
                              : 'pointer',
                            fontSize: '14px'
                          }}
                        >
                          {plan.participants?.includes(user.uid) 
                            ? '✅ Already Joined' 
                            : '🤝 Join This Trip'
                          }
                        </button>
                        
                        <button
                          onClick={() => startChatWithUser(plan.creatorId, plan.creatorName, plan.id)}
                          style={{
                            padding: '12px 16px',
                            backgroundColor: '#007bff',
                            color: 'white',
                            border: 'none',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            fontSize: '14px'
                          }}
                        >
                          💬 Chat
                        </button>
                      </div>
                    </div>
                ))}
              </div>
            )}
          </div>
        </header>
      </div>
    );
  }

  return null;
}

export default App;
