import { Box, Button, Container, Typography } from '@mui/material'
import { useState } from 'react'
import SectionOverlay from '../layout/SectionOverlay'
import PageSection from '../layout/PageSection'

export default function Hero() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <PageSection id="home" backgroundColor="#f6efe8" minHeight="100vh">
        <Container maxWidth="lg">
          <Box
            sx={{
              minHeight: '80vh',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              flexDirection: 'column',
            }}
          >
            <Box
              sx={{
                width: 92,
                height: 92,
                borderRadius: '50%',
                border: '1px solid rgba(22, 22, 22, 0.24)',
                display: 'grid',
                placeItems: 'center',
                mb: 3,
                background: 'rgba(255,255,255,0.25)',
                color: '#15110e',
                fontWeight: 700,
                fontSize: 36,
              }}
            >
              A
            </Box>

            <Typography
              variant="h1"
              sx={{
                fontSize: { xs: '4rem', sm: '6rem', md: '8rem' },
                lineHeight: 0.9,
                color: '#1a1714',
              }}
            >
              Agora
            </Typography>

            <Typography
              variant="h4"
              sx={{
                mt: 3,
                color: '#2a2926',
                fontWeight: 500,
                letterSpacing: '-0.04em',
                maxWidth: 700,
              }}
            >
              By the People, For the People
            </Typography>

            <Button
              variant="contained"
              color="primary"
              size="large"
              sx={{ mt: 4, px: 4, py: 1.5, fontSize: '1rem' }}
              onClick={() => setOpen(true)}
            >
              Explore Agora
            </Button>
          </Box>
        </Container>
      </PageSection>

      <SectionOverlay
        open={open}
        onClose={() => setOpen(false)}
        eyebrow="ABOUT AGORA"
        title="A civic platform built for public participation."
        body={[
          'Placeholder content: this overlay can introduce the mission, values, and guiding principles behind Agora.',
          'The goal is to provide a shared civic space where people can learn, discuss, and act on issues that affect their communities and the wider world.',
          'This panel is a front-end placeholder for future storytelling, value propositions, and onboarding content.',
        ]}
      />
    </>
  )
}
