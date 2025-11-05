"use server"

export async function getRecaptchaSiteKey(): Promise<string | null> {
  const siteKey = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY
  return siteKey || null
}
