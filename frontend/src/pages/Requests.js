import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

function Requests() {
  const navigate = useNavigate();
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [outgoingRequests, setOutgoingRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      const [incoming, outgoing] = await Promise.all([
        axios.get('/api/swap-requests/incoming'),
        axios.get('/api/swap-requests/outgoing')
      ]);
      setIncomingRequests(incoming.data);
      setOutgoingRequests(outgoing.data);
    } catch (error) {
      console.error('Error fetching requests:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSwapResponse = async (requestId, accepted) => {
    try {
      await axios.post(`/api/swap-response/${requestId}`, { accepted });
      fetchRequests();
      
      if (accepted) {
        // Trigger dashboard refresh
        localStorage.setItem('lastSwapRefresh', Date.now().toString());
        // Dispatch custom event for immediate refresh
        window.dispatchEvent(new Event('swapAccepted'));
        
        alert('Swap accepted! Your calendar has been updated. Redirecting to dashboard...');
        
        // Navigate to dashboard after a short delay to show the updated calendar
        setTimeout(() => {
          navigate('/dashboard', { replace: true });
        }, 1000);
      } else {
        alert('Swap rejected.');
      }
    } catch (error) {
      console.error('Error responding to swap:', error);
      alert(error.response?.data?.detail || 'Failed to process response');
    }
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return '';
    // Parse naive datetime (no timezone) - treat as local time
    let date;
    if (dateString.includes('T') && !dateString.includes('Z') && !dateString.includes('+')) {
      // Naive datetime: extract components and create local date
      const match = dateString.match(/(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})/);
      if (match) {
        const [, year, month, day, hours, minutes, seconds] = match;
        date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day), parseInt(hours), parseInt(minutes), parseInt(seconds || 0));
      } else {
        date = new Date(dateString);
      }
    } else {
      date = new Date(dateString);
    }
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  const getStatusBadge = (status) => {
    const statusMap = {
      PENDING: 'status-pending',
      ACCEPTED: 'status-accepted',
      REJECTED: 'status-rejected'
    };
    return <span className={`status-badge ${statusMap[status]}`}>{status}</span>;
  };

  if (loading) {
    return <div className="container">Loading...</div>;
  }

  return (
    <div className="container">
      <h2>Swap Requests</h2>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginTop: '20px' }}>
        {/* Incoming Requests */}
        <div>
          <h3>Incoming Requests</h3>
          <div className="event-list">
            {incomingRequests.length === 0 ? (
              <div className="card">
                <p>No incoming swap requests.</p>
              </div>
            ) : (
              incomingRequests.map((request) => (
                <div key={request.id} className="event-item">
                  <h4>Swap Request</h4>
                  <div className="event-meta">
                    <p><strong>Status:</strong> {getStatusBadge(request.status)}</p>
                    <p><strong>They want:</strong> {request.their_slot.title}</p>
                    <p>{formatDateTime(request.their_slot.start_time)} - {formatDateTime(request.their_slot.end_time)}</p>
                    <p><strong>They offer:</strong> {request.my_slot.title}</p>
                    <p>{formatDateTime(request.my_slot.start_time)} - {formatDateTime(request.my_slot.end_time)}</p>
                    <p><strong>Requested by:</strong> {request.requester?.name || 'Unknown User'}</p>
                  </div>
                  {request.status === 'PENDING' && (
                    <div className="event-actions">
                      <button
                        className="btn btn-success"
                        onClick={() => handleSwapResponse(request.id, true)}
                      >
                        Accept
                      </button>
                      <button
                        className="btn btn-danger"
                        onClick={() => handleSwapResponse(request.id, false)}
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Outgoing Requests */}
        <div>
          <h3>Outgoing Requests</h3>
          <div className="event-list">
            {outgoingRequests.length === 0 ? (
              <div className="card">
                <p>No outgoing swap requests.</p>
              </div>
            ) : (
              outgoingRequests.map((request) => (
                <div key={request.id} className="event-item">
                  <h4>Swap Request</h4>
                  <div className="event-meta">
                    <p><strong>Status:</strong> {getStatusBadge(request.status)}</p>
                    <p><strong>You want:</strong> {request.their_slot.title}</p>
                    <p>{formatDateTime(request.their_slot.start_time)} - {formatDateTime(request.their_slot.end_time)}</p>
                    <p><strong>You offer:</strong> {request.my_slot.title}</p>
                    <p>{formatDateTime(request.my_slot.start_time)} - {formatDateTime(request.my_slot.end_time)}</p>
                    <p><strong>Requested to:</strong> {request.requestee?.name || 'Unknown User'}</p>
                  </div>
                  {request.status === 'PENDING' && (
                    <p style={{ color: '#666', fontStyle: 'italic' }}>Waiting for response...</p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Requests;

