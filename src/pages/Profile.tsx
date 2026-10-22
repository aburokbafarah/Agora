import { Alert, Box, Button, Container, Stack, TextField, Typography } from '@mui/material'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useAuth } from '../context/useAuth.js'
import { supabase } from '../lib/supabaseClient.js'

export default function Profile() {
  const { user } = useAuth()
  const userId = user?.id
  const [displayName, setDisplayName] = useState(user?.user_metadata?.display_name || '')
  const [location, setLocation] = useState('')
  const [notice, setNotice] = useState<{ severity: 'success' | 'error'; message: string } | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true
    if (!userId) {
      return () => { active = false }
    }
    supabase.from('profiles').select('display_name, location').eq('id', userId).maybeSingle()
      .then(({ data, error }) => {
        if (!active) return
        if (error) setNotice({ severity: 'error', message: 'We could not load your profile. Check that the profiles migration has been run.' })
        if (data) {
          setDisplayName(data.display_name || '')
          setLocation(data.location || '')
        }
        setLoading(false)
      })
    return () => { active = false }
  }, [userId])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setNotice(null)
    if (!displayName.trim()) {
      setNotice({ severity: 'error', message: 'Enter your display name.' })
      return
    }
    if (!userId) return
    setSaving(true)
    const { error } = await supabase.from('profiles').upsert({
      id: userId,
      display_name: displayName.trim(),
      location: location.trim() || null,
    })
    setSaving(false)
    if (error) setNotice({ severity: 'error', message: 'We could not save your profile. Please try again.' })
    else {
      const { error: metadataError } = await supabase.auth.updateUser({
        data: { display_name: displayName.trim() },
      })
      setNotice(metadataError
        ? { severity: 'error', message: 'Your profile was saved, but the navigation name could not be updated.' }
        : { severity: 'success', message: 'Your profile has been saved.' })
    }
  }

  return (
    <Container maxWidth="sm" sx={{ py: 8 }}>
      <Typography variant="h4" sx={{ mb: 3, fontWeight: 700 }}>Your profile</Typography>
      <Box component="form" onSubmit={handleSubmit} noValidate>
        <Stack spacing={2.5}>
          {notice && <Alert severity={notice.severity}>{notice.message}</Alert>}
          <TextField label="Display name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} required disabled={loading} />
          <TextField label="Location" value={location} onChange={(event) => setLocation(event.target.value)} disabled={loading} />
          <Button type="submit" variant="contained" size="large" disabled={loading || saving}>
            {loading ? 'Loading profile...' : saving ? 'Saving...' : 'Save changes'}
          </Button>
        </Stack>
      </Box>
    </Container>
  )
}