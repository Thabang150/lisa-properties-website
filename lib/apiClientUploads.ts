const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export const apiClient = {
  // ... existing methods ...

  // Image uploads
  uploadImages: async (files: File[], token: string) => {
    const formData = new FormData();
    files.forEach(file => {
      formData.append('images', file);
    });

    const res = await fetch(`${API_URL}/uploads/multiple`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    return res.json();
  },

  uploadImage: async (file: File, token: string) => {
    const formData = new FormData();
    formData.append('image', file);

    const res = await fetch(`${API_URL}/uploads/single`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    return res.json();
  },
};
