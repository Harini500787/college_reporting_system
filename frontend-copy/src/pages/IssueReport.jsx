import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '../components/AppLayout';
import { extractApiError } from '../services/api';
import { getCategories, submitComplaint } from '../services/complaintService';
import '../App.css';

function IssueReport() {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [categories, setCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [location, setLocation] = useState('');
  const [priority, setPriority] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    getCategories()
      .then((res) => {
        if (!cancelled) {
          setCategories(res.data || []);
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(extractApiError(err, 'Unable to load complaint categories.'));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingCategories(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    setError('');
    setMessage('');

    if (title.trim().length < 5) {
      setError('Complaint title must contain at least 5 characters.');
      return;
    }

    if (description.trim().length < 15) {
      setError('Description must contain at least 15 characters.');
      return;
    }

    if (!categoryId || !location.trim() || !priority) {
      setError('Please complete all required fields.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitComplaint({
        title: title.trim(),
        description: description.trim(),
        categoryId: Number(categoryId),
        location: location.trim(),
        priority,
      });

      setMessage(`Complaint #${res.data.id} submitted successfully!`);
      setTitle('');
      setDescription('');
      setCategoryId('');
      setLocation('');
      setPriority('');
    } catch (err) {
      setError(extractApiError(err, 'Failed to submit complaint.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppLayout
      title="Report an Issue"
      subtitle="Submit a campus facility complaint for quick administrative assignment and resolution."
      headerActions={
        <Link to="/track-complaints" className="secondary-btn">
          Track Complaints →
        </Link>
      }
    >
      <div className="login-card issue-card" style={{ marginTop: '10px' }}>
        <h2>Complaint Details</h2>
        <p>Provide accurate location and priority details so maintenance staff can respond quickly.</p>

        <form onSubmit={handleSubmit}>
          <label>Complaint Title</label>
          <input
            type="text"
            placeholder="Enter complaint title (min 5 characters)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            minLength={5}
            maxLength={150}
            required
          />

          <label>Description</label>
          <textarea
            placeholder="Describe the issue in detail (min 15 characters)"
            rows="4"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            minLength={15}
            required
          />

          <label>Category</label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            disabled={loadingCategories}
            required
          >
            <option value="">
              {loadingCategories ? 'Loading categories...' : 'Select category'}
            </option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <label>Location</label>
          <input
            type="text"
            placeholder="Enter building / room number"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            maxLength={120}
            required
          />

          <label>Priority</label>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            required
          >
            <option value="">Select priority</option>
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
            <option value="URGENT">Urgent</option>
          </select>

          {error && <div className="error-banner">{error}</div>}

          {message && (
            <div className="booking-success">
              {message}{' '}
              <Link to="/track-complaints" style={{ textDecoration: 'underline' }}>
                Track Status
              </Link>
            </div>
          )}

          <button type="submit" disabled={submitting || loadingCategories}>
            {submitting ? 'Submitting...' : 'Submit Complaint'}
          </button>
        </form>
      </div>
    </AppLayout>
  );
}

export default IssueReport;
