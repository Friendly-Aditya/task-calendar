import React from 'react';
interface TaskPopupProps {
  showTaskPopup: boolean;
  setShowTaskPopup: (show: boolean) => void;
  currentDayIndex: number | null;
  days: { dayNumber: number; tasks: { text: string }[] }[];
  tempTask: string;
  setTempTask: (task: string) => void;
  addTempTask: (e: React.FormEvent) => void;
  saveDayTasks: () => void;
}
const TaskPopup: React.FC<TaskPopupProps> = ({
  showTaskPopup,
  setShowTaskPopup,
  currentDayIndex,
  days,
  tempTask,
  setTempTask,
  addTempTask,
  saveDayTasks,
}) => {
  console.log('TaskPopup rendering for day:', currentDayIndex);
  if (!showTaskPopup || currentDayIndex === null) return null;
  const currentDay = days.find((day) => day.dayNumber === currentDayIndex + 1);
  return (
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
        zIndex: 2000,
        maxWidth: '400px',
        width: '80%',
        overflow: 'auto',
      }}
    >
      <h3>Add Tasks for Day {currentDayIndex + 1}</h3>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          addTempTask(e);
        }}
      >
        <input
          type="text"
          value={tempTask}
          onChange={(e) => setTempTask(e.target.value)}
          placeholder="Enter task"
          style={{ width: '100%', padding: '5px', marginBottom: '10px', boxSizing: 'border-box' }}
        />
        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            justifyContent: 'flex-end',
            alignItems: 'center',
            gap: '10px',
            width: '100%',
          }}
        >
          <button
            type="submit"
            style={{
              padding: '5px 15px',
              backgroundColor: '#4CAF50',
              color: '#fff',
              border: 'none',
              borderRadius: '5px',
              cursor: 'pointer',
            }}
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => {
              setShowTaskPopup(false);
              saveDayTasks();
            }}
            style={{
              padding: '5px 15px',
              backgroundColor: '#D3D3D3',
              color: '#000',
              border: 'none',
              borderRadius: '5px',
              cursor: 'pointer',
            }}
          >
            Close
          </button>
        </div>
      </form>
      {currentDay && currentDay.tasks.length > 0 && (
        <div style={{ marginTop: '20px' }}>
          <h4>Tasks:</h4>
          <ul>
            {currentDay.tasks.map((task, index) => (
              <li key={index}>{task.text}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
export default TaskPopup;