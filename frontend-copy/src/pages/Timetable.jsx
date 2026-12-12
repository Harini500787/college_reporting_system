import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '../components/AppLayout';
import { useAuth } from '../context/authContextValue';
import { extractApiError } from '../services/api';
import {
  createTimetableEntry,
  getTimetable,
  updateTimetableRoom,
} from '../services/timetableService';
import { formatStatusLabel } from '../utils/formatters';
import '../App.css';

const DAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY'];

function Timetable() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [selectedDay, setSelectedDay] = useState('MONDAY');
  const [sectionFilter, setSectionFilter] = useState('');
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Admin inline room edit state
  const [editingEntryId, setEditingEntryId] = useState(null);
  const [newRoomValue, setNewRoomValue] = useState('');
  const [savingRoom, setSavingRoom] = useState(false);

  // Admin new entry form state
  const [sectionName, setSectionName] = useState('CSE-A');
  const [subjectName, setSubjectName] = useState('');
  const [dayOfWeek, setDayOfWeek] = useState('MONDAY');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [roomNumber, setRoomNumber] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    let cancelled = false;

    getTimetable()
      .then((res) => {
        if (!cancelled) {
          setEntries(res.data || []);
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(extractApiError(err, 'Unable to load timetable data.'));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const sections = useMemo(() => {
    const set = new Set(entries.map((e) => e.sectionName).filter(Boolean));
    return Array.from(set).sort();
  }, [entries]);

  const dayEntries = entries.filter(
    (entry) =>
      entry.dayOfWeek === selectedDay &&
      (!sectionFilter || entry.sectionName === sectionFilter)
  );

  const handleStartRoomEdit = (entry) => {
    setEditingEntryId(entry.id);
    setNewRoomValue(entry.roomNumber);
    setError('');
    setSuccess('');
  };

  const handleSaveRoom = async (entryId) => {
    if (!newRoomValue.trim() || savingRoom) return;
    setSavingRoom(true);
    setError('');
    setSuccess('');
    try {
      const res = await updateTimetableRoom(entryId, newRoomValue.trim());
      setEntries((prev) => prev.map((e) => (e.id === entryId ? res.data : e)));
      setEditingEntryId(null);
      setSuccess('Room updated and classroom change notice published.');
    } catch (err) {
      setError(extractApiError(err, 'Failed to update room number.'));
    } finally {
      setSavingRoom(false);
    }
  };

  const handleCreateEntry = async (e) => {
    e.preventDefault();
    if (creating) return;
    setError('');
    setSuccess('');

    if (endTime <= startTime) {
      setError('End time must be later than start time.');
      return;
    }

    setCreating(true);
    try {
      const res = await createTimetableEntry({
        sectionName: sectionName.trim(),
        subjectName: subjectName.trim(),
        dayOfWeek,
        startTime: `${startTime}:00`,
        endTime: `${endTime}:00`,
        roomNumber: roomNumber.trim(),
      });
      setEntries((prev) => [...prev, res.data]);
      setSubjectName('');
      setRoomNumber('');
      setSuccess('Timetable entry added successfully.');
    } catch (err) {
      setError(extractApiError(err, 'Failed to add timetable entry.'));
    } finally {
      setCreating(false);
    }
  };

  return (
    <AppLayout
      title={isAdmin ? 'Timetable Manager' : 'My Timetable'}
      subtitle="View weekly class schedules, subject timings, and assigned classrooms."
      headerActions={
        <Link to="/classroom-updates" className="secondary-btn">
          View Classroom Updates →
        </Link>
      }
    >
      {success && <div className="booking-success">{success}</div>}
      {error && <div className="error-banner">{error}</div>}

      <div className="filter-bar">
        <select
          value={sectionFilter}
          onChange={(e) => setSectionFilter(e.target.value)}
        >
          <option value="">All Sections</option>
          {sections.map((sec) => (
            <option key={sec} value={sec}>
              Section {sec}
            </option>
          ))}
        </select>
      </div>

      <div className="day-selector">
        {DAYS.map((day) => (
          <button
            key={day}
            type="button"
            className={selectedDay === day ? 'active-day' : ''}
            onClick={() => setSelectedDay(day)}
          >
            {formatStatusLabel(day)}
          </button>
        ))}
      </div>

      {loading ? (
        <p>Loading timetable...</p>
      ) : dayEntries.length === 0 ? (
        <div className="empty-state-box">
          <p>No classes scheduled for {formatStatusLabel(selectedDay)}.</p>
        </div>
      ) : (
        <div className="complaint-table">
          <table>
            <thead>
              <tr>
                <th>Time</th>
                <th>Subject</th>
                <th>Room</th>
                <th>Section</th>
                {isAdmin && <th>Update Room</th>}
              </tr>
            </thead>

            <tbody>
              {dayEntries.map((entry) => (
                <tr key={entry.id}>
                  <td>
                    {String(entry.startTime).slice(0, 5)} - {String(entry.endTime).slice(0, 5)}
                  </td>
                  <td>{entry.subjectName}</td>
                  <td>
                    {editingEntryId === entry.id ? (
                      <input
                        type="text"
                        value={newRoomValue}
                        onChange={(e) => setNewRoomValue(e.target.value)}
                        style={{ padding: '6px 10px', fontSize: '13px', width: '130px' }}
                      />
                    ) : (
                      entry.roomNumber
                    )}
                  </td>
                  <td>{entry.sectionName}</td>
                  {isAdmin && (
                    <td>
                      {editingEntryId === entry.id ? (
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button
                            type="button"
                            className="action-btn-sm"
                            disabled={savingRoom}
                            onClick={() => handleSaveRoom(entry.id)}
                          >
                            {savingRoom ? 'Saving...' : 'Save'}
                          </button>
                          <button
                            type="button"
                            className="action-btn-sm secondary-btn"
                            onClick={() => setEditingEntryId(null)}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="action-btn-sm"
                          onClick={() => handleStartRoomEdit(entry)}
                        >
                          Change Room
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {isAdmin && (
        <div className="issue-card" style={{ marginTop: '40px' }}>
          <h2>Add Class Schedule Entry</h2>
          <p>Create a new class slot in the campus timetable.</p>

          <form onSubmit={handleCreateEntry}>
            <label>Section</label>
            <input
              type="text"
              value={sectionName}
              onChange={(e) => setSectionName(e.target.value)}
              placeholder="Example: CSE-A"
              required
            />

            <label>Subject</label>
            <input
              type="text"
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              placeholder="Enter subject name"
              required
            />

            <label>Day of Week</label>
            <select value={dayOfWeek} onChange={(e) => setDayOfWeek(e.target.value)} required>
              {DAYS.map((d) => (
                <option key={d} value={d}>
                  {formatStatusLabel(d)}
                </option>
              ))}
            </select>

            <label>Start Time</label>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              required
            />

            <label>End Time</label>
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              required
            />

            <label>Room Number</label>
            <input
              type="text"
              value={roomNumber}
              onChange={(e) => setRoomNumber(e.target.value)}
              placeholder="Example: Room 204"
              required
            />

            <button type="submit" disabled={creating}>
              {creating ? 'Adding...' : 'Add Schedule Entry'}
            </button>
          </form>
        </div>
      )}
    </AppLayout>
  );
}

export default Timetable;
