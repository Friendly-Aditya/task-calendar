  import React, { useState, useEffect, useCallback } from 'react';
  import './App.css';
  import TaskCalendar from './components/TaskCalendar';
  import TaskModal from './components/TaskModal';
  import DaysPopup from './components/DaysPopup';
  import TaskPopup from './components/TaskPopup';
  import TemplateNamePopup from './components/TemplateNamePopup';
  import ProgressPopup from './components/ProgressPopup';
  import SingleTaskPopup from './components/SingleTaskPopup';
  import EditTaskPopup from './components/EditTaskPopup';
  import io from 'socket.io-client';



  const API_BASE_URL = process.env.REACT_APP_API_URL || 'https://task-calendar-api.onrender.com';

  interface Task {
    id: number;
    date: Date;
    task: string;
    completed: boolean; // Keep as boolean in frontend
    task_time?: string;
    color: string;
    client?: { name: string; color: string };
    client_id?: number | null;
    project?: { name: string; color: string };
    project_id?: number | null;
      user_id?: number;
  }

  interface Template {
    id: number;
    name: string;
    days: { dayNumber: number; tasks: { text: string }[] }[];
    client_id?: number | null;
    client_name?: string;
    client_color?: string;
  }

  interface Project {
    id: number;
    name: string;
    color: string;
  }

  const socket = io(API_BASE_URL, {
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
      transports: ['websocket', 'polling'],
     });

  const debounce = (func: (...args: any[]) => void, wait: number) => {
    let timeout: NodeJS.Timeout;
    return (...args: any[]) => {
      clearTimeout(timeout);
      timeout = setTimeout(() => func(...args), wait);
    };
  };

  function App() {
    const [date, setDate] = useState<Date | null>(new Date());
    const [tasks, setTasks] = useState<Task[]>([]);
    const [templates, setTemplates] = useState<Template[]>([]);
    const [projects, setProjects] = useState<Project[]>([]);
    const [showModal, setShowModal] = useState(false);
    const [modalDate, setModalDate] = useState<Date | null>(null);
    const [modalZIndex, setModalZIndex] = useState(1000);
    const [showDaysPopup, setShowDaysPopup] = useState(false);
    const [days, setDays] = useState<{ dayNumber: number; tasks: { text: string }[] }[]>([]);
    const [currentDayIndex, setCurrentDayIndex] = useState<number | null>(null);
    const [tempTask, setTempTask] = useState('');
    const [showTaskPopup, setShowTaskPopup] = useState(false);
    const [startDate, setStartDate] = useState<Date | null>(null);
    const [clientName, setClientName] = useState('');
    const [clientColor, setClientColor] = useState('#000000');
    const [showTemplateNamePopup, setShowTemplateNamePopup] = useState(false);
    const [newTemplateName, setNewTemplateName] = useState('');
    const [showProgressPopup, setShowProgressPopup] = useState(false);
    const [selectedClient, setSelectedClient] = useState<{ name: string; color: string } | null>(null);
    const [selectedProject, setSelectedProject] = useState<Project | null>(null);
    const [showSingleTaskPopup, setShowSingleTaskPopup] = useState(false);
    const [singleTask, setSingleTask] = useState('');
    const [singleColor, setSingleColor] = useState('#000000');
    const [singleTaskTime, setSingleTaskTime] = useState('');
    const [singleStartDate, setSingleStartDate] = useState<Date | null>(null);
    const [showMultipleTabsWarning, setShowMultipleTabsWarning] = useState(false);
    const [repeat, setRepeat] = useState(false);
    const [singleTillDate, setSingleTillDate] = useState<Date | null>(null);
    const [selectedDays, setSelectedDays] = useState<string[]>([]);
    const [isSaving, setIsSaving] = useState(false);
    const [showDeleteWarning, setShowDeleteWarning] = useState(false);
    const [entityToDelete, setEntityToDelete] = useState<{
      type: 'client' | 'project' | 'template';
      name: string;
      id?: number;
    } | null>(null);
    const [showEditTaskPopup, setShowEditTaskPopup] = useState(false);
    const [currentTask, setCurrentTask] = useState<Task | null>(null);
    const [projectName, setProjectName] = useState(''); // For SingleTaskPopup
    

    // Fetch Tasks
    const fetchTasks = useCallback(
      debounce(() => {
        console.log('Fetching tasks from /api/tasks');
        fetch(`${API_BASE_URL}/api/tasks`)
          .then((response) => {
            console.log('Received response from /api/tasks:', response.status);
            if (!response.ok) {
              throw new Error(`HTTP ${response.status}: Failed to fetch tasks`);
            }
            return response.json();
          })
          .then((data) => {

            const transformedTasks: Task[] = data.map((task: any) => ({
              id: task.id,
              date: new Date(task.date),
              task: task.task,
              // SAFE: Convert 0/1 → false/true, fallback to false
              completed: task.completed === 1 || task.completed === true,
              color: task.color || (task.client_name ? task.client_color : task.project_color || '#000000'),
              task_time: task.task_time,
              client: task.client_name ? { name: task.client_name, color: task.client_color } : undefined,
              client_id: task.client_id,
              project: task.project_name ? { name: task.project_name, color: task.project_color } : undefined,
              project_id: task.project_id,
            }));
            
            console.log('Transformed tasks:', transformedTasks);
            setTasks(transformedTasks);
          })
          .catch((error) => console.error('Error fetching tasks:', error.message, error.stack));
      }, 500),
      []
    );

    // Fetch Templates
    const fetchTemplates = useCallback(
      debounce(() => {
        console.log('Fetching templates from /api/templates');
        fetch(`${API_BASE_URL}/api/templates`)
          .then((response) => {
            console.log('Received response from /api/templates:', response.status);
            if (!response.ok) {
              throw new Error(`HTTP ${response.status}: Failed to fetch templates`);
            }
            return response.json();
          })
          .then((data) => {
            const transformedTemplates: Template[] = data.map((template: any) => ({
              id: template.id,
              name: template.name,
              days: typeof template.days === 'string' ? JSON.parse(template.days) : template.days,
              client_id: template.client_id,
              client_name: template.client_name,
              client_color: template.client_color,
            }));
            console.log('Transformed templates:', transformedTemplates);
            setTemplates(transformedTemplates);
          })
          .catch((error) => console.error('Error fetching templates:', error.message, error.stack));
      }, 500),
      []
    );

    // Fetch Projects
    const fetchProjects = useCallback(
      debounce(() => {
        console.log('Fetching projects from /api/projects');
        fetch(`${API_BASE_URL}/api/projects`)
          .then((response) => {
            console.log('Received response from /api/projects:', response.status);
            if (!response.ok) {
              throw new Error(`HTTP ${response.status}: Failed to fetch projects`);
            }
            return response.json();
          })
          .then((data) => {
            console.log('Fetched projects:', data);
            setProjects(data);
          })
          .catch((error) => console.error('Error fetching projects:', error.message, error.stack));
      }, 500),
      []
    );

    // --- NEW NOTIFICATION CHECKER ---
useEffect(() => {
  if (Notification.permission === "default") {
    Notification.requestPermission();
  }

  const checkTasks = () => {
    const now = new Date();
    const currentTime = now.getHours().toString().padStart(2, '0') + ":" + 
                        now.getMinutes().toString().padStart(2, '0');
    const todayStr = now.toDateString();

    tasks.forEach(t => {
      const taskDate = new Date(t.date).toDateString();
      // 1. Alert for tasks due RIGHT NOW
      if (!t.completed && taskDate === todayStr && t.task_time === currentTime) {
        new Notification("Task Reminder!", { body: `Time for: ${t.task}` });
      }
      // 2. Alert for PENDING tasks from previous days at 9:00 AM
      if (!t.completed && new Date(t.date) < now && taskDate !== todayStr && currentTime === "09:00") {
        new Notification("Pending Task!", { body: `You missed: ${t.task} from ${taskDate}` });
      }
    });
  };
  const interval = setInterval(checkTasks, 60000); 
  return () => clearInterval(interval);
}, [tasks]);

    // useEffect: Initial load + Socket listeners
    useEffect(() => {
      const channel = new BroadcastChannel('task_calendar_channel');
      channel.postMessage('new_instance');
      let instanceCount = 1;
      channel.onmessage = (event) => {
        if (event.data === 'new_instance') {
          instanceCount++;
          if (instanceCount > 1) {
            console.warn('Multiple tabs detected:', instanceCount);
            setShowMultipleTabsWarning(true);
          }
        }
      };

      fetchTasks();
      fetchTemplates();
      fetchProjects();

      socket.on('connect', () => console.log('Socket.io connected:', socket.id));
      socket.on('connect_error', (error) => console.error('Socket.io connect_error:', error.message));

      // --- START REPLACEMENT in src/App.tsx (inside useEffect) ---

      socket.on('taskUpdated', (data) => {
        console.log('Received taskUpdated socket event:', data);
        
        // FIX: Add defensive check for null/undefined data object
        if (!data) {
          console.warn('Received null/undefined data in taskUpdated event. Ignoring.');
          return;
        }
        
        // Check for deletion markers (used for cascading deletes)
        if (data.deleted) {
          if (data.client_id) {
            setTasks((prevTasks) => prevTasks.filter((t) => t.client_id !== data.client_id));
          } else if (data.project_id) {
            setTasks((prevTasks) => prevTasks.filter((t) => t.project_id !== data.project_id));
          }
        } else {
          // Handle update or creation
          setTasks((prevTasks) => {
            const existingIndex = prevTasks.findIndex((t) => t.id === data.id);
            
            const newTask: Task = {
              id: data.id,
              date: new Date(data.date),
              task: data.task,
              // SAFE: Convert backend 0/1 → boolean
              completed: data.completed === 1 || data.completed === true,
              color: data.color || (data.client_name ? data.client_color : data.project_color || '#000000'),
              client: data.client_name ? { name: data.client_name, color: data.client_color } : undefined,
              client_id: data.client_id,
              project: data.project_name ? { name: data.project_name, color: data.project_color } : undefined,
              project_id: data.project_id,
            };

            if (existingIndex >= 0) {
              return prevTasks.map((t, i) => (i === existingIndex ? newTask : t));
            } else {
              return [...prevTasks, newTask];
            }
          });
        }
      });

  // --- END REPLACEMENT in src/App.tsx ---

      socket.on('clientUpdated', (data) => {
        console.log('Received clientUpdated socket event:', data);
        if (data.deleted) {
          setTasks((prevTasks) => prevTasks.filter((t) => t.client_id !== data.id));
        } else {
          fetchTasks();
        }
      });

      socket.on('templateUpdated', (data) => {
        console.log('Received templateUpdated socket event:', data);
        if (data.deleted) {
          setTemplates((prevTemplates) => prevTemplates.filter((t) => t.id !== data.id));
        } else {
          setTemplates((prevTemplates) => {
            const existingIndex = prevTemplates.findIndex((t) => t.id === data.id);
            const newTemplate: Template = {
              id: data.id,
              name: data.name,
              days: JSON.parse(data.days),
              client_id: data.client_id,
              client_name: data.client_name,
              client_color: data.client_color,
            };
            if (existingIndex >= 0) {
              return prevTemplates.map((t, i) => (i === existingIndex ? newTemplate : t));
            } else {
              return [...prevTemplates, newTemplate];
            }
          });
        }
      });

      socket.on('projectUpdated', (data) => {
        console.log('Received projectUpdated socket event:', data);
        if (data.deleted) {
          setTasks((prevTasks) => prevTasks.filter((t) => t.project_id !== data.id));
          setProjects((prevProjects) => prevProjects.filter((p) => p.id !== data.id));
        } else {
          fetchProjects();
          fetchTasks();
        }
      });

      return () => {
        socket.off('connect');
        socket.off('connect_error');
        socket.off('taskUpdated');
        socket.off('clientUpdated');
        socket.off('templateUpdated');
        socket.off('projectUpdated');
        channel.close();
      };
    }, [fetchTasks, fetchTemplates, fetchProjects]);

    // Lock body scroll when popup open
    useEffect(() => {
      const isAnyPopupOpen =
        showModal ||
        showDaysPopup ||
        showTaskPopup ||
        showTemplateNamePopup ||
        showProgressPopup ||
        showSingleTaskPopup ||
        showEditTaskPopup ||
        showDeleteWarning;
      document.body.style.overflow = isAnyPopupOpen ? 'hidden' : 'auto';
      return () => {
        document.body.style.overflow = 'auto';
      };
    }, [
      showModal,
      showDaysPopup,
      showTaskPopup,
      showTemplateNamePopup,
      showProgressPopup,
      showSingleTaskPopup,
      showEditTaskPopup,
      showDeleteWarning,
    ]);

    const closeModal = () => {
      setShowModal(false);
      setModalDate(null);
      setModalZIndex(1000);
    };

    // --- START REPLACEMENT in src/App.tsx for toggleTaskCompletion function ---

    const toggleTaskCompletion = (taskId: number) => {
        const task = tasks.find((t) => t.id === taskId);
        if (!task) {
        console.warn(`Task with ID ${taskId} not found in local state`);
        return;
        }
      
        const newCompleted = !task.completed;
        const originalTasks = tasks; // Save original state for rollback
      
        // 1. OPTIMISTIC UPDATE: Update the state immediately for responsiveness
        setTasks((prev) =>
        prev.map((t) => (t.id === taskId ? { ...t, completed: newCompleted } : t))
        );
      
        // 2. Perform the API request to persist the change
        fetch(`${API_BASE_URL}/api/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        // Send boolean status for clarity
        body: JSON.stringify({ completed: newCompleted }),
        })
        .then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          // SUCCESS: No need to update state, socket event handles it globally.
        })
        .catch((err) => {
          console.error('Toggle failed:', err);
          // ROLLBACK: Revert local state if API fails
          setTasks(originalTasks);
          alert('Failed to update task. Please try again.');
        });
      };
      
      // --- END REPLACEMENT in src/App.tsx for toggleTaskCompletion function ---

    const openEditTaskPopup = (task: Task) => {
      setCurrentTask(task);
      setShowEditTaskPopup(true);
    };

    const saveTaskEdit = async (taskId: number, newText: string, completed: boolean, applyToAll: boolean) => {
      try {
        if (applyToAll) {
          const task = tasks.find((t) => t.id === taskId);
          if (task && task.project_id) {
            const projectTasks = tasks.filter((t) => t.project_id === task.project_id);
            const updates = projectTasks.map((pt) => ({
              id: pt.id,
              task: newText,
              completed,
            }));
            for (const update of updates) {
              const response = await fetch(`${API_BASE_URL}/api/tasks/${update.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ task: update.task, completed }),
              });
              if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || `Failed to update task ${update.id}`);
              }
            }
          } else {
            const response = await fetch(`${API_BASE_URL}/api/tasks/${taskId}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ task: newText, completed }),
            });
            if (!response.ok) {
              const errorData = await response.json();
              throw new Error(errorData.error || 'Failed to update task');
            }
          }
        } else {
          const response = await fetch(`${API_BASE_URL}/api/tasks/${taskId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ task: newText, completed }),
          });
          if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update task');
          }
        }
        setShowEditTaskPopup(false);
        setCurrentTask(null);
        fetchTasks();
      } catch (error: any) {
        console.error('Error saving task edit:', error.message, error.stack);
        alert(`Failed to save task: ${error.message || 'Unknown error'}. Please try again.`);
      }
    };

    const tasksForModal = modalDate
      ? tasks.filter((t) => t.date.toDateString() === modalDate.toDateString())
      : [];

    const addDay = () => {
      const maxDayNumber = days.length > 0 ? Math.max(...days.map((d) => d.dayNumber)) : 0;
      const newDayNumber = maxDayNumber + 1;
      setDays([...days, { dayNumber: newDayNumber, tasks: [] }]);
    };

    const openTaskPopup = (index: number) => {
      setCurrentDayIndex(index);
      setShowTaskPopup(true);
    };

    const addTempTask = (e: React.FormEvent) => {
      e.preventDefault();
      if (tempTask && currentDayIndex !== null) {
        const newDays = [...days];
        newDays[currentDayIndex].tasks = [...newDays[currentDayIndex].tasks, { text: tempTask }];
        setDays(newDays);
        setTempTask('');
      }
    };

    const saveDayTasks = () => {
      setShowTaskPopup(false);
    };

    const saveToCalendar = async () => {
      if (startDate && clientName) {
        try {
          console.log('Saving client:', { name: clientName, color: clientColor });
          const controller = new AbortController();
          const timeoutId = setTimeout(() => {
            console.error('Request to POST /api/clients timed out after 10s');
            controller.abort();
          }, 10000);
          const clientResponse = await fetch(`${API_BASE_URL}/api/clients`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: clientName, color: clientColor }),
            signal: controller.signal,
          });
          clearTimeout(timeoutId);
          if (!clientResponse.ok) {
            const errorData = await clientResponse.json();
            throw new Error(errorData.error || 'Failed to create client');
          }
          const client = await clientResponse.json();
          let currentDate = new Date(startDate);
          const sortedDays = [...days].sort((a, b) => a.dayNumber - b.dayNumber);
          const tasksToSave = [];
          for (const day of sortedDays) {
            for (const task of day.tasks) {
              console.log('Preparing task:', { date: currentDate.toISOString(), task: task.text });
              tasksToSave.push({
                date: currentDate.toISOString(),
                task: task.text,
                completed: false,
                color: clientColor,
                client_id: client.id,
              });
            }
            currentDate.setDate(currentDate.getDate() + 1);
          }
          const taskController = new AbortController();
          const taskTimeoutId = setTimeout(() => {
            console.error('Request to POST /api/tasks/bulk timed out after 10s');
            taskController.abort();
          }, 10000);
          const taskResponse = await fetch(`${API_BASE_URL}/api/tasks/bulk`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ tasks: tasksToSave }),
            signal: taskController.signal,
          });
          clearTimeout(taskTimeoutId);
          if (!taskResponse.ok) {
            const errorData = await taskResponse.json();
            throw new Error(errorData.error || 'Failed to create tasks');
          }
          setShowDaysPopup(false);
          setDays([]);
          setClientName('');
          setClientColor('#000000');
          fetchTasks();
        } catch (error: any) {
          console.error('Error saving to calendar:', error.message, error.stack);
          const errorMsg = error.message.includes('already exists')
            ? 'Client name already exists. Please choose a different name.'
            : error.message || 'Unknown error';
          alert(`Failed to save: ${errorMsg}. Please try again.`);
        }
      }
    };

    const saveAsTemplate = () => {
      setShowTemplateNamePopup(true);
    };

    const confirmTemplateName = async () => {
      if (newTemplateName && days.length > 0) {
        try {
          let clientId = null;
          if (clientName) {
            console.log('Saving client for template:', { name: clientName, color: clientColor });
            const controller = new AbortController();
            const timeoutId = setTimeout(() => {
              console.error('Request to POST /api/clients timed out after 10s');
              controller.abort();
            }, 10000);
            const clientResponse = await fetch(`${API_BASE_URL}/api/clients`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ name: clientName, color: clientColor }),
              signal: controller.signal,
            });
            clearTimeout(timeoutId);
            if (!clientResponse.ok) {
              const errorData = await clientResponse.json();
              throw new Error(errorData.error || 'Failed to create client');
            }
            const client = await clientResponse.json();
            clientId = client.id;
          }
          console.log('Saving template:', { name: newTemplateName, client_id: clientId, days });
          const controller = new AbortController();
          const timeoutId = setTimeout(() => {
            console.error('Request to POST /api/templates timed out after 10s');
            controller.abort();
          }, 10000);
          const templateResponse = await fetch(`${API_BASE_URL}/api/templates`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: newTemplateName, client_id: clientId, days }),
            signal: controller.signal,
          });
          clearTimeout(timeoutId);
          if (!templateResponse.ok) {
            const errorData = await templateResponse.json();
            throw new Error(errorData.error || 'Failed to create template');
          }
          setShowTemplateNamePopup(false);
          setNewTemplateName('');
          fetchTemplates();
        } catch (error: any) {
          console.error('Error saving template:', error.message, error.stack);
          const errorMsg = error.message.includes('already exists')
            ? 'Client name already exists. Please choose a different name.'
            : error.message || 'Unknown error';
          alert(`Failed to save template: ${errorMsg}. Please try again.`);
        }
      }
    };

    const applyTemplate = (template: Template) => {
      setDays(JSON.parse(JSON.stringify(template.days)));
      if (template.client_name && template.client_color) {
        setClientName(template.client_name);
        setClientColor(template.client_color);
      } else {
        setClientName('');
        setClientColor('#000000');
      }
      setShowDaysPopup(true);
    };

    const deleteTemplate = (id: number, name: string) => {
      setEntityToDelete({ type: 'template', name, id });
      setShowDeleteWarning(true);
    };

    const saveSingleTask = async () => {
      if (!singleTask || !singleStartDate || isSaving) {
        alert('Please provide a task and start date.');
        return;
      }
      setIsSaving(true);

      let projectId: number | null = null;
      const effectiveProjectName = projectName.trim() || singleTask;
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => {
          controller.abort();
        }, 10000);
        const response = await fetch(`${API_BASE_URL}/api/projects`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: effectiveProjectName, color: singleColor || '#000000' }),
          signal: controller.signal,
        });
        clearTimeout(timeoutId);
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Failed to create project');
        }
        const project = await response.json();
        projectId = project.id;
      } catch (error: any) {
        console.error('Error creating project:', error.message, error.stack);
        alert(`Failed to create project: ${error.message || 'Unknown error'}. Please try again.`);
        setIsSaving(false);
        return;
      }

      try {
        if (!singleStartDate || isNaN(singleStartDate.getTime())) {
          throw new Error('Invalid start date');
        }
        let current = new Date(singleStartDate.getTime());
        let end = repeat && singleTillDate ? new Date(singleTillDate.getTime()) : new Date(singleStartDate.getTime());
        if (end < current) {
          throw new Error('End date cannot be before start date');
        }
        const tasksToSave = [];
        let taskCount = 0;
        const MAX_TASKS = 100;
        while (current <= end && taskCount < MAX_TASKS) {
          let add = false;
          if (repeat) {
            if (selectedDays.includes('Every Day')) {
              add = true;
            } else {
              const weekday = current.toLocaleString('en-us', { weekday: 'long' });
              if (selectedDays.includes(weekday)) {
                add = true;
              }
            }
          } else {
            add = current.toDateString() === singleStartDate.toDateString();
          }
          if (add) {
            const dateStr = current.toISOString();
            if (isNaN(new Date(dateStr).getTime())) {
              console.error('Invalid date generated:', dateStr);
              throw new Error(`Invalid date generated: ${dateStr}`);
            }
            tasksToSave.push({
              date: dateStr,
              task: singleTask,
              completed: false,
              color: singleColor || '#000000',
              client_id: null,
              project_id: projectId,
            });
            taskCount++;
          }
          current.setDate(current.getDate() + 1);
        }
        if (tasksToSave.length === 0) {
          throw new Error('No valid dates selected for the task');
        }
        if (taskCount >= MAX_TASKS) {
          console.warn(`Task count capped at ${MAX_TASKS} to prevent overload`);
        }
        console.log(`Prepared ${tasksToSave.length} tasks for saving:`, JSON.stringify(tasksToSave, null, 2));
        const controller = new AbortController();
        const timeoutId = setTimeout(() => {
          console.error('Request to /api/tasks/bulk timed out after 60s');
          controller.abort();
        }, 60000);
        try {
          console.log('Attempting POST to /api/tasks/bulk');
          const response = await fetch(`${API_BASE_URL}/api/tasks/bulk`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ tasks: tasksToSave }),
            signal: controller.signal,
          });
          clearTimeout(timeoutId);
          if (!response.ok) {
            let errorData;
            try {
              errorData = await response.json();
            } catch (e) {
              errorData = { error: `HTTP ${response.status}: Failed to parse error response` };
            }
            console.error('Bulk insert failed:', errorData, { status: response.status, statusText: response.statusText });
            throw new Error(errorData.error || `HTTP ${response.status}: Failed to create tasks`);
          }
        } catch (bulkError: any) {
          console.error('Bulk insert error:', bulkError.message, bulkError.stack);
          console.log('Falling back to individual /api/tasks inserts');
          for (let index = 0; index < tasksToSave.length; index++) {
            const task = tasksToSave[index];
            console.log(`Attempting POST to /api/tasks for task ${index + 1}/${tasksToSave.length}:`, task);
            const taskController = new AbortController();
            const taskTimeoutId = setTimeout(() => {
              console.error(`Request to /api/tasks for task ${index + 1} timed out after 10s`);
              taskController.abort();
            }, 10000);
            try {
              const response = await fetch(`${API_BASE_URL}/api/tasks`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(task),
                signal: taskController.signal,
              });
              clearTimeout(taskTimeoutId);
              if (!response.ok) {
                let errorData;
                try {
                  errorData = await response.json();
                } catch (e) {
                  errorData = { error: `HTTP ${response.status}: Failed to parse error response` };
                }
                console.error(`Single task insert failed for task ${index + 1}:`, task, errorData);
                throw new Error(errorData.error || `HTTP ${response.status}: Failed to create task ${index + 1}`);
              }
            } catch (taskError: any) {
              console.error(`Error inserting task ${index + 1}:`, taskError.message, taskError.stack);
              throw taskError;
            } finally {
              clearTimeout(taskTimeoutId);
            }
          }
        } finally {
          clearTimeout(timeoutId);
        }
      } catch (error: any) {
        console.error('Error saving single task:', error.message, error.stack);
        alert(`Failed to save tasks: ${error.message || 'Unknown error'}. Please try again.`);
      } finally {
        setShowSingleTaskPopup(false);
        setSingleTask('');
        setSingleColor('#000000');
        setSingleStartDate(null);
        setRepeat(false);
        setSingleTillDate(null);
        setSelectedDays([]);
        setProjectName('');
        setIsSaving(false);
        fetchTasks(); 
        fetchProjects(); 
      }
    };

    const getUniqueClients = () => {
      const uniqueClients = Array.from(
        new Set(tasks.filter((t) => t.client).map((t) => JSON.stringify(t.client)))
      );
      return uniqueClients.map((c) => JSON.parse(c) as { name: string; color: string });
    };

    const getUniqueProjects = () => projects;

    const getClientProgress = (clientName: string) => {
      const clientTasks = tasks.filter((t) => t.client && t.client.name === clientName);
      const total = clientTasks.length;
      const done = clientTasks.filter((t) => t.completed).length;
      return { total, done, pending: total - done };
    };

    const getProjectProgress = (project: Project) => {
      const projectTasks = tasks.filter((t) => t.project_id === project.id);
      const total = projectTasks.length;
      const done = projectTasks.filter((t) => t.completed).length;
      return { total, done, pending: total - done };
    };

    const getClientDays = () => {
      if (!selectedClient) return [];
      const clientTasks = tasks.filter((t) => t.client && t.client.name === selectedClient.name);
      const uniqueDates = Array.from(new Set(clientTasks.map((t) => t.date.toDateString()))).sort(
        (a: string, b: string) => new Date(a).getTime() - new Date(b).getTime()
      );
      return uniqueDates.map((d: string, index: number) => {
        const dayTasks = clientTasks.filter((t) => t.date.toDateString() === d);
        const done = dayTasks.filter((t) => t.completed).length;
        return { dayNumber: index + 1, date: d, total: dayTasks.length, done };
      });
    };

    const getProjectDays = () => {
      if (!selectedProject) return [];
      const projectTasks = tasks.filter((t) => t.project_id === selectedProject.id);
      const uniqueDates = Array.from(new Set(projectTasks.map((t) => t.date.toDateString()))).sort(
        (a: string, b: string) => new Date(a).getTime() - new Date(b).getTime()
      );
      return uniqueDates.map((d: string, index: number) => {
        const dayTasks = projectTasks.filter((t) => t.date.toDateString() === d);
        const done = dayTasks.filter((t) => t.completed).length;
        return { dayNumber: index + 1, date: d, total: dayTasks.length, done };
      });
    };

    const openProgressPopup = (client: { name: string; color: string } | null, project: Project | null) => {
      setSelectedClient(client);
      setSelectedProject(project);
      setShowProgressPopup(true);
    };

    const confirmDelete = (type: 'client' | 'project' | 'template', name: string, id?: number) => {
      setEntityToDelete({ type, name, id });
      setShowDeleteWarning(true);
    };

    // --- START REPLACEMENT in src/App.tsx for handleDeleteConfirmation function ---

    const handleDeleteConfirmation = async (confirm: boolean) => {
        if (confirm && entityToDelete) {
        try {
          if (entityToDelete.type === 'client') {
          const clientTasks = tasks.filter((t) => t.client && t.client.name === entityToDelete.name);
          const clientId = clientTasks[0]?.client_id;
          if (!clientId) {
            console.error('Client ID not found for:', entityToDelete.name);
            alert('Client not found. Please try again.');
            return;
          }
          console.log('Deleting client:', { id: clientId, name: entityToDelete.name });
          const controller = new AbortController();
          const timeoutId = setTimeout(() => {
            console.error('Request to DELETE /api/clients timed out after 10s');
            controller.abort();
          }, 10000);
          const response = await fetch(`${API_BASE_URL}/api/clients/${clientId}`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
          });
          clearTimeout(timeoutId);
          if (!response.ok) {
            const text = await response.text();
            console.error('DELETE /api/clients response:', text);
            let errorData;
            try {
            errorData = JSON.parse(text);
            } catch (e) {
            console.error('Failed to parse DELETE response:', e instanceof Error ? e.message : String(e));
            errorData = { error: `HTTP ${response.status}: ${text || 'Failed to parse error response'}` };
            }
            throw new Error(errorData.error || `Failed to delete client (HTTP ${response.status})`);
          }
          } else if (entityToDelete.type === 'project') {
          const projectId = entityToDelete.id;
          if (!projectId) {
            console.error('Project ID not found for:', entityToDelete.name);
            alert('Project not found. Please try again.');
            return;
          }
          console.log('Deleting project:', { id: projectId, name: entityToDelete.name });
          const controller = new AbortController();
          const timeoutId = setTimeout(() => {
            console.error('Request to DELETE /api/projects timed out after 10s');
            controller.abort();
          }, 10000);
          const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
          });
          clearTimeout(timeoutId);
          if (!response.ok) {
            const text = await response.text();
            console.error('DELETE /api/projects response:', text);
            let errorData;
            try {
            errorData = JSON.parse(text);
            } catch (e) {
            console.error('Failed to parse DELETE response:', e instanceof Error ? e.message : String(e));
            errorData = { error: `HTTP ${response.status}: ${text || 'Failed to parse error response'}` };
            }
            throw new Error(errorData.error || `Failed to delete project (HTTP ${response.status})`);
          }
          } else if (entityToDelete.type === 'template') {
          const templateId = entityToDelete.id;
          if (!templateId) {
            console.error('Template ID not found for:', entityToDelete.name);
            alert('Template not found. Please try again.');
            return;
          }
          console.log('Deleting template:', { id: templateId, name: entityToDelete.name });
          const controller = new AbortController();
          const timeoutId = setTimeout(() => {
            console.error('Request to DELETE /api/templates timed out after 10s');
            controller.abort();
          }, 10000);
          const response = await fetch(`${API_BASE_URL}/api/templates/${templateId}`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
          });
          clearTimeout(timeoutId);
          if (!response.ok) {
            const text = await response.text();
            console.error('DELETE /api/templates response:', text);
            let errorData;
            try {
            errorData = JSON.parse(text);
            } catch (e) {
            console.error('Failed to parse DELETE response:', e instanceof Error ? e.message : String(e));
            errorData = { error: `HTTP ${response.status}: ${text || 'Failed to parse error response'}` };
            }
            throw new Error(errorData.error || `Failed to delete template (HTTP ${response.status})`);
          }
          }
      
          // --- START AUTO-FETCHING FIX (Issue 4) ---
          if (entityToDelete.type === 'template') {
          fetchTemplates(); // Only refresh templates list
          } else {
          fetchTasks(); // Refresh tasks (affected by client/project cascading delete)
          if (entityToDelete.type === 'project') {
            fetchProjects(); // Refresh projects list (if deleting a project)
          }
          // Client deletion is only concerned with tasks and implicitly client list refresh in task fetch
          }
          // --- END AUTO-FETCHING FIX (Issue 4) ---
      
          setShowProgressPopup(false);
          setSelectedClient(null);
          setSelectedProject(null);
        } catch (error: any) {
          console.error('Error deleting entity:', error.message, error.stack);
          alert(`Failed to delete ${entityToDelete.type}: ${error.message || 'Unknown error'}. Please try again.`);
        }
        }
        setShowDeleteWarning(false);
        setEntityToDelete(null);
      };
      
      // --- END REPLACEMENT in src/App.tsx for handleDeleteConfirmation function ---

    const getTextColor = (hexColor: string, backgroundColor: string = '#FFFFFF') => {
      hexColor = hexColor.replace('#', '');
      const r = parseInt(hexColor.substr(0, 2), 16);
      const g = parseInt(hexColor.substr(2, 2), 16);
      const b = parseInt(hexColor.substr(4, 2), 16);
      const isNearWhite = r > 240 && g > 240 && b > 240;
      if (isNearWhite && backgroundColor === '#FFFFFF') {
        return '#333333';
      }
      const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      return luminance > 0.5 ? '#000000' : '#FFFFFF';
    };

    return (
      <div style={{ padding: '20px' }}>
        <h1>Task Calendar</h1>
        {showMultipleTabsWarning && (
          <div
            style={{
              position: 'fixed',
              top: '10px',
              left: '50%',
              transform: 'translateX(-50%)',
              background: '#FFF3CD',
              padding: '10px 20px',
              borderRadius: '5px',
              border: '1px solid #FFECB5',
              zIndex: 2001,
              maxWidth: '400px',
              textAlign: 'center',
            }}
          >
            <p>Multiple tabs detected. Please close other tabs to avoid performance issues.</p>
            <button
              onClick={() => setShowMultipleTabsWarning(false)}
              style={{ padding: '5px 10px', marginTop: '10px', cursor: 'pointer' }}
            >
              Close
            </button>
          </div>
        )}
        <div style={{ display: 'flex', flexDirection: 'column', minHeight: '80vh' }}>
          <div
            style={{
              height: '100px',
              background: '#f0f0f0',
              marginBottom: '20px',
              overflowX: 'auto',
              whiteSpace: 'nowrap',
              display: 'flex',
              gap: '10px',
              padding: '10px',
            }}
          >
            <h3 style={{ marginRight: '20px', color: '#333' }}>Projects:</h3>
            {getUniqueProjects().map((project) => {
              const progress = getProjectProgress(project);
              const textColor = getTextColor(project.color);
              return (
                <div
                  key={project.id}
                  onClick={() => openProgressPopup(null, project)}
                  style={{
                    cursor: 'pointer',
                    borderRadius: '8px',
                    boxShadow: '0 0 5px rgba(0,0,0,0.1)',
                    display: 'inline-block',
                    minWidth: '200px',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      backgroundColor: project.color,
                      padding: '10px',
                      color: textColor,
                      fontWeight: 'bold',
                      textAlign: 'center',
                    }}
                  >
                    {project.name}
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '10px',
                      backgroundColor: '#fff',
                      color: '#000000',
                    }}
                  >
                    <div style={{ marginRight: '10px' }}>
                      {progress.done}/{progress.total}
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span>Done</span> | <span>Total</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <div
            style={{
              height: '100px',
              background: '#f0f0f0',
              marginBottom: '20px',
              overflowX: 'auto',
              whiteSpace: 'nowrap',
              display: 'flex',
              gap: '10px',
              padding: '10px',
            }}
          >
            <h3 style={{ marginRight: '20px', color: '#333' }}>Clients:</h3>
            {getUniqueClients().map((client, index) => {
              const progress = getClientProgress(client.name);
              const textColor = getTextColor(client.color);
              return (
                <div
                  key={index}
                  onClick={() => openProgressPopup(client, null)}
                  style={{
                    cursor: 'pointer',
                    borderRadius: '8px',
                    boxShadow: '0 0 5px rgba(0,0,0,0.1)',
                    display: 'inline-block',
                    minWidth: '200px',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      backgroundColor: client.color,
                      padding: '10px',
                      color: textColor,
                      fontWeight: 'bold',
                      textAlign: 'center',
                    }}
                  >
                    {client.name}
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '10px',
                      backgroundColor: '#fff',
                      color: '#000000',
                    }}
                  >
                    <div style={{ marginRight: '10px' }}>
                      {progress.done}/{progress.total}
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span>Done</span> | <span>Total</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <div style={{ display: 'flex', flex: 1 }}>
            <div style={{ width: '20%', background: '#f0f0f0', marginRight: '20px', padding: '10px' }}>
              <button
                onClick={() => setShowSingleTaskPopup(true)}
                style={{ marginTop: '10px', padding: '5px 10px', width: '100%' }}
              >
                Add Single Task
              </button>
              <button
                onClick={() => setShowDaysPopup(true)}
                style={{ marginTop: '10px', padding: '5px 10px', width: '100%' }}
              >
                Add Days and Tasks
              </button>
              <div style={{ marginTop: '20px', borderTop: '1px solid #ccc', paddingTop: '10px' }}>
                <h3>Templates</h3>
                <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
                  {templates.map((template, index) => (
                    <div key={index} style={{ display: 'flex', alignItems: 'center', marginTop: '5px' }}>
                      <button
                        onClick={() => applyTemplate(template)}
                        style={{ padding: '5px 10px', width: '80%', display: 'block' }}
                      >
                        {template.name}
                      </button>
                      <button
                        onClick={() => deleteTemplate(template.id, template.name)}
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
              </div>
            </div>
            <TaskCalendar
              date={date}
              setDate={setDate}
              tasks={tasks}
              setModalDate={setModalDate}
              setShowModal={setShowModal}
            />
          </div>
        </div>
        <TaskModal
          showModal={showModal}
          closeModal={closeModal}
          tasksForDay={tasksForModal}
          modalDate={modalDate}
          toggleTaskCompletion={toggleTaskCompletion}
          zIndex={modalZIndex}
          openEditTaskPopup={openEditTaskPopup}
        />
        <DaysPopup
          showDaysPopup={showDaysPopup}
          setShowDaysPopup={setShowDaysPopup}
          days={days}
          setDays={setDays}
          addDay={addDay}
          openTaskPopup={openTaskPopup}
          startDate={startDate}
          setStartDate={setStartDate}
          saveToCalendar={saveToCalendar}
          clientName={clientName}
          setClientName={setClientName}
          clientColor={clientColor}
          setClientColor={setClientColor}
          saveAsTemplate={saveAsTemplate}
        />
        <TemplateNamePopup
          showTemplateNamePopup={showTemplateNamePopup}
          setShowTemplateNamePopup={setShowTemplateNamePopup}
          newTemplateName={newTemplateName}
          setNewTemplateName={setNewTemplateName}
          confirmTemplateName={confirmTemplateName}
        />
        <TaskPopup
          showTaskPopup={showTaskPopup}
          setShowTaskPopup={setShowTaskPopup}
          currentDayIndex={currentDayIndex}
          days={days}
          tempTask={tempTask}
          setTempTask={setTempTask}
          addTempTask={addTempTask}
          saveDayTasks={saveDayTasks}
        />
        <ProgressPopup
          showProgressPopup={showProgressPopup}
          setShowProgressPopup={setShowProgressPopup}
          selectedClient={selectedClient}
          selectedProject={selectedProject}
          tasks={tasks}
          setModalDate={setModalDate}
          setShowModal={setShowModal}
          setModalZIndex={setModalZIndex}
          confirmDelete={confirmDelete}
          getClientDays={getClientDays}
          getProjectDays={getProjectDays}
        />
        <SingleTaskPopup
          showSingleTaskPopup={showSingleTaskPopup}
          setShowSingleTaskPopup={setShowSingleTaskPopup}
          singleTask={singleTask}
          setSingleTask={setSingleTask}
          singleColor={singleColor}
          setSingleColor={setSingleColor}
          singleTaskTime={singleTaskTime}
          setSingleTaskTime={setSingleTaskTime}
          singleStartDate={singleStartDate}
          setSingleStartDate={setSingleStartDate}
          repeat={repeat}
          setRepeat={setRepeat}
          singleTillDate={singleTillDate}
          setSingleTillDate={setSingleTillDate}
          selectedDays={selectedDays}
          setSelectedDays={setSelectedDays}
          saveSingleTask={saveSingleTask}
          isSaving={isSaving}
          projectName={projectName}
          setProjectName={setProjectName}
        />
        <EditTaskPopup
          showEditTaskPopup={showEditTaskPopup}
          setShowEditTaskPopup={setShowEditTaskPopup}
          task={currentTask}
          saveTaskEdit={saveTaskEdit}
          isProject={currentTask ? !!currentTask.project_id : false}
        />
        {showDeleteWarning && entityToDelete && (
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
              maxWidth: '300px',
              width: '80%',
              textAlign: 'center',
              overflow: 'auto'
            }}
          >
            <h3>Confirm Deletion</h3>
            <p>
              Are you sure you want to delete {entityToDelete.type} "{entityToDelete.name}"? This action cannot be undone.
            </p>
            <div style={{ display: 'flex', justifyContent: 'space-around', marginTop: '20px' }}>
              <button
                onClick={() => handleDeleteConfirmation(true)}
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
                onClick={() => handleDeleteConfirmation(false)}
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
    );
  }

  export default App;