// Operator-only. Run from the recovered checkout with a private environment.
import { createClient } from '@supabase/supabase-js'
import { mkdir, readFile, writeFile, stat } from 'node:fs/promises'
import { randomBytes } from 'node:crypto'

const supabaseUrl = 'https://cpfnbtcdslprjbnjokfv.supabase.co'
const api = 'https://agora-seven-livid.vercel.app/api/v1'
const credentialsPath = '.local/professor-reviewer-access.json'
const { AGORA_AUTH_ADMIN_KEY: adminKey, AGORA_PUBLISHABLE_KEY: publicKey, AGORA_REVIEWER_EMAILS: emails } = process.env
const fixtures = [
  { username: 'demo_housing_north', display_name: 'Housing advocate', area: '18141000100', topics: ['housing'] },
  { username: 'demo_health_north', display_name: 'Mental health volunteer', area: '18141000100', topics: ['health'] },
  { username: 'demo_cross_topic', display_name: 'Neighborhood organizer', area: '18141000200', topics: ['housing', 'health'] },
  { username: 'demo_road_housing', display_name: 'Safe streets advocate', area: '18141000200', topics: ['road_safety', 'housing'] },
]

async function request(path, token, body) {
  const response = await fetch(api + path, {
    redirect: 'error',
    method: body ? 'PUT' : 'GET',
    headers: { ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!response.ok) throw new Error(path + ' returned HTTP ' + response.status)
  return response.json()
}

async function loadCredentials(aliases) {
  await mkdir('.local', { recursive: true, mode: 0o700 })
  try {
    const output = fixtures.map((fixture, i) => ({
      username: fixture.username, email: aliases[i], password: randomBytes(24).toString('base64url') + 'Aa9!',
    }))
    await writeFile(credentialsPath, JSON.stringify(output, null, 2) + '\n', { flag: 'wx', mode: 0o600 })
  } catch (error) {
    if (error.code !== 'EEXIST') throw error
  }
  if ((await stat(credentialsPath)).mode & 0o077) throw new Error('Credential file permissions must be 0600')
  const accounts = JSON.parse(await readFile(credentialsPath, 'utf8'))
  if (accounts.length !== fixtures.length || accounts.some((account, i) =>
    account.email !== aliases[i] || account.username !== fixtures[i].username || typeof account.password !== 'string')) {
    throw new Error('The existing private credential file does not match this run')
  }
  return accounts
}

async function run() {
  if (!adminKey || !publicKey || !emails) throw new Error('Configure the private Admin key, publishable key and four operator-controlled email aliases')
  const aliases = emails.split(',').map(email => email.trim().toLowerCase())
  if (aliases.length !== fixtures.length || new Set(aliases).size !== aliases.length || aliases.some(email => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))) {
    throw new Error('Provide four distinct email aliases in reviewer order')
  }
  // Fail before creating accounts if the intended public analytics build is unavailable.
  const preview = await request('/insights?area=18141000100&topic=housing')
  if (!preview.items?.some(item => item.topic === 'housing' && Number.isFinite(item.score))) {
    throw new Error('The hosted pilot housing analytics are not ready')
  }
  const accounts = await loadCredentials(aliases)
  const options = { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } }
  const admin = createClient(supabaseUrl, adminKey, options)
  const client = createClient(supabaseUrl, publicKey, options)
  const verified = new Set()
  for (const [i, fixture] of fixtures.entries()) {
    const { email, password } = accounts[i]
    let login = await client.auth.signInWithPassword({ email, password })
    if (login.error) {
      const created = await admin.auth.admin.createUser({ email, password, email_confirm: true })
      if (created.error) throw new Error('Auth create failed for ' + fixture.username + ' (' + created.error.status + ')')
      login = await client.auth.signInWithPassword({ email, password })
    }
    if (!login.data.session) throw new Error('Password login failed for ' + fixture.username)
    const { user, access_token: token } = login.data.session
    if (verified.has(user.id)) throw new Error('Reviewer sign-ins must resolve to distinct users')
    verified.add(user.id)
    await request('/me', token, { username: fixture.username, display_name: fixture.display_name })
    const profile = await request('/me', token)
    if (profile.is_admin !== false || profile.username !== fixture.username) throw new Error('Unexpected reviewer profile')
    const desired = { area: fixture.area, topics: fixture.topics }
    await request('/me/preferences', token, desired)
    const saved = await request('/me/preferences', token)
    const analytics = await request('/me/insights', token)
    if (saved.area !== desired.area || JSON.stringify([...saved.topics].sort()) !== JSON.stringify([...desired.topics].sort()) ||
        JSON.stringify(analytics.items.map(item => item.topic).sort()) !== JSON.stringify([...desired.topics].sort()) ||
        !analytics.items.some(item => Number.isFinite(item.score))) {
      throw new Error('Saved preferences or analytics mismatch for ' + fixture.username)
    }
    await client.auth.signOut({ scope: 'local' })
    console.log('Verified ' + fixture.username)
  }
  console.log('Four sign-ins verified. Private credentials are stored at ' + credentialsPath)
}

run().catch(error => {
  // Transport/provider exception strings may include sensitive request details.
  console.error(error instanceof Error && error.constructor === Error ? error.message : 'Provisioning failed')
  process.exitCode = 1
})
