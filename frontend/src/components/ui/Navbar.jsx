// In Navbar.jsx, import NotificationBell and add it to the user area:
import { NotificationBell } from './NotificationBell';

// In the user area div (before the avatar dropdown):
<div style={{ display: 'flex', alignItems: 'center', gap: 8, position: 'relative' }}>
  <NotificationBell />   {/* ← ADD THIS */}
  <RoleBadge role={profile?.role} />
  {/* ...rest of avatar dropdown... */}
</div>