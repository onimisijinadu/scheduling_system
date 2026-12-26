import {
  useEffect,
  useMemo,
  useState,
} from 'react';

import {
  Edit2,
  PlusIcon,
  Trash2,
} from 'lucide-react';
import { toast } from 'react-toastify';

import { Button } from '../../../component/Button';
import {
  FormInputs,
  FormWrapper,
  Modal,
} from '../../../component/Modal';
// import { Overlay } from '../../../component/Overly';
import { Overlay } from '../../../component/Overly';
import { Pagination } from '../../../component/Pagination';
import { SelectOptions } from '../../../component/selectOption';
import {
  Table,
  TableWrapper,
} from '../../../component/Table';
import { API_ENDPOINTS } from '../../../config/api';
import {
  PostRequest,
  useDeleteRequest,
  usePutRequest,
} from '../../../fetch/postRequest';
import { useFetch } from '../../../fetch/useFetch';

export const DepartmentsTable = () => {
  // Get all Departments
  const {
    data: Departments,
    error: getError,
    isLoading: gettingData,
    setData: setDepartments,
  } = useFetch(API_ENDPOINTS.DEPARTMENTS, "department");
  // console.log(Departments);

  // Add new Departments
  const {
    postData: postDepartment,
    error: postError,
    isLoading: postIsLoading,
  } = PostRequest(API_ENDPOINTS.DEPARTMENTS, "department");

  // edit Departments
  const {
    updateData: postUpdate,
    error: updateError,
    isLoading: updateLoading,
  } = usePutRequest(API_ENDPOINTS.DEPARTMENTS, "department");

  // delete Departments
  const {
    deleteRecord: deleteDepartment,
    error: errorOnDelete,
    isLoading: deleting,
  } = useDeleteRequest(API_ENDPOINTS.DEPARTMENTS, "department");

  // initialForm State;
  const initialFormState = {
    department_name: "",
    code: "",
  };

  const [selectedDepartment, setSelectedDepartment] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;
  const [isOpen, setIsOpen] = useState(false);
  const [formData, setFormData] = useState(initialFormState);
  const [editingDepartmentsId, setEditingDepartmentsId] = useState(null);
  const [isConfirm, setIsConfirm] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [departmentToDelete, setDepartmentToDelete] = useState(null);
  const [error, setError] = useState("");

  //function to filter course by department and levels
  const FilteredDepartments = useMemo(() => {
    if (!Array.isArray(Departments)) return [];

    return Departments.filter((department) => {
      const matchesRange =
        selectedDepartment === "all" ||
        department.department_name.toLowerCase() ===
          selectedDepartment.toLowerCase();

      return matchesRange;
    });
  }, [Departments, selectedDepartment]);

  // function for display courses
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const DisplayDepartments = FilteredDepartments.slice(startIndex, endIndex);
  const totalPages = Math.ceil(FilteredDepartments.length / itemsPerPage);

  const isLoading = updateLoading || deleting || postIsLoading || gettingData;
  // function to check for error
  useEffect(() => {
    const activeError = getError || updateError || errorOnDelete || postError;
    if (activeError) {
      setError(activeError);
    }
  }, [getError, updateError, errorOnDelete, postError]);

  // Reset to page 1 whenever filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedDepartment]);

  const closeModal = () => {
    setIsOpen(false);
    setFormData(initialFormState);
    setEditingDepartmentsId(null);
  };
  const handleAdd = () => {
    setEditingDepartmentsId(null);
    setIsOpen(true);
    setFormData(initialFormState);
  };
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      console.log(formData);
      if (editingDepartmentsId) {
        const res = await postUpdate(
          editingDepartmentsId,
          "departments",
          formData,
        );

        const updatedDepartment =
          res.data.departments || res.data.department || res.departments;

        setDepartments((prev) =>
          prev.map((h) =>
            h.id === editingDepartmentsId ? { ...h, ...updatedDepartment } : h,
          ),
        );
        toast.success("Department Succcessfully Updated!");
      } else {
        const res = await postDepartment("departments", formData);
        const newDepartment =
          res.data.departments || res.data.department || res.data;
        setDepartments((prev) => [newDepartment, ...prev]);
        toast.success("Department Successfully Added");
      }
    } catch (err) {
      toast.error(error);
    } finally {
      setIsOpen(false);
    }
  };

  // const edit button
  const handleEdit = (department) => {
    setEditingDepartmentsId(department.id);
    setFormData({
      department_name: department.department_name || "",
      code: department.code || "",
    });
    setIsOpen(true);
  };

  const handleConfirm = (response) => {
    if (response === "yes") {
      setConfirm(true);
      handleDelete(departmentToDelete);
    } else {
      setConfirm(false);
      setIsConfirm(false);
    }
  };

  const handleDelete = async (department) => {
    try {
      await deleteDepartment(department.id, "Departments");
      setDepartments((prev) => prev.filter((h) => h.id !== department.id));
      toast.success(`${department.department_name} deleted successfully`);
      setIsConfirm(false);
    } catch (err) {
      toast.error(error);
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
      <div className="w-full">
        <div className="flex flex-col sm:flex-row  gap-4 w-full sm:justify-between  sm:items-center pb-4 my-2">
          <div className="flex flex-col sm:flex-row gap-4 sm:items-center">
            <div className="py-2 px-4 rounded-sm border border-border bg-bg">
              <SelectOptions
                value={selectedDepartment}
                onChange={(e) => setSelectedDepartment(e.target.value)}
                className="font-sans w-full regular text-sm leading-5 text-text outline-none"
              >
                <option value="all">All Departments</option>
                {Array.isArray(Departments) &&
                  Departments.map((c, idx) => (
                    <option key={idx} value={c.department_name}>
                      {c.department_name} - {c.code}
                    </option>
                  ))}
              </SelectOptions>
            </div>
          </div>
          <div className="flex text-center items-center">
            <Button
              onClick={handleAdd}
              className="flex  text-center items-center gap-1 bg-accent text-bg rounded-sm px-4 py-2 font-sans font-semibold text-sm leading-5 hover:backdrop:brightness-90 transition-colors"
            >
              <PlusIcon className="w-4 h-4" /> Add Department
            </Button>
          </div>
        </div>
        {!isLoading && (
          <TableWrapper>
            <Table>
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-b-[#CBD5E1] text-left text-text-h font-sans font-bold text-xs leading-4 tracking-wide">
                  <td className="px-4 py-3 whitespace-nowrap">
                    DEPARTMENT NAME
                  </td>
                  <td className="px-4 py-3">DEPARTMENT CODE</td>
                  <td className="px-4 py-3">ACTIONS</td>
                </tr>
              </thead>
              <tbody>
                {DisplayDepartments.map((department, index) => {
                  return (
                    <tr
                      key={department.id}
                      className={`text-left ${DisplayDepartments.length - 1 === index ? "" : "border-b border-b-border"}`}
                    >
                      <td className="px-4 py-2 text-text jetbrainsmono font-semibold text-xs leading-4">
                        {department.department_name}
                      </td>
                      <td className="px-4 py-2 text-text jetbrainsmono font-medium text-xs leading-4">
                        {department.code}
                      </td>
                      <td className="flex items-center gap-2 px-5 py-2 text-right">
                        <button
                          type="button"
                          onClick={() => handleEdit(department)}
                          className=" bg-slate-300 text-slate-500 hover:text-slate-400 font-bold p-2 rounded-lg cursor-pointer"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsConfirm(true);
                            setDepartmentToDelete(department);
                          }}
                          className=" bg-red-300 text-red-500 hover:text-red-400 font-bold p-2 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
            <div className="flex justify-between items-center whitespace-nowrap min-w-full w-full gap-4 py-3  px-4 bg-[#F8FAFC] border-t border-t-[#CBD5E1]">
              <div className="font-sans regular text-sm leading-5 text-text-h w-full">
                showing {FilteredDepartments.length === 0 ? 0 : startIndex + 1}{" "}
                to {Math.ceil(endIndex, FilteredDepartments.length)} of{" "}
                {FilteredDepartments.length} entries
              </div>
              <Pagination
                page={currentPage}
                totalPage={totalPages}
                onChange={(value) => setCurrentPage(value)}
              />
            </div>
          </TableWrapper>
        )}
      </div>
      {isOpen && (
        <>
          <Overlay isOverly={isOpen} onClose={closeModal} />
          <Modal onCloseModal={closeModal} isModalOpen={isOpen}>
            <FormWrapper handleSubmit={handleSubmit}>
              <FormInputs
                label={"Department Code"}
                id={"code"}
                htmlFor={"code"}
                name={"code"}
                type={"text"}
                placeholder={"CIT"}
                value={formData.code}
                onChange={handleChange}
              />
              <FormInputs
                label={"Department Name"}
                id={"department_name"}
                htmlFor={"department_name"}
                name={"department_name"}
                type={"text"}
                placeholder={"English and Literary Studies"}
                value={formData.department_name}
                onChange={handleChange}
              />

              <Button type="submit">
                {editingDepartmentsId ? "Update Department" : "Add Department"}
              </Button>
            </FormWrapper>
          </Modal>
        </>
      )}
      {isConfirm && (
        <>
          <Overlay
            isOverly={isConfirm}
            onClose={() => setIsConfirm((prev) => !prev)}
          />
          <Modal
            onCloseModal={() => setIsConfirm((prev) => !prev)}
            isModalOpen={isConfirm}
          >
            <div className="flex flex-col gap-2 items-center w-fit p-4 bg-white">
              <p className="text-red-600 font-semibold text-sm">
                Are you sure you want to delete this Department?
              </p>
              <div className="flex gap-5 justify-center items-center w-full">
                <button
                  onClick={() => handleConfirm("yes")}
                  className="cursor-pointer px-4 py-2 rounded-lg bg-red-500/50 outline-none hover:bg-red-500/90 text-bg"
                >
                  Yes
                </button>
                <button
                  onClick={() => handleConfirm("no")}
                  className="cursor-pointer px-4 py-2 rounded-lg bg-accent/50 outline-none hover:bg-accent text-bg"
                >
                  Cancel
                </button>
              </div>
            </div>
          </Modal>
        </>
      )}
    </>
  );
};
