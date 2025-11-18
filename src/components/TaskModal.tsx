import React from 'react';
import './TaskModal.css';

interface Task {
  id: number;
  date: Date;
  task: string;
  completed: boolean;
  color: string;
  client?: { name: string; color: string };
}

interface TaskModalProps {
  showModal: boolean;
  closeModal: () => void;
  tasksForDay: Task[];
  modalDate: Date | null;
  toggleTaskCompletion: (taskId: number) => void;
  zIndex: number;
  openEditTaskPopup: (task: Task) => void;
}

const getTextColor = (hexColor: string) => {
  hexColor = hexColor.replace('#', '');
  const r = parseInt(hexColor.substr(0, 2), 16);
  const g = parseInt(hexColor.substr(2, 2), 16);
  const b = parseInt(hexColor.substr(4, 2), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.5 ? '#000000' : '#FFFFFF';
};

const TaskModal: React.FC<TaskModalProps> = ({
  showModal,
  closeModal,
  tasksForDay,
  modalDate,
  toggleTaskCompletion,
  zIndex,
  openEditTaskPopup,
}) => {
  if (!showModal || !modalDate) return null;

  return (
    <div className="modal-overlay" style={{ zIndex }}>
      <div className="modal-content">
        <h3>Tasks for {modalDate.toDateString()}</h3>
        {tasksForDay.length === 0 ? (
          <p>No tasks for this day.</p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0 }}>
            {tasksForDay.map((task) => {
              // Safety: Skip if task is invalid
              if (!task || task.id == null) return null;

              return (
                <li
                  key={task.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    marginBottom: '10px',
                    backgroundColor: task.color || '#fff',
                    padding: '5px',
                    borderRadius: '5px',
                    color: getTextColor(task.color || '#fff'),
                  }}
                >
                  <input
                    type="checkbox"
                    checked={!!task.completed} // ← SAFE: converts undefined → false
                    onChange={() => toggleTaskCompletion(task.id)}
                    style={{ marginRight: '10px' }}
                  />
                  <span style={{ flex: 1, textDecoration: task.completed ? 'line-through' : 'none' }}>
                    {task.task}
                  </span>
                  <button
                    onClick={() => openEditTaskPopup(task)}
                    style={{
                      padding: '5px 10px',
                      backgroundColor: '#4CAF50',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '5px',
                      cursor: 'pointer',
                      fontSize: '12px',
                    }}
                  >
                    Edit
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <button
          onClick={closeModal}
          style={{
            marginTop: '20px',
            padding: '5px 15px',
            backgroundColor: '#D3D3D3',
            border: 'none',
            borderRadius: '5px',
            cursor: 'pointer',
          }}
        >
          Close
        </button>
      </div>
    </div>
  );
};

export default TaskModal;