import axios from "axios";

export const fetchFileDetails = async (fileid: string) => {
  try {
    const response = await axios.get(`/api/files/${fileid}`);
    return response.data;
  } catch (error) {
    console.error("Error fetching file details:", error);
    throw error;
  }
};
