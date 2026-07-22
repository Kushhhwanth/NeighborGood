export const ROLES = Object.freeze({
  DONOR: "donor",
  RECEIVER: "receiver",
  ADMIN: "admin",
});

const DASHBOARD_PATHS = {
  [ROLES.DONOR]: "/donor/dashboard",
  [ROLES.RECEIVER]: "/receiver/dashboard",
  [ROLES.ADMIN]: "/admin/dashboard",
};

export const getDashboardPath = (role) => {
  return DASHBOARD_PATHS[role] || "/login";
};