import React from 'react';

interface TaskCalendarProps {
  date: Date | null;
  setDate: (date: Date | null) => void;
  tasks: any[];
  setModalDate: (date: Date | null) => void;
  setShowModal: (show: boolean) => void;
}

const TaskCalendar: React.FC<TaskCalendarProps> = ({
  date,
  setDate,
  tasks,
  setModalDate,
  setShowModal,
}) => {
  if (!date) return null;

  const year = date.getFullYear();
  const month = date.getMonth();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startDate = new Date(firstDay);
  startDate.setDate(startDate.getDate() - firstDay.getDay());
  const endDate = new Date(lastDay);
  endDate.setDate(endDate.getDate() + (6 - lastDay.getDay()));

  const dates: Date[] = [];
  let current = new Date(startDate);
  while (current <= endDate) {
    dates.push(new Date(current));
    current.setDate(current.getDate() + 1);
  }

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];

  const handlePrevMonth = () => {
    setDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setDate(new Date(year, month + 1, 1));
  };

  const openModal = (date: Date) => {
    setModalDate(date);
    setShowModal(true);
  };

  const tasksForDate = (date: Date) => {
    return tasks.filter(
      (t) => t.date.toDateString() === date.toDateString()
    );
  };

  const getTextColor = (bgColor: string) => {
    const r = parseInt(bgColor.slice(1, 3), 16);
    const g = parseInt(bgColor.slice(3, 5), 16);
    const b = parseInt(bgColor.slice(5, 7), 16);
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return lum > 0.5 ? '#000' : '#FFF';
  };

  return (
    <div style={{ width: '80%', padding: '10px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
        <button onClick={handlePrevMonth} style={{ padding: '5px 10px' }}>‹ Prev</button>
        <h2 style={{ margin: 0 }}>{`${monthNames[month]} ${year}`}</h2>
        <button onClick={handleNextMonth} style={{ padding: '5px 10px' }}>Next ›</button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '1px', backgroundColor: '#ddd' }}>
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
          <div key={day} style={{ backgroundColor: '#f0f0f0', padding: '10px', textAlign: 'center', fontWeight: 'bold' }}>
            {day}
          </div>
        ))}

        {dates.map((d, i) => {
          const isCurrentMonth = d.getMonth() === month;
          const isToday = d.toDateString() === today.toDateString();
          const dayTasks = tasksForDate(d);

          return (
                  <div
                   key={i}
                   onClick={() => isCurrentMonth && openModal(d)}
                   style={{
                    backgroundColor: isCurrentMonth ? '#fff' : '#f9f9f9',
                    // Ensure Min Height is responsive using viewport units or a relative value
                    minHeight: '10vh', /* Adjusted for better responsiveness */
                    padding: '5px',
                    border: '1px solid #eee',
                    cursor: isCurrentMonth ? 'pointer' : 'default',
                    position: 'relative',
                    opacity: isCurrentMonth ? 1 : 0.5,
                   }}
            >
              <div
                style={{
                  fontWeight: isToday ? 'bold' : 'normal',
                  color: isToday ? '#d00' : '#000',
                  textAlign: 'right',
                  padding: '2px 5px',
                  backgroundColor: isToday ? '#ffff0033' : 'transparent',
                }}
              >
                {d.getDate()}
              </div>
              <div style={{ marginTop: '5px', maxHeight: '70px', overflow: 'hidden' }}>
                {dayTasks.slice(0, 3).map((task: any, idx: number) => {
                  const bg = task.color || '#000';
                  const textColor = getTextColor(bg);
                  return (
                    <div
                      key={idx}
                      style={{
                        backgroundColor: bg,
                        color: textColor,
                        padding: '2px 4px',
                        margin: '1px 0',
                        borderRadius: '3px',
                        fontSize: '12px',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {task.completed ? '✓ ' : ''}{task.task}
                    </div>
                  );
                })}
                {dayTasks.length > 3 && (
                  <div style={{ fontSize: '11px', color: '#666', textAlign: 'center' }}>
                    +{dayTasks.length - 3} more
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default TaskCalendar;