import { useState } from 'react';

import { Upload } from 'lucide-react';
import { toast } from 'react-toastify';

export const CourseEnrolmentUpload = ({ endpointUrl, onUploaded }) => {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      toast.warning("Select an Excel file first.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    setUploading(true);
    try {
      const res = await fetch(endpointUrl, {
        method: "POST",
        credentials: "include",
        body: formData, // Do NOT set Content-Type manually; browser sets multipart boundary
      });

      const result = await res.json();
      if (!res.ok) {
        throw new Error(result?.message || "Failed to upload enrolment file");
      }

      toast.success(result.message);
      setFile(null);
      if (onUploaded) onUploaded(result.data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <form onSubmit={handleUpload} className="flex flex-wrap items-center gap-3">
      <input
        type="file"
        accept=".xlsx,.xls"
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
