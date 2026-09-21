import {
  Box,
  Button,
  Card,
  CardContent,
  Input,
  TextField,
  Typography,
} from '@mui/material'
import { useState } from 'react'
import type { ChangeEvent } from 'react'
import PageSection from '../layout/PageSection'

const sampleSubQuestions = [
  'What are the strongest patterns emerging across the dataset?',
  'Which variables appear to correlate most closely with the outcome?',
  'What assumptions should be tested before drawing conclusions?',
  'How could this information inform a community-level response plan?',
]

export default function DataAnalyticsSection() {
  const [question, setQuestion] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [subQuestions, setSubQuestions] = useState<string[]>([])

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    setSelectedFile(event.target.files?.[0] ?? null)
  }

  const handleGenerate = () => {
    setSubQuestions(sampleSubQuestions)
  }

  return (
    <PageSection id="data-analytics" backgroundColor="#efe7dc" minHeight="80vh">
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4, maxWidth: 820, mx: 'auto', textAlign: 'center' }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Typography variant="overline" sx={{ color: '#4b5563', letterSpacing: '0.18em' }}>
            DATA ANALYTICS
          </Typography>
          <Typography variant="h2" sx={{ color: '#171412', fontSize: { xs: '2.5rem', md: '4rem' } }}>
            Ask better questions of the data that matters.
          </Typography>
        </Box>

        <Card sx={{ borderRadius: 4, border: '1px solid rgba(0,0,0,0.08)', p: 1 }}>
          <CardContent sx={{ px: 3, py: 3 }}>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              <TextField
                label="Question"
                placeholder="What public trends should we pay attention to?"
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                fullWidth
              />

              <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 2, alignItems: 'center' }}>
                <Button component="label" variant="outlined" sx={{ minWidth: 180 }}>
                  Upload dataset
                  <Input
                    type="file"
                    sx={{ display: 'none' }}
                    inputProps={{ accept: '.csv,text/csv' }}
                    onChange={handleFileChange}
                  />
                </Button>
                <Typography variant="body2" sx={{ color: '#4b5563' }}>
                  {selectedFile ? `Selected: ${selectedFile.name}` : 'CSV placeholder only — no parsing yet'}
                </Typography>
              </Box>

              <Button variant="contained" color="primary" onClick={handleGenerate} sx={{ alignSelf: 'center' }}>
                Generate Sub-Questions
              </Button>
            </Box>
          </CardContent>
        </Card>

        {subQuestions.length > 0 && (
          <Card sx={{ borderRadius: 4, border: '1px solid rgba(0,0,0,0.06)', backgroundColor: '#fffdfb' }}>
            <CardContent sx={{ textAlign: 'left', p: 3 }}>
              <Typography variant="h6" sx={{ mb: 2, color: '#171412' }}>
                Suggested sub-questions
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {subQuestions.map((item) => (
                  <Typography key={item} variant="body1" sx={{ color: '#2f2d2b', lineHeight: 1.7 }}>
                    • {item}
                  </Typography>
                ))}
              </Box>
            </CardContent>
          </Card>
        )}
      </Box>
    </PageSection>
  )
}
