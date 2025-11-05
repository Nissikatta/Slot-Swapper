import React, { useState, useEffect } from 'react';
import axios from 'axios';

function Marketplace() {
  const [slots, setSlots] = useState([]);
  const [mySwappableSlots, setMySwappableSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [selectedMySlot, setSelectedMySlot] = useState('');

  useEffect(() => {
    fetchSwappableSlots();
    fetchMySwappableSlots();
  }, []);

  const fetchSwappableSlots = async () => {
    try {
      const response = await axios.get('/api/swappable-slots');
      setSlots(response.data);
    } catch (error) {
      console.error('Error fetching swappable slots:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMySwappableSlots = async () => {
    try {
      const response = await axios.get('/api/events');
      const swappable = response.data.filter(e => e.status === 'SWAPPABLE');
      setMySwappableSlots(swappable);
    } catch (error) {
      console.error('Error fetching my slots:', error);
    }
  };

  const handleRequestSwap = (slot) => {
    setSelectedSlot(slot);
    setShowModal(true);
    fetchMySwappableSlots();
  };

  const handleSubmitSwap = async (e) => {
    e.preventDefault();
    if (!selectedMySlot) {
      alert('Please select one of your swappable slots');
      return;
    }

    try {
      await axios.post('/api/swap-request', {
        my_slot_id: parseInt(selectedMySlot),
        their_slot_id: selectedSlot.id
      });
      setShowModal(false);
      setSelectedSlot(null);
      setSelectedMySlot('');
      fetchSwappableSlots();
      fetchMySwappableSlots(); // Refresh my slots since one is now pending
      alert('Swap request sent successfully!');
    } catch (error) {
      console.error('Error creating swap request:', error);
      alert(error.response?.data?.detail || 'Failed to create swap request');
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

  if (loading) {
    return <div className="container">Loading...</div>;
  }

  return (
    <div className="container">
      <h2>Marketplace - Available Slots</h2>
      <p style={{ marginBottom: '20px', color: '#666' }}>
        Browse slots from other users that are available for swapping.
      </p>

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2>Request Swap</h2>
              <button className="close-btn" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            {selectedSlot && (
              <div style={{ marginBottom: '20px' }}>
                <h3>Requesting Slot:</h3>
                <p><strong>{selectedSlot.title}</strong></p>
                <p>{formatDateTime(selectedSlot.start_time)} - {formatDateTime(selectedSlot.end_time)}</p>
                <p>Owner: {selectedSlot.owner_name}</p>
              </div>
            )}
            <form onSubmit={handleSubmitSwap}>
              <div className="form-group">
                <label>Select Your Swappable Slot to Offer:</label>
                {mySwappableSlots.length === 0 ? (
                  <p style={{ color: 'red' }}>You don't have any swappable slots. Go to Dashboard to mark slots as swappable.</p>
                ) : (
                  <select
                    value={selectedMySlot}
                    onChange={(e) => setSelectedMySlot(e.target.value)}
                    required
                  >
                    <option value="">Select a slot...</option>
                    {mySwappableSlots.map((slot) => (
                      <option key={slot.id} value={slot.id}>
                        {slot.title} ({formatDateTime(slot.start_time)})
                      </option>
                    ))}
                  </select>
                )}
              </div>
              {mySwappableSlots.length > 0 && (
                <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                  Send Swap Request
                </button>
              )}
            </form>
          </div>
        </div>
      )}

      <div className="event-list">
        {slots.length === 0 ? (
          <div className="card">
            <p>No swappable slots available at the moment.</p>
          </div>
        ) : (
          slots.map((slot) => (
            <div key={slot.id} className="event-item">
              <h3>{slot.title}</h3>
              <div className="event-meta">
                <p><strong>Start:</strong> {formatDateTime(slot.start_time)}</p>
                <p><strong>End:</strong> {formatDateTime(slot.end_time)}</p>
                <p><strong>Owner:</strong> {slot.owner_name}</p>
              </div>
              <div className="event-actions">
                <button
                  className="btn btn-primary"
                  onClick={() => handleRequestSwap(slot)}
                >
                  Request Swap
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default Marketplace;

