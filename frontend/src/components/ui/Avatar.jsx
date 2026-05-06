const Avatar = ({ src, name, size = "md", className = "" }) => {
  const sizes = { sm: "w-8 h-8 text-xs", md: "w-10 h-10 text-sm", lg: "w-16 h-16 text-lg", xl: "w-24 h-24 text-2xl" };
  const initials = name?.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) || "?";
  return src ? (
    <img src={src} alt={name} className={`${sizes[size]} rounded-full object-cover ${className}`} />
  ) : (
    <div className={`${sizes[size]} rounded-full bg-green-600 text-white flex items-center justify-center font-semibold ${className}`}>
      {initials}
    </div>
  );
};
export { Avatar };
export default Avatar;
