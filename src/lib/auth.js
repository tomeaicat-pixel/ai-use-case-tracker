// Pure helpers for sign-up and route access, kept free of React and Supabase so
// they are easy to test.

export const MIN_PASSWORD_LENGTH = 6

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Returns an object of field -> message. Empty object means valid. */
export function validateSignup({ fullName, email, password, departmentId }) {
  const errors = {}
  if (!fullName?.trim()) errors.fullName = 'Enter your full name.'
  if (!email?.trim()) errors.email = 'Enter your email.'
  else if (!EMAIL_PATTERN.test(email.trim())) errors.email = 'Enter a valid email address.'
  if (!password) errors.password = 'Enter a password.'
  else if (password.length < MIN_PASSWORD_LENGTH)
    errors.password = `Use at least ${MIN_PASSWORD_LENGTH} characters.`
  if (!departmentId) errors.departmentId = 'Choose your department.'
  return errors
}

/**
 * Builds the argument for supabase.auth.signUp. Only full_name and
 * department_id are sent as profile data: a role is never sent (and the
 * database ignores one anyway).
 */
export function buildSignupPayload({ fullName, email, password, departmentId }) {
  return {
    email: email.trim(),
    password,
    options: {
      data: {
        full_name: fullName.trim(),
        department_id: departmentId,
      },
    },
  }
}

/**
 * Decides what a protected route renders.
 * @returns 'loading' | 'login' | 'forbidden' | 'allow'
 */
export function getRouteAccess({ loading, session, profile, requiredRole }) {
  if (loading) return 'loading'
  if (!session) return 'login'
  if (requiredRole && profile?.role !== requiredRole) return 'forbidden'
  return 'allow'
}

/** Turns Supabase auth errors into plain language. */
export function friendlyAuthError(error) {
  const message = error?.message ?? ''
  if (/invalid login credentials/i.test(message)) return 'Wrong email or password.'
  if (/already registered|already been registered|user already exists/i.test(message))
    return 'An account with this email already exists. Try logging in.'
  if (/password should be at least/i.test(message))
    return `The password is too short. Use at least ${MIN_PASSWORD_LENGTH} characters.`
  if (/email address .* is invalid|invalid email/i.test(message)) return 'This email address is not accepted.'
  if (/failed to fetch|network/i.test(message)) return 'Could not reach the server. Check your connection and try again.'
  if (/rate limit/i.test(message)) return 'Too many attempts. Wait a minute and try again.'
  return message || 'Something went wrong. Please try again.'
}
