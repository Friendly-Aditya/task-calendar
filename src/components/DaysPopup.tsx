import React from 'react';
import './DaysPopup.css';
interface Day {
  dayNumber: number;
  tasks: { text: string }[];
}
interface DaysPopupProps {
  showDaysPopup: boolean;
  setShowDaysPopup: (show: boolean) => void;
  days: Day[];
  setDays: (days: Day[]) => void;
  addDay: () => void;
  openTaskPopup: (index: number) => void;
  startDate: Date | null;
  setStartDate: (date: Date | null) => void;
  saveToCalendar: () => void;
  clientName: string;
  setClientName: (name: string) => void;
  clientColor: string;
  setClientColor: (color: string) => void;
  saveAsTemplate: () => void;
}
const DaysPopup: React.FC<DaysPopupProps> = ({
  showDaysPopup,
  setShowDaysPopup,
  days,
  setDays,
  addDay,
  openTaskPopup,
  startDate,
  setStartDate,
  saveToCalendar,
  clientName,
  setClientName,
  clientColor,
  setClientColor,
  saveAsTemplate,
}) => {
  const [showDeleteWarning, setShowDeleteWarning] = React.useState(false);
  const [dayToDelete, setDayToDelete] = React.useState<number | null>(null);
  if (!showDaysPopup) return null;
  const handleDeleteDay = (dayNumber: number) => {
    setDayToDelete(dayNumber);
    setShowDeleteWarning(true);
  };
  const confirmDeleteDay = (confirm: boolean) => {
    if (confirm && dayToDelete !== null) {
      let updatedDays = days.filter((day) => day.dayNumber !== dayToDelete);
    
      // Renumber remaining days sequentially starting from 1
      updatedDays = updatedDays.map((day, index) => ({
        ...day,
        dayNumber: index + 1
      }));
      
      setDays(updatedDays);
    }
    setShowDeleteWarning(false);
    setDayToDelete(null);
  };
  return (
    <div className="modal-overlay">
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <h2>Add Days and Tasks</h2>
        <div>
          <label>
            Client Name:
            <input
              type="text"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              style={{ marginLeft: '10px', marginBottom: '10px' }}
            />
          </label>
        </div>
        <div>
          <label>
            Client Color:
            <input
              type="color"
              value={clientColor}
              onChange={(e) => setClientColor(e.target.value)}
              style={{ marginLeft: '10px', marginBottom: '10px' }}
            />
          </label>
        </div>
        <div>
          <label>
            Start Date:
            <input
              type="date"
              value={startDate ? startDate.toISOString().split('T')[0] : ''}
              onChange={(e) => setStartDate(e.target.value ? new Date(e.target.value) : null)}
              style={{ marginLeft: '10px', marginBottom: '10px' }}
            />
          </label>
        </div>
        <button
          onClick={addDay}
          style={{ padding: '5px 10px', marginBottom: '10px', cursor: 'pointer' }}
        >
          Add Day
        </button>
        <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
          {days.map((day, index) => (
            <div key={day.dayNumber} style={{ display: 'flex', alignItems: 'center', marginBottom: '5px' }}>
              <button
                
                onClick={() => openTaskPopup(day.dayNumber - 1)}
                
                style={{ padding: '5px 10px', width: '80%' }}
              >
                Day {day.dayNumber}: {day.tasks.length} tasks
              </button>
              <button
                onClick={() => handleDeleteDay(day.dayNumber)}
                style={{
                  padding: '5px',
                  width: '20%',
                  backgroundColor: '#FF6347',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '5px',
                  cursor: 'pointer',
                }}
              >
                X
              </button>
            </div>
          ))}
        </div>
        <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'space-between' }}>
          <button
            onClick={saveToCalendar}
            style={{ padding: '5px 15px', backgroundColor: '#4CAF50', color: '#fff', border: 'none', borderRadius: '5px', cursor: 'pointer' }}
          >
            Save to Calendar
          </button>
          <button
            onClick={saveAsTemplate}
            style={{ padding: '5px 15px', backgroundColor: '#2196F3', color: '#fff', border: 'none', borderRadius: '5px', cursor: 'pointer' }}
          >
            Save as Template
          </button>
          <button
            onClick={() => setShowDaysPopup(false)}
            style={{ padding: '5px 15px', backgroundColor: '#D3D3D3', border: 'none', borderRadius: '5px', cursor: 'pointer' }}
          >
            Close
          </button>
        </div>
        {showDeleteWarning && dayToDelete !== null && (
          <div
            style={{
              position: 'fixed',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              background: 'white',
              padding: '20px',
              borderRadius: '10px',
              boxShadow: '0 0 10px rgba(0,0,0,0.5)',
              zIndex: 1002,
              maxWidth: '300px',
              width: '80%',
              textAlign: 'center',
            }}
          >
            <h3>Confirm Deletion</h3>
            <p>Are you sure you want to delete Day {dayToDelete}? This action cannot be undone.</p>
            <div style={{ display: 'flex', justifyContent: 'space-around', marginTop: '20px' }}>
              <button
                onClick={() => confirmDeleteDay(true)}
                style={{
                  padding: '5px 15px',
                  backgroundColor: '#FF6347',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '5px',
                  cursor: 'pointer',
                }}
              >
                Yes
              </button>
              <button
                onClick={() => confirmDeleteDay(false)}
                style={{
                  padding: '5px 15px',
                  backgroundColor: '#D3D3D3',
                  border: 'none',
                  borderRadius: '5px',
                  cursor: 'pointer',
                }}
              >
                No
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
export default DaysPopup;