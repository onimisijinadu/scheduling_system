import {
  useEffect,
  useState,
} from 'react';

import {
  Link,
  useLocation,
  useNavigate,
} from 'react-router';
import { toast } from 'react-toastify';

import {
  FormInputs,
  FormWrapper,
} from '../../component/Modal';
import { API_ENDPOINTS } from '../../config/api';
import { useAuth } from '../../context/useContext';
import { PostRequest } from '../../fetch/postRequest';
import { useFetch } from '../../fetch/useFetch';

const initialFormState = {
  first_name: "",
  middle_name: "",
  last_name: "",
  title: "Dr.",
  email: "",
  password: "",
  confirmPassword: "",
  role: "lecturer" || "",
  department_id: "",
  lecturer_rank: "",
  invigilation_per_week: 3 || "",
  lecturer_status: "Available" || " ",
};
export const Register = () => {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const {
    data: departments,
    error: fetchError,
    isLoading: fetchLoading,
    // setData: setDepartment,
  } = useFetch(API_ENDPOINTS.DEPARTMENTS, "departments");

  const {
    postData: register,
    isLoading: registerIsLoading,
    error: registerError,
  } = PostRequest(API_ENDPOINTS.REGISTER);

  const [formData, setFormData] = useState(initialFormState);

  const isAdmin = location.pathname.includes("/register/admin");

  const isLoading = registerIsLoading || fetchLoading;

  useEffect(() => {
    const activeErorr = registerError || fetchError;

    if (activeErorr) {
      toast.error(activeErorr);
    }
  }, [registerError, fetchError]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      return toast.error("Passwords do not match");
    }

    if (!isAdmin && !formData.department_id) {
      return toast.error("Please select a department");
    }

    try {
      const payload = {
        ...formData,
        department_id: Number(formData.department_id, 10),
        invigilation_per_week: Number(formData.invigilation_per_week, 10) || 3,
      };

      const response = await register("user", payload);

      const registeredUser = response.data.user || response.data;
      localStorage.setItem("user", JSON.stringify(registeredUser));
      localStorage.setItem("token", response.token);

      if (typeof close === "function") close();
      toast.success("Registeration successful..");
      setFormData(initialFormState);
      setUser(registeredUser);
      navigate("/dashboard");
    } catch (error) {
      toast.error(error.message || "Registration failed. Please try again.");
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  };

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-slate-300 border-t-accent" />
        <span>Loading...</span>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-col lg:flex-row items-center justify-center mx-auto w-full max-w-4xl min-h-screen bg-bg">
        {/* LEFT DESC ON LARGE SCREEN */}
        <div className="flex flex-col items-center justify-center w-full sm:w-lg lg:w-full min-h-[172px] lg:h-139 bg-bg-second lg:border border-[#BDC8D1] px-4">
          <div className="w-30 h-20 mb-8">
            <img
              src="/buklogo.svg"
              alt="BUK Logo"
              className="w-full h-full object-contain"
            />
          </div>
          <h2 className=" font-semibold pb-2 leading-8 tracking-tight text-text text-2xl">
            FAIS
          </h2>
          <p className="text-base font-semibold leading-6 text-text-h">
            Exam Scheduling Portal
          </p>
          <p className="w-[340px] text-center py-4 pt-8 text-text-h regular text-sm leading-5">
            Secure access to the university's examination management system
          </p>
        </div>
        <FormWrapper
          handleSubmit={handleSubmit}
          className="flex flex-col items-center gap-3 w-full sm:w-lg lg:w-full overflow-y-auto min-h-139 overflow-[webkit-scrollbar] scrollbar-thin scroll-auto lg:border border-[#BDC8D1] px-6 md:px-4 pt-3"
        >
          {/* <div className="flex justify-between items-center w-full border-b pb-2 mb-2 px-2">
            <p className="font-semibold text-base">Registration</p>
            <button
              type="button"
              onClick={() => navigate("/")}
              className="text-xs text-gray-500 underline cursor-pointer"
            >
              Back
            </button>
          </div> */}

          <div className="flex items-center gap-4 w-full">
            <div className="flex flex-col gap-1 w-20 max-w-fit">
              <label
                htmlFor="title"
                className="text-xs font-bold text-slate-600"
              >
                Title
              </label>
              <select
                id="title"
                name="title"
                value={formData.title}
                onChange={handleChange}
                className="rounded border border-[#BDC8D1] bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-accent"
              >
                <option value="Dr.">Dr</option>
                <option value="Prof.">Prof</option>
                <option value="Mr.">Mr</option>
                <option value="Mrs.">Mrs</option>
                <option value="Miss.">Miss</option>
                <option value="Mallam.">Mallam</option>
                <option value="Mallama.">Mallama</option>
              </select>
            </div>
            {isAdmin && (
              <div className="flex flex-col gap-1 w-30 max-w-fit">
                <label
                  htmlFor="role"
                  className="text-xs font-bold text-slate-600"
                >
                  Role
                </label>
                <select
                  id="role"
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  className="rounded border border-[#BDC8D1] bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-accent"
                >
                  <option value="">select role</option>
                  <option value="admin">Admin</option>
                  <option value="exam_officer">Faculty Exam Officer</option>
                </select>
              </div>
            )}

            <FormInputs
              label={"First Name"}
              id={"first_name"}
              name={"first_name"}
              type={"text"}
              value={formData.first_name}
              onChange={handleChange}
            />
          </div>
          <div className="flex items-center gap-4 w-full">
            <FormInputs
              label={"Middle Name"}
              id={"middle_name"}
              name={"middle_name"}
              type={"text"}
              value={formData.middle_name}
              onChange={handleChange}
            />

            <FormInputs
              label={"Last Name"}
              id={"last_name"}
              name={"last_name"}
              type={"text"}
              value={formData.last_name}
              onChange={handleChange}
            />
          </div>
          <FormInputs
            label={"Email"}
            id={"email"}
            name={"email"}
            type={"email"}
            value={formData.email}
            onChange={handleChange}
          />

          <div className="flex items-center gap-4 w-full">
            <FormInputs
              label={"Password"}
              id={"password"}
              name={"password"}
              type={"password"}
              value={formData.password}
              onChange={handleChange}
            />
            <FormInputs
              label={"Confirm Password"}
              id={"confirmPassword"}
              name={"confirmPassword"}
              type={"password"}
              value={formData.confirmPassword}
              onChange={handleChange}
            />
          </div>

          <div className="flex items-center gap-4 w-full">
            {!isAdmin &&
              {
                /* Department Select Dropdown from DB */
              }(
                <div className="flex flex-col gap-1 w-full">
                  <label
                    htmlFor="department_id"
                    className="text-xs font-bold text-slate-600"
                  >
                    Department
                  </label>
                  <select
                    id="department_id"
                    name="department_id"
                    value={formData.department_id}
                    onChange={handleChange}
                    className="rounded border border-[#BDC8D1] bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-accent"
                  >
                    <option value="">Select Department</option>
                    {Array.isArray(departments) &&
                      departments.map((dept) => (
                        <option key={dept.id} value={dept.id}>
                          {dept.department_name} — {dept.code}
                        </option>
                      ))}
                  </select>
                </div>,
              )}

            {/* Status Select */}
            <div className="flex flex-col gap-1 w-full">
              <label
                htmlFor="lecturer_status"
                className="text-xs font-bold text-slate-600"
              >
                Status
              </label>
              <select
                id="lecturer_status"
                name="lecturer_status"
                value={formData.lecturer_status}
                onChange={handleChange}
                className="rounded border border-[#BDC8D1] bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-accent"
              >
                <option value="Available">Available</option>
                <option value="Not Available">Not Available</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-4 w-full">
            <FormInputs
              label={"Invigilation/Week"}
              id={"invigilation_per_week"}
              name={"invigilation_per_week"}
              type={"number"}
              value={formData.invigilation_per_week}
              onChange={handleChange}
            />
            <FormInputs
              label={"Academic Rank"}
              id={"lecturer_rank"}
              name={"lecturer_rank"}
              type={"text"}
              value={formData.lecturer_rank}
              onChange={handleChange}
            />
          </div>

          <button
            type="submit"
            className="bg-accent font-serif  hover:bg-accent/65 text-white px-3 py-2 rounded text-sm font-semibold flex items-center gap-1 justify-center w-full mt-4 cursor-pointer"
          >
            Register
          </button>
          <div className="flex justify-center items-center text-center w-full hover:bg-bg-third rounded-md text-accent hover:text-amber-50 py-1">
            <Link
              to="/login"
              className="text-center regular text-base font-serif font-semibold leading-5 "
            >
              Login
            </Link>
          </div>
        </FormWrapper>
      </div>
    </>
  );
};
