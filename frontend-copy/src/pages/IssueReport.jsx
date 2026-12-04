
import { useState } from 'react';
import '../App.css';

function IssueReport() {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [location, setLocation] = useState('');
  const [priority, setPriority] = useState('');
  const [image, setImage] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();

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

    if (!category || !location.trim() || !priority) {
      setError('Please complete all required fields.');
      return;
    }

    if (image) {
      if (!image.type.startsWith('image/')) {
        setError('Please upload a valid image file.');
        return;
      }

      if (image.size > 5 * 1024 * 1024) {
        setError('Image size must not exceed 5 MB.');
        return;
      }
    }

    setMessage(
      'Complaint details are valid! Actual submission will be available after backend integration.'
    );

    setTitle('');
    setDescription('');
    setCategory('');
    setLocation('');
    setPriority('');
    setImage(null);
    e.target.reset();
  };

  return (
    <div className="login-page">
      <div className="login-card issue-card">
        <h1>Report an Issue</h1>
        <p>Tell us about the problem on your campus.</p>

        <form onSubmit={handleSubmit}>
          <label>Complaint Title</label>
          <input
            type="text"
            placeholder="Enter complaint title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />

          <label>Description</label>
          <textarea
            placeholder="Describe the issue in detail"
            rows="4"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
          />

          <label>Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            required
          >
            <option value="">Select category</option>
            <option value="classroom">Classroom</option>
            <option value="electrical">Electrical</option>
            <option value="maintenance">Maintenance</option>
            <option value="cleanliness">Cleanliness</option>
            <option value="water">Water Supply</option>
            <option value="other">Other</option>
          </select>

          <label>Location</label>
          <input
            type="text"
            placeholder="Enter building / room number"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            required
          />

          <label>Priority</label>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            required
          >
            <option value="">Select priority</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>

          <label>Upload Image (Optional)</label>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setImage(e.target.files[0] || null)}
          />

          {error && (
            <p style={{ color: 'red', marginTop: '10px' }}>
              {error}
            </p>
          )}

          {message && (
            <p style={{ color: 'green', marginTop: '10px' }}>
              {message}
            </p>
          )}

          <button type="submit">Submit Complaint</button>
        </form>
      </div>
    </div>
  );
}

export default IssueReport;
