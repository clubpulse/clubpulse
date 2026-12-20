// The analysis pages follow the role the phone is showing (as=player), the same way Home does.
export function withViewRole(web: string, role: string | null | undefined): string {
  if (!role || !web.startsWith('/analyse') || /[?&]as=/.test(web)) return web;
  return `${web}${web.includes('?') ? '&' : '?'}as=${encodeURIComponent(role)}`;
}
