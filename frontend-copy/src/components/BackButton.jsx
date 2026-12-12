import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/authContextValue';
import { getDashboardPathByRole } from '../utils/formatters';

function BackButton({ fallbackPath, label = 'Back' }) {
  const navigate = useNavigate();
  const { user } = useAuth();

  const handleBack = () => {
    const hasHistory =
      window.history.state &&
      typeof window.history.state.idx === 'number' &&
      window.history.state.idx > 0;

    if (hasHistory) {
      navigate(-1);
    } else {
      navigate(fallbackPath || (user ? getDashboardPathByRole(user.role) : '/'));
    }
  };

  return (
    <button type="button" className="back-btn" onClick={handleBack}>
      ← {label}
    </button>
  );
}

export default BackButton;
