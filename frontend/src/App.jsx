import { ToastContainer } from "react-toastify";

import { AuthProvider, TimetableProvider } from "./context/useContext";
// import "./App.css";
import { AppRouter } from "./routes/AppRouter";

function App() {
  return (
    <>
      <AuthProvider>
        <TimetableProvider>
          <AppRouter />
        </TimetableProvider>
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
