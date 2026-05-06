import { useState } from "react";
const ImageUpload = ({ value, onChange, label = "Upload Image", className = "" }) => {
  const [preview, setPreview] = useState(value || null);
  const handleChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => { setPreview(reader.result); onChange?.(file, reader.result); };
    reader.readAsDataURL(file);
  };
  return (
    <div className={`flex flex-col items-center gap-2 ${className}`}>
      {preview && <img src={preview} alt="preview" className="w-24 h-24 rounded-full object-cover border" />}
      <label className="cursor-pointer bg-green-600 hover:bg-green-700 text-white text-sm px-4 py-2 rounded-lg transition">
        {label}
        <input type="file" accept="image/*" className="hidden" onChange={handleChange} />
      </label>
    </div>
  );
};
export { ImageUpload };
export default ImageUpload;
