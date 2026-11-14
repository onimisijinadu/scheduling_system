import { ToastContainer } from 'react-toastify';

import { AuthProvider } from './context/useContext';
// import "./App.css";
import { AppRouter } from './routes/AppRouter';

function App() {
  return (
    <>
      <AuthProvider>
        <AppRouter />
      </AuthProvider>
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
      />
    </>
  );
}

export default App;
