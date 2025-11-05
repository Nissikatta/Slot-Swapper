import React, { useState, useEffect } from 'react';
import axios from 'axios';

function Dashboard() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    start_time: '',
    end_time: '',
    status: 'BUSY'
  });

  useEffect(() => {
    // Check if we need to refresh immediately (e.g., after swap acceptance)
    const lastRefresh = localStorage.getItem('lastSwapRefresh');
    if (lastRefresh) {
      const refreshTime = parseInt(lastRefresh);
      const now = Date.now();
      // Refresh if swap happened in last 10 seconds
      if (now - refreshTime < 10000) {
        localStorage.removeItem('lastSwapRefresh');
      }
    }
    
    fetchEvents();
    
    // Refresh events when window gains focus (user returns to tab)
    const handleFocus = () => {
      fetchEvents();
    };
    
    // Listen for custom event to refresh after swap
    const handleRefresh = () => {
      fetchEvents();
    };
    
    window.addEventListener('focus', handleFocus);
    window.addEventListener('swapAccepted', handleRefresh);
    window.addEventListener('storage', handleRefresh);
    
    // Also check for localStorage changes (for same-tab communication)
    const checkRefresh = () => {
      const lastRefresh = localStorage.getItem('lastSwapRefresh');
      if (lastRefresh) {
        const refreshTime = parseInt(lastRefresh);
        const now = Date.now();
        // Refresh if swap happened in last 10 seconds
        if (now - refreshTime < 10000) {
          fetchEvents();
          localStorage.removeItem('lastSwapRefresh');
        }
      }
    };
    
    // Check for refresh flag periodically
    const interval = setInterval(checkRefresh, 1000);
    
    return () => {
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('swapAccepted', handleRefresh);
      window.removeEventListener('storage', handleRefresh);
      clearInterval(interval);
    };
  }, []);

  const fetchEvents = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        window.location.href = '/login';
        return;
      }
      const response = await axios.get('/api/events');
      setEvents(response.data);
    } catch (error) {
      console.error('Error fetching events:', error);
      if (error.response?.status === 401) {
        localStorage.removeItem('token');
        window.location.href = '/login';
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    try {
      // Convert datetime-local to ISO format without timezone conversion
      // We want to store exactly what user entered, treating it as absolute time
      const convertToISO = (dateTimeLocal) => {
        if (!dateTimeLocal) return null;
        // datetime-local format: "YYYY-MM-DDTHH:mm"
        // Add seconds and return as "YYYY-MM-DDTHH:mm:00" (no timezone info)
        // This ensures what user enters is what gets stored
        return dateTimeLocal + ':00';
      };
      
      await axios.post('/api/events', {
        ...formData,
        start_time: convertToISO(formData.start_time),
        end_time: convertToISO(formData.end_time)
      });
      setShowModal(false);
      setFormData({ title: '', start_time: '', end_time: '', status: 'BUSY' });
      fetchEvents();
    } catch (error) {
      console.error('Error creating event:', error);
      alert('Failed to create event: ' + (error.message || 'Unknown error'));
    }
  };

  const handleUpdateStatus = async (eventId, newStatus) => {
    try {
      await axios.put(`/api/events/${eventId}`, { status: newStatus });
      fetchEvents();
    } catch (error) {
      console.error('Error updating status:', error);
      alert('Failed to update status');
    }
  };

  const handleDelete = async (eventId) => {
    if (!window.confirm('Are you sure you want to delete this event? Any pending swap requests involving this event will be cancelled.')) return;
    try {
      await axios.delete(`/api/events/${eventId}`);
      fetchEvents();
      alert('Event deleted successfully');
    } catch (error) {
      console.error('Error deleting event:', error);
      const errorMessage = error.response?.data?.detail || 'Failed to delete event. It may be involved in an active swap request.';
      alert(errorMessage);
    }
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return '';
    // Parse the datetime string - it might be in format "YYYY-MM-DDTHH:mm:ss" or ISO with timezone
    // We want to display exactly what's stored, treating it as local time
    let date;
    if (dateString.includes('T') && !dateString.includes('Z') && !dateString.includes('+')) {
      // Naive datetime format: "YYYY-MM-DDTHH:mm:ss" - treat as local time
      date = new Date(dateString + 'Z'); // Add Z to treat as UTC, then convert to local
      // Actually, let's parse it directly without timezone conversion
      const match = dateString.match(/(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})/);
      if (match) {
        const [, year, month, day, hours, minutes, seconds] = match;
        // Create date using local time components directly
        date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day), parseInt(hours), parseInt(minutes), parseInt(seconds || 0));
      } else {
        date = new Date(dateString);
      }
    } else {
      // ISO format with timezone - parse normally
      date = new Date(dateString);
    }
    
    // Format as: MM/DD/YYYY, HH:MM AM/PM
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };
  
  // Helper to convert stored datetime to datetime-local format for editing
  const isoToDateTimeLocal = (isoString) => {
    if (!isoString) return '';
    // Parse the datetime - if it's naive (no timezone), extract directly
    if (isoString.includes('T') && !isoString.includes('Z') && !isoString.includes('+')) {
      // Naive datetime: "YYYY-MM-DDTHH:mm:ss" - extract just the date and time part
      return isoString.substring(0, 16); // "YYYY-MM-DDTHH:mm"
    } else {
      // ISO with timezone - convert to local
      const date = new Date(isoString);
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const hours = String(date.getHours()).padStart(2, '0');
      const minutes = String(date.getMinutes()).padStart(2, '0');
      return `${year}-${month}-${day}T${hours}:${minutes}`;
    }
  };

  const getStatusBadge = (status) => {
    const statusMap = {
      BUSY: 'status-busy',
      SWAPPABLE: 'status-swappable',
      SWAP_PENDING: 'status-swap-pending'
    };
    return <span className={`status-badge ${statusMap[status]}`}>{status}</span>;
  };

  if (loading) {
    return <div className="container">Loading...</div>;
  }

  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2>My Calendar</h2>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button className="btn btn-secondary" onClick={fetchEvents} title="Refresh calendar">
            ↻ Refresh
          </button>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            Create Event
          </button>
        </div>
      </div>

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2>Create New Event</h2>
              <button className="close-btn" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleCreateEvent}>
              <div className="form-group">
                <label>Title</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Start Time</label>
                <input
                  type="datetime-local"
                  value={formData.start_time}
                  onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>End Time</label>
                <input
                  type="datetime-local"
                  value={formData.end_time}
                  onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                >
                  <option value="BUSY">Busy</option>
                  <option value="SWAPPABLE">Swappable</option>
                </select>
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                Create Event
              </button>
            </form>
          </div>
        </div>
      )}

      <div className="event-list">
        {events.length === 0 ? (
          <div className="card">
            <p>No events yet. Create your first event!</p>
          </div>
        ) : (
          events.map((event) => (
            <div key={event.id} className="event-item">
              <h3>{event.title}</h3>
              <div className="event-meta">
                <p><strong>Start:</strong> {formatDateTime(event.start_time)}</p>
                <p><strong>End:</strong> {formatDateTime(event.end_time)}</p>
                <p><strong>Status:</strong> {getStatusBadge(event.status)}</p>
              </div>
              <div className="event-actions">
                {event.status === 'BUSY' && (
                  <button
                    className="btn btn-success"
                    onClick={() => handleUpdateStatus(event.id, 'SWAPPABLE')}
                  >
                    Make Swappable
                  </button>
                )}
                {event.status === 'SWAPPABLE' && (
                  <button
                    className="btn btn-secondary"
                    onClick={() => handleUpdateStatus(event.id, 'BUSY')}
                  >
                    Make Busy
                  </button>
                )}
                <button
                  className="btn btn-danger"
                  onClick={() => handleDelete(event.id)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default Dashboard;

