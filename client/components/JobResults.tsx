import { useState, useEffect } from "react";

interface JobListing {
  id: number;
  chat_id: string;
  company_name: string;
  job_title: string;
  application_link: string;
  created_at: string;
}

interface JobResultsProps {
  chatId: string;
}

export default function JobResults({ chatId }: JobResultsProps) {
  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchJobs();
    const interval = setInterval(fetchJobs, 5000); // Refresh every 5 seconds
    return () => clearInterval(interval);
  }, [chatId]);

  const fetchJobs = async () => {
    try {
      const response = await fetch(`/api/chats/${chatId}/jobs`);
      const data = await response.json();
      setJobs(data);
      setLoading(false);
    } catch (error) {
      console.error("Error fetching jobs:", error);
      setLoading(false);
    }
  };

  const exportToExcel = async () => {
    try {
      const response = await fetch(`/api/chats/${chatId}/jobs`);
      const jobs = await response.json();
      
      // Create CSV content
      const headers = ["Company Name", "Job Title", "Application Link"];
      const rows = jobs.map((job: JobListing) => [
        job.company_name,
        job.job_title,
        job.application_link,
      ]);
      
      const csvContent = [
        headers.join(","),
        ...rows.map((row: string[]) => row.map((cell) => `"${cell}"`).join(",")),
      ].join("\n");
      
      const blob = new Blob([csvContent], { type: "text/csv" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `job_openings_${chatId}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error exporting jobs:", error);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-gray-500">Loading job listings...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="bg-white border-b border-gray-200 p-4 flex justify-between items-center">
        <div>
          <h2 className="text-lg font-semibold text-gray-800">Job Results</h2>
          <p className="text-sm text-gray-500">
            {jobs.length} job{jobs.length !== 1 ? "s" : ""} found
          </p>
        </div>
        {jobs.length > 0 && (
          <button
            onClick={exportToExcel}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
          >
            Export to CSV
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {jobs.length === 0 ? (
          <div className="text-center text-gray-500 mt-8">
            <p>No job listings found yet.</p>
            <p className="text-sm mt-2">
              Start a search conversation to find job openings.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {jobs.map((job) => (
              <div
                key={job.id}
                className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg text-gray-800">
                      {job.job_title}
                    </h3>
                    <p className="text-gray-600 mt-1">{job.company_name}</p>
                    <p className="text-sm text-gray-500 mt-2">
                      {new Date(job.created_at).toLocaleString()}
                    </p>
                  </div>
                  <a
                    href={job.application_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ml-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Apply
                  </a>
                </div>
                <div className="mt-3">
                  <a
                    href={job.application_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-blue-600 hover:underline break-all"
                  >
                    {job.application_link}
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
