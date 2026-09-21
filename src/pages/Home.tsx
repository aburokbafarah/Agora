import { Box } from '@mui/material'
import DataAnalyticsSection from '../components/home/DataAnalyticsSection'
import Hero from '../components/home/Hero'
import LocalSection from '../components/home/LocalSection'
import WorldIssuesSection from '../components/home/WorldIssuesSection'

export default function Home() {
  return (
    <Box sx={{ overflow: 'hidden' }}>
      <Hero />
      <WorldIssuesSection />
      <LocalSection />
      <DataAnalyticsSection />
    </Box>
  )
}
