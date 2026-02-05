// Helper script to create Excel file with job openings
// Usage: node create-excel.js <json-data>

const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

try {
  // Get JSON data from command line argument or stdin
  const jsonData = process.argv[2] ? JSON.parse(process.argv[2]) : JSON.parse(fs.readFileSync(0, 'utf-8'));
  
  // Ensure data is an array
  const jobs = Array.isArray(jsonData) ? jsonData : [jsonData];
  
  // Create worksheet data with headers
  const worksheetData = [
    ['Company Name', 'Job Title', 'Application Link'],
    ...jobs.map(job => [
      job.companyName || job['Company Name'] || '',
      job.jobTitle || job['Job Title'] || '',
      job.applicationLink || job['Application Link'] || ''
    ])
  ];
  
  // Create workbook and worksheet
  const workbook = XLSX.utils.book_new();
  const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
  
  // Set column widths
  worksheet['!cols'] = [
    { wch: 20 }, // Company Name
    { wch: 40 }, // Job Title
    { wch: 60 }  // Application Link
  ];
  
  // Add worksheet to workbook
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Job Openings');
  
  // Write file
  const outputPath = path.join(__dirname, '..', 'job_openings.xlsx');
  XLSX.writeFile(workbook, outputPath);
  
  console.log(`✅ Excel file created successfully: ${outputPath}`);
  console.log(`📊 Total jobs saved: ${jobs.length}`);
} catch (error) {
  console.error('❌ Error creating Excel file:', error.message);
  process.exit(1);
}
