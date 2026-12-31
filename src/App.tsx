import { Provider } from 'react-redux';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { AuthProvider } from '@/features/auth/components/AuthProvider.js';
import { AppRoutes } from '@/routes/AppRoutes.js';
import { store } from '@/store/index.js';

export default function App() {
  return (
    <Provider store={store}>
      <AuthProvider>
        <ToastContainer position="top-right" theme="light" />
        <AppRoutes />
      </AuthProvider>
    </Provider>
  );
}
