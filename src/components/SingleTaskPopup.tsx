import React from 'react';

interface SingleTaskPopupProps {
  showSingleTaskPopup: boolean;
  setShowSingleTaskPopup: (show: boolean) => void;
  singleTask: string;
  setSingleTask: (task: string) => void;
  singleColor: string;
  setSingleColor: (color: string) => void;
  // --- ADDED THESE TWO PROPS ---
  singleTaskTime: string;
  setSingleTaskTime: (time: string) => void;
  // -----------------------------
  singleStartDate: Date | null;
  setSingleStartDate: (date: Date | null) => void;
  repeat: boolean;
  setRepeat: (repeat: boolean) => void;
  singleTillDate: Date | null;
  setSingleTillDate: (date: Date | null) => void;
  selectedDays: string[];
  setSelectedDays: React.Dispatch<React.SetStateAction<string[]>>;
  saveSingleTask: () => void;
  isSaving: boolean; 
  projectName: string;
  setProjectName: (name: string) => void;
}

const SingleTaskPopup: React.FC<SingleTaskPopupProps> = ({
  showSingleTaskPopup,
  setShowSingleTaskPopup,
  singleTask,
  setSingleTask,
  singleColor,
  setSingleColor,
  // --- ADDED THESE TWO HERE ---
  singleTaskTime,
  setSingleTaskTime,
  // -----------------------------
  singleStartDate,
  setSingleStartDate,
  repeat,
  setRepeat,
  singleTillDate,
  setSingleTillDate,
  selectedDays,
  setSelectedDays,
  saveSingleTask,
  isSaving,
}) => {
  if (!showSingleTaskPopup) return null;

  const toggleDay = (day: string) => {
    setSelectedDays((prev: string[]) => prev.includes(day) ? prev.filter((d: string) => d !== day) : [...prev, day]);
  };

  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Every Day'];
  
  const closePopup = () => {
    setShowSingleTaskPopup(false);
  };

  return (
    <div style={{
      position: 'fixed',
      top: '50%',
      left: '50%',
      transform: 'translate(-50%, -50%)',
      background: 'white',
      padding: '20px',
      borderRadius: '10px',
      boxShadow: '0 0 10px rgba(0,0,0,0.5)',
      zIndex: 2000, 
      maxWidth: '400px',
      width: '80%',
      overflow: 'auto' 
    }}>
      <h2>Add Single Task</h2>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
        <input
          type="text"
          value={singleTask}
          onChange={(e) => setSingleTask(e.target.value)}
          placeholder="Type your tasks"
          style={{ padding: '5px', flex: 1, borderRadius: '5px', border: '1px solid #ccc' }}
          disabled={isSaving}
        />
        <input
          type="color"
          value={singleColor}
          onChange={(e) => setSingleColor(e.target.value)}
          style={{ width: '50px', padding: '5px', borderRadius: '5px', border: '1px solid #ccc' }}
          disabled={isSaving}
        />
        {/* --- TIME INPUT BOX --- */}
        <input
          type="time"
          value={singleTaskTime}
          onChange={(e) => setSingleTaskTime(e.target.value)}
          style={{ padding: '5px', borderRadius: '5px', border: '1px solid #ccc' }}
          disabled={isSaving}
        />
      </div>
      <div style={{ marginBottom: '10px' }}>
        <label>Start</label>
        <input
          type="date"
          onChange={(e) => setSingleStartDate(e.target.value ? new Date(e.target.value) : null)}
          style={{ padding: '5px', width: '100%', borderRadius: '5px', border: '1px solid #ccc' }}
          disabled={isSaving}
        />
      </div>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '10px' }}>
        <label>Repeat</label>
        <input
          type="checkbox"
          checked={repeat}
          onChange={(e) => setRepeat(e.target.checked)}
          style={{ marginLeft: '10px' }}
          disabled={isSaving}
        />
      </div>
      {repeat && (
        <div>
          <div style={{ marginBottom: '10px' }}>
            <label>Till</label>
            <input
              type="date"
              onChange={(e) => setSingleTillDate(e.target.value ? new Date(e.target.value) : null)}
              style={{ padding: '5px', width: '100%', borderRadius: '5px', border: '1px solid #ccc' }}
              disabled={isSaving}
            />
          </div>
          {daysOfWeek.map(day => (
            <div key={day} style={{ display: 'flex', alignItems: 'center', marginBottom: '5px' }}>
              <input
                type="checkbox"
                checked={selectedDays.includes(day)}
                onChange={() => toggleDay(day)}
                disabled={isSaving}
              />
              <label style={{ marginLeft: '5px' }}>Every {day}</label>
            </div>
          ))}
        </div>
      )}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '20px' }}>
        <button
          onClick={closePopup}
          style={{ padding: '5px 15px', backgroundColor: '#D3D3D3', border: 'none', borderRadius: '5px', cursor: isSaving ? 'not-allowed' : 'pointer', opacity: isSaving ? 0.6 : 1 }}
          disabled={isSaving}
        >
          Close
        </button>
        <button
          onClick={saveSingleTask}
          style={{ padding: '5px 15px', backgroundColor: '#D8BFD8', border: 'none', borderRadius: '5px', cursor: isSaving ? 'not-allowed' : 'pointer', opacity: isSaving ? 0.6 : 1 }}
          disabled={isSaving}
        >
          {isSaving ? 'Saving...' : 'Save to Day'}
        </button>
      </div>
    </div>
  );
};

export default SingleTaskPopup;