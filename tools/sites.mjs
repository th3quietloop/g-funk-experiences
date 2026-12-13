// Override the public origins when staging independent copies. The output
// directories stay constant regardless of the domain or hosting provider.
export function siteUrl(name) {
  const variable = name.replace('g-funk-', 'GFUNK_').toUpperCase() + '_URL'
  const url = new URL(process.env[variable] || 'https://' + name + '.vercel.app/')
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password ||
      url.search || url.hash || url.pathname !== '/') {
    throw new Error(variable + ' must be an HTTP(S) site origin without a path, credentials or query.')
  }
  return url.href
}
