import React, { useState, useEffect } from 'react';
interface Task {
  id: number;
  date: Date;
  task: string;
  completed: boolean;
  color: string;
  client?: { name: string; color: string };
  client_id?: number | null;
}
interface EditTaskPopupProps {
  showEditTaskPopup: boolean;
  setShowEditTaskPopup: (show: boolean) => void;
  task: Task | null;
  saveTaskEdit: (taskId: number, newText: string, completed: boolean, applyToAll: boolean) => void;
  isProject: boolean;
}
const EditTaskPopup: React.FC<EditTaskPopupProps> = ({
  showEditTaskPopup,
  setShowEditTaskPopup,
  task,
  saveTaskEdit,
  isProject,
}) => {
  const [taskText, setTaskText] = useState('');
  const [completed, setCompleted] = useState(false);
  const [showApplyToAllPopup, setShowApplyToAllPopup] = useState(false);
  useEffect(() => {
    if (task) {
      setTaskText(task.task);
      setCompleted(task.completed);
    }
  }, [task]);
  const handleSave = () => {
    if (!task) return;
    if (!taskText.trim()) {
      alert('Task text cannot be empty');
      return;
    }
    if (isProject && taskText !== task.task) {
      setShowApplyToAllPopup(true);
    } else {
      saveTaskEdit(task.id, taskText, completed, false);
      setShowEditTaskPopup(false);
    }
  };
  const handleApplyToAllChoice = (applyToAll: boolean) => {
    if (task) {
      saveTaskEdit(task.id, taskText, completed, applyToAll);
      setShowEditTaskPopup(false);
      setShowApplyToAllPopup(false);
    }
  };
  if (!showEditTaskPopup || !task) return null;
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
        zIndex: 4000,
        width: '300px',
        overflow: 'auto'
      }}
    >
      <h3>Edit Task</h3>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSave();
        }}
      >
        <div style={{ marginBottom: '10px' }}>
          <label>Task:</label>
          <input
            type="text"
            value={taskText}
            onChange={(e) => setTaskText(e.target.value)}
            style={{ width: '100%', padding: '5px' }}
          />
        </div>
        <div style={{ marginBottom: '10px' }}>
          <label>
            Completed:
            <input
              type="checkbox"
              checked={completed}
              onChange={(e) => setCompleted(e.target.checked)}
              style={{ marginLeft: '10px' }}
            />
          </label>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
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
            onClick={() => setShowEditTaskPopup(false)}
            style={{
              padding: '5px 15px',
              backgroundColor: '#D3D3D3',
              border: 'none',
              borderRadius: '5px',
              cursor: 'pointer',
            }}
          >
            Cancel
          </button>
        </div>
      </form>
      {showApplyToAllPopup && (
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
            zIndex: 2001,
            width: '300px',
            overflow: 'auto',
            textAlign: 'center',
          }}
        >
          <h3>Apply Changes to All?</h3>
          <p>
            Do you want to apply the task name change to all instances of "{task.task}" or only this task?
          </p>
          <div style={{ display: 'flex', justifyContent: 'space-around', marginTop: '20px' }}>
            <button
              onClick={() => handleApplyToAllChoice(true)}
              style={{
                padding: '5px 15px',
                backgroundColor: '#4CAF50',
                color: '#fff',
                border: 'none',
                borderRadius: '5px',
                cursor: 'pointer',
              }}
            >
              All Instances
            </button>
            <button
              onClick={() => handleApplyToAllChoice(false)}
              style={{
                padding: '5px 15px',
                backgroundColor: '#D3D3D3',
                border: 'none',
                borderRadius: '5px',
                cursor: 'pointer',
              }}
            >
              This Task Only
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
export default EditTaskPopup;