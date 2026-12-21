import {
  getRequestHeader,
  getRequestIP,
  getRequestURL,
  setResponseHeader,
  setResponseStatus,
} from 'h3'
import { pickClientIp, proxyApiRequest } from '../utils/apiProxy'

/**
 * Same-origin proxy to the backend. The HMAC secret stays on the server, and the end user's IP
 * is forwarded so the backend's per-IP rate limit sees users instead of this server.
 */
export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const url = getRequestURL(event)

  const result = await proxyApiRequest({
    method: event.method,
    pathname: url.pathname,
    search: url.search,
    // Both headers are only trustworthy on a host that sets them itself, such as Vercel.
    clientIp: pickClientIp(
      getRequestHeader(event, 'x-real-ip'),
      getRequestIP(event, { xForwardedFor: true }),
    ),
    secret: config.hmacSecret as string,
    apiUrl: config.apiUrl as string,
  })

  setResponseStatus(event, result.status)
  for (const [name, value] of Object.entries(result.headers)) setResponseHeader(event, name, value)
  return result.body
})
