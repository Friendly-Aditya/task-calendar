import React from 'react';

interface ProgressPopupProps {
  showProgressPopup: boolean;
  setShowProgressPopup: (show: boolean) => void;
  selectedClient: { name: string; color: string } | null;
  selectedProject: any | null;
  tasks: any[];
  setModalDate: (date: Date | null) => void;
  setShowModal: (show: boolean) => void;
  setModalZIndex: (z: number) => void;
  confirmDelete: (type: 'client' | 'project' | 'template', name: string, id?: number) => void;
  getClientDays: () => any[];
  getProjectDays: () => any[];
}

const ProgressPopup: React.FC<ProgressPopupProps> = ({
  showProgressPopup,
  setShowProgressPopup,
  selectedClient,
  selectedProject,
  tasks,
  setModalDate,
  setShowModal,
  setModalZIndex,
  confirmDelete,
  getClientDays,
  getProjectDays,
}) => {
  if (!showProgressPopup) return null;

  const isClient = !!selectedClient;
  const name = isClient ? selectedClient!.name : selectedProject!.name;
  const color = isClient ? selectedClient!.color : selectedProject!.color;
  const days = isClient ? getClientDays() : getProjectDays();
  const totalTasks = days.reduce((sum, d) => sum + d.total, 0);
  const doneTasks = days.reduce((sum, d) => sum + d.done, 0);
  const progress = totalTasks > 0 ? (doneTasks / totalTasks) * 100 : 0;

  const openDayModal = (dateStr: string) => {
    setModalDate(new Date(dateStr));
    setModalZIndex(2002);
    setShowModal(true);
    setShowProgressPopup(false);
  };

  const getTextColor = (hex: string) => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return lum > 0.5 ? '#000' : '#FFF';
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 2000,
      }}
    >
      <div
        style={{
          backgroundColor: '#fff',
          padding: '20px',
          borderRadius: '10px',
          width: '90%',
          maxWidth: '600px',
          maxHeight: '80vh',
          overflowY: 'auto',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
          <h2 style={{ margin: 0 }}>
            Progress: <span style={{ color }}>{name}</span>
          </h2>
          <button
            onClick={() => setShowProgressPopup(false)}
            style={{ fontSize: '20px', background: 'none', border: 'none', cursor: 'pointer' }}
          >
            ×
          </button>
        </div>

        {/* Overall Progress */}
        <div style={{ marginBottom: '20px', textAlign: 'center' }}>
          <div style={{ fontSize: '24px', fontWeight: 'bold' }}>
            {doneTasks} / {totalTasks} Tasks
          </div>
          <div style={{ width: '100%', backgroundColor: '#eee', borderRadius: '5px', margin: '10px 0' }}>
            <div
              style={{
                width: `${progress}%`,
                backgroundColor: color,
                height: '20px',
                borderRadius: '5px',
                transition: 'width 0.3s',
              }}
            />
          </div>
          <div style={{ fontSize: '14px', color: '#666' }}>{progress.toFixed(1)}% Complete</div>
        </div>

        {/* Day-wise Breakdown */}
        <div>
          <h3 style={{ margin: '15px 0 10px' }}>Day-wise Progress</h3>
          {days.length === 0 ? (
            <p style={{ textAlign: 'center', color: '#999' }}>No tasks found.</p>
          ) : (
            <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
              {days.map((day, idx) => {
                const dayProgress = day.total > 0 ? (day.done / day.total) * 100 : 0;
                return (
                  <div
                    key={idx}
                    onClick={() => openDayModal(day.date)}
                    style={{
                      border: '1px solid #ddd',
                      borderRadius: '8px',
                      padding: '10px',
                      marginBottom: '8px',
                      cursor: 'pointer',
                      backgroundColor: '#fafafa',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
                      <span>Day {day.dayNumber}</span>
                      <span>{new Date(day.date).toLocaleDateString()}</span>
                    </div>
                    <div style={{ margin: '8px 0' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                        <span>{day.done} / {day.total} done</span>
                        <span>{dayProgress.toFixed(0)}%</span>
                      </div>
                      <div style={{ width: '100%', backgroundColor: '#eee', borderRadius: '3px', height: '6px' }}>
                        <div
                          style={{
                            width: `${dayProgress}%`,
                            backgroundColor: color,
                            height: '100%',
                            borderRadius: '3px',
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Delete Button */}
        <div style={{ textAlign: 'center', marginTop: '20px' }}>
          <button
            onClick={() =>
              confirmDelete(
                isClient ? 'client' : 'project',
                name,
                isClient ? undefined : selectedProject!.id
              )
            }
            style={{
              padding: '10px 20px',
              backgroundColor: '#dc3545',
              color: '#fff',
              border: 'none',
              borderRadius: '5px',
              cursor: 'pointer',
            }}
          >
            Delete {isClient ? 'Client' : 'Project'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProgressPopup;