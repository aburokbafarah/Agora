import { Box, Button, Card, CardContent, Typography } from '@mui/material'
import { useState } from 'react'
import PageSection from '../layout/PageSection'
import SectionOverlay from '../layout/SectionOverlay'

export default function LocalSection() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <PageSection id="local" backgroundColor="#f3eee7" minHeight="80vh">
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4, textAlign: 'center' }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, alignItems: 'center' }}>
            <Typography variant="overline" sx={{ color: '#4b5563', letterSpacing: '0.18em' }}>
              LOCAL
            </Typography>
            <Typography variant="h2" sx={{ color: '#171412', fontSize: { xs: '2.5rem', md: '4rem' } }}>
              The primary civic hub for your city and neighborhood.
            </Typography>
            <Typography
              variant="body1"
              sx={{ maxWidth: 720, color: '#2f2d2b', fontSize: '1.08rem', lineHeight: 1.7 }}
            >
              Placeholder text: this is the most-used feature in the experience — discover local issues,
              connect with people nearby, and contribute to community action in a focused, trusted space.
            </Typography>
          </Box>

          <Box
            sx={{
              display: 'flex',
              flexDirection: { xs: 'column', md: 'row' },
              gap: 3,
              justifyContent: 'center',
              alignItems: 'stretch',
            }}
          >
            {[
              ['City Voice', 'Track what matters most in your metro area and follow local conversations.'],
              ['Find Collaborators', 'Connect with neighbors, organizers, and volunteers working on similar issues.'],
              ['Take Action', 'Share updates, resources, and local opportunities to move from discussion to impact.'],
            ].map(([title, copy]) => (
              <Card key={title} sx={{ flex: 1, maxWidth: 340, borderRadius: 4, border: '1px solid rgba(0,0,0,0.06)' }}>
                <CardContent sx={{ p: 3 }}>
                  <Typography variant="h6" sx={{ mb: 1, color: '#171412' }}>{title}</Typography>
                  <Typography variant="body2" sx={{ color: '#4b5563', lineHeight: 1.7 }}>{copy}</Typography>
                </CardContent>
              </Card>
            ))}
          </Box>

          <Button variant="contained" color="primary" onClick={() => setOpen(true)} sx={{ alignSelf: 'center' }}>
            Explore Local Action
          </Button>
        </Box>
      </PageSection>

      <SectionOverlay
        open={open}
        onClose={() => setOpen(false)}
        eyebrow="LOCAL"
        title="Find action, people, and momentum close to home."
        body={[
          'Placeholder content: this overlay is a local hub for city-level issue discovery, neighborhood organizing, and collaboration around immediate concerns.',
          'It can support local discussions, events, volunteer coordination, and place-based accountability as the product evolves.',
          'This placeholder is meant to be replaced with real community tools, resource lists, and issue cards later on.',
        ]}
      />
    </>
  )
}
