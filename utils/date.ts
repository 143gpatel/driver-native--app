export const formatDate = (dateString?: string | Date | null): string => {
  if (!dateString) return '---';
  try {
    const date = new Date(dateString);
    // Check if valid date
    if (isNaN(date.getTime())) return '---';
    
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    
    return `${day}/${month}/${year}`;
  } catch (error) {
    return '---';
  }
};
