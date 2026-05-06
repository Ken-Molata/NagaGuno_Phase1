const COLORS = {
  farmer: "bg-green-100 text-green-800",
  vendor: "bg-blue-100 text-blue-800",
  buyer:  "bg-yellow-100 text-yellow-800",
  admin:  "bg-red-100 text-red-800",
};
const RoleBadge = ({ role }) => (
  <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium capitalize ${COLORS[role] || "bg-gray-100 text-gray-700"}`}>
    {role}
  </span>
);
export { RoleBadge };
export default RoleBadge;
