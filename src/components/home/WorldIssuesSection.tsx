import { Box, Button, Typography } from '@mui/material'
import { useState } from 'react'
import PageSection from '../layout/PageSection'
import SectionOverlay from '../layout/SectionOverlay'

export default function WorldIssuesSection() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <PageSection id="world-issues" backgroundColor="#ece7df" minHeight="80vh">
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            gap: { xs: 3, md: 6 },
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, maxWidth: 620 }}>
            <Typography variant="overline" sx={{ color: '#4b5563', letterSpacing: '0.18em' }}>
              WORLD ISSUES
            </Typography>
            <Typography variant="h2" sx={{ color: '#171412', fontSize: { xs: '2.5rem', md: '4rem' } }}>
              Big-picture challenges facing communities worldwide.
            </Typography>
            <Typography variant="body1" sx={{ color: '#2f2d2b', fontSize: '1.08rem', lineHeight: 1.7 }}>
              Placeholder copy for a global perspective on civic, environmental, and political issues.
              This section can evolve into topic hubs, campaigns, or guided conversations around major
              issues affecting people at scale.
            </Typography>
            <Button variant="contained" color="primary" onClick={() => setOpen(true)} sx={{ alignSelf: 'flex-start' }}>
              Explore World Issues
            </Button>
          </Box>

          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
              width: { xs: '100%', md: 340 },
              p: 3,
              borderRadius: 4,
              backgroundColor: '#f9f5f1',
              border: '1px solid rgba(31, 41, 55, 0.08)',
            }}
          >
            <Typography variant="h6">Topic clusters</Typography>
            <Typography variant="body2" sx={{ color: '#4b5563' }}>
              Climate and resilience, civic trust, inequality, institutional accountability, public health,
              and democratic participation.
            </Typography>
          </Box>
        </Box>
      </PageSection>

      <SectionOverlay
        open={open}
        onClose={() => setOpen(false)}
        eyebrow="WORLD ISSUES"
        title="A global lens on the problems shaping public life."
        body={[
          'Placeholder content: this overlay can highlight climate risk, democratic fragility, inequality, migration, and the pressure on institutions around the world.',
          'The structure is intentionally flexible so local and global issue narratives can sit side by side as the project grows.',
          'This is a front-end placeholder for curated issue hubs, explainer content, and community conversation prompts.',
        ]}
      />
    </>
  )
}
