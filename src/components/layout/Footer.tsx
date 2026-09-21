import { Box, Container, Link, Typography } from '@mui/material'

export default function Footer() {
  return (
    <Box component="footer" sx={{ backgroundColor: '#1b1a17', color: '#f5f1ea', py: 5 }}>
      <Container maxWidth="lg">
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            gap: 2,
            justifyContent: 'space-between',
            alignItems: { xs: 'flex-start', sm: 'center' },
          }}
        >
          <Typography variant="h6" sx={{ fontWeight: 700, letterSpacing: '-0.04em' }}>
            Agora
          </Typography>
          <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
            <Link href="#home" color="inherit" underline="hover">
              Home
            </Link>
            <Link href="#world-issues" color="inherit" underline="hover">
              World Issues
            </Link>
            <Link href="#local" color="inherit" underline="hover">
              Local
            </Link>
            <Link href="#data-analytics" color="inherit" underline="hover">
              Data Analytics
            </Link>
          </Box>
        </Box>
      </Container>
    </Box>
  )
}
