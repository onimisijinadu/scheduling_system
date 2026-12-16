import {
  useEffect,
  useState,
} from 'react';

import { Upload } from 'lucide-react';
import { useNavigate } from 'react-router';
import { toast } from 'react-toastify';

import { API_ENDPOINTS } from '../../config/api';
import { uploadFile } from '../../fetch/uploadFile';

export const CourseEnrolmentUpload = ({ onUploaded }) => {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);

  const {
    postFile,
    isLoading: uploading,
    error: uploadError,
  } = uploadFile(API_ENDPOINTS.COURSES_UPLOAD);

  useEffect(() => {
    if (uploadError) {
      toast.error(uploadError);
    }
  }, [uploadError]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      toast.warning("Select an Excel file first.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
      const result = await postFile("total_courses", formData);
      if (!result) return;

      toast.success(result.message || "Courses synced successfully!");
      setFile(null);
      if (onUploaded) onUploaded(result.data);
      navigate("/dashboard/course_page");
    } catch (err) {
      toast.error(err?.message || "Failed to upload enrolment file");
    }
  };

  return (
    <form onSubmit={handleUpload} className="flex flex-wrap items-center gap-3">
      <input
        type="file"
        accept=".xlsx,.xls, .csv"
        onChange={(e) => setFile(e.target.files?.[0] || null)}
        className="text-sm file:mr-3 file:py-2 file:px-3 file:rounded file:border-0 file:bg-[#EFF4FF] file:text-[#00658D] file:font-medium cursor-pointer"
      />
      <button
        type="submit"
        disabled={uploading || !file}
        className="inline-flex items-center gap-2 rounded-md bg-accent px-4 py-2 text-sm font-medium text-white disabled:opacity-50 cursor-pointer"
      >
        <Upload className="w-4 h-4" />
        {uploading ? "Uploading..." : "Sync Courses"}
      </button>
    </form>
  );
};
