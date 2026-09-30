import {
  Box,
  Container,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material'

const coreResponsibilities = [
  {
    member: 'Farah Aburokba',
    responsibilities: [
      'Product design and all frontend pages',
      'User accounts and login',
      'Insert, update, and delete for issues, comments, and contributions',
      'Scoring algorithm for the Local Matching & Recommendation Engine',
    ],
  },
  {
    member: 'Appo Nikiema',
    responsibilities: [
      'Supabase setup and relational schema implementation',
      'Finding, cleaning, and loading public datasets (10,000+ rows across 5+ tables)',
      'Search by category, city, and state, including the multi-table join query',
      'Indexes, views, and query optimization across the application',
    ],
  },
  {
    member: 'Ray Yang',
    responsibilities: [
      'Statistics layer for the Data Analytics Engine, written in SQL where possible (aggregations, group comparisons, trends over time) and in Python where needed (correlations)',
      'Plain-language question interpretation',
    ],
  },
  {
    member: 'Zelalem Haile',
    responsibilities: [
      'Ranking of local issues and nearby users for the Local Matching & Recommendation Engine',
      'Opt-in visibility and privacy logic',
      'Deployment',
    ],
  },
]

const localMatchingRoles = [
  ['Farah', 'Scoring algorithm (shared interests, distance, activity level) and map view'],
  ['Zelalem', 'Ranking of local issues and nearby users, opt-in visibility and privacy logic'],
  ['Appo', 'Geographic proximity queries and the indexes and views that keep matching fast'],
]

const dataAnalyticsRoles = [
  ['Ray', 'Statistics layer and question interpretation'],
  ['Zelalem', 'Dataset profiling (column types, ranges, categories) and sub-question generation'],
  ['Appo', 'Dataset upload storage and query performance on large datasets'],
  ['Farah', 'Question input, charts, and results display'],
]

const timeline = [
  { date: 'Wed, Sept 30', milestone: 'Stage 2: development plan submitted', deadline: true },
  { date: 'Fri, Oct 9', milestone: 'Supabase set up and schema created; wireframes done' },
  { date: 'Fri, Oct 23', milestone: '10,000+ rows of real data loaded across 5+ tables; insert/update/delete working' },
  { date: 'Fri, Oct 30', milestone: 'Search and join queries working in the UI; advanced function plans finalized' },
  { date: 'Wed, Nov 4', milestone: 'Stage 3: Initial Demo', deadline: true },
  { date: 'Fri, Nov 20', milestone: 'First working versions of both advanced functions' },
  { date: 'Wed, Dec 2', milestone: 'Features complete, UI polished, site open for real users to test' },
  { date: 'Fri, Dec 4', milestone: '2-minute YouTube video recorded and linked on project page', deadline: true },
  { date: 'Dec 7 & 9', milestone: 'Video shown in class' },
  { date: 'Finals day', milestone: 'Final report PDF and project zip emailed to tweninge@nd.edu', deadline: true },
]

const sectionSx = {
  p: { xs: 2.25, sm: 3.5 },
  border: '1px solid rgba(31, 41, 55, 0.1)',
  borderRadius: 1,
  bgcolor: 'background.paper',
  boxShadow: 'none',
}

const tableHeadCellSx = {
  bgcolor: '#f3eee7',
  color: 'text.primary',
  fontWeight: 700,
  borderBottom: '1px solid rgba(31, 41, 55, 0.14)',
}

const tableCellSx = {
  px: { xs: 1.5, sm: 2 },
  py: 1.75,
  verticalAlign: 'top',
  borderBottom: '1px solid rgba(31, 41, 55, 0.1)',
}

function SectionHeading({ number, children }: { number: number; children: string }) {
  return (
    <Typography component="h2" variant="h5" sx={{ mb: 2.5, fontWeight: 700, color: 'text.primary' }}>
      <Box component="span" sx={{ color: 'secondary.main', mr: 1.25 }}>
        {number}.
      </Box>
      {children}
    </Typography>
  )
}

function RoleRows({ rows }: { rows: string[][] }) {
  return rows.map(([member, role], index) => (
    <TableRow key={member}>
      {index === 0 && (
        <TableCell rowSpan={rows.length} sx={{ ...tableCellSx, width: 230, fontWeight: 700 }}>
          {rows === localMatchingRoles
            ? 'Local Matching & Recommendation Engine'
            : 'Data Analytics Engine'}
        </TableCell>
      )}
      <TableCell sx={{ ...tableCellSx, width: 120, fontWeight: 600 }}>{member}</TableCell>
      <TableCell sx={tableCellSx}>{role}</TableCell>
    </TableRow>
  ))
}

export default function DevelopmentPlan() {
  return (
    <Box component="main" sx={{ bgcolor: 'background.default', minHeight: '100vh', pt: { xs: 13, sm: 14 }, pb: 8, px: { xs: 2, sm: 3 } }}>
      <Container maxWidth="md" disableGutters>
        <Box component="header" sx={{ mb: 4 }}>
          <Typography component="h1" variant="h3" sx={{ color: 'text.primary', mb: 1.5 }}>
            Stage 2: Development Plan
          </Typography>
          <Typography variant="body2" component="div" sx={{ color: 'text.secondary', display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 1, rowGap: 0.5 }}>
            <Box component="span" sx={{ color: 'secondary.main', fontWeight: 700 }}>Team members:</Box>
            <Box component="span">Farah Aburokba</Box>
            <Box component="span" aria-hidden="true" sx={{ color: 'text.disabled' }}>·</Box>
            <Box component="span">Appo Nikiema</Box>
            <Box component="span" aria-hidden="true" sx={{ color: 'text.disabled' }}>·</Box>
            <Box component="span">Ray Yang</Box>
            <Box component="span" aria-hidden="true" sx={{ color: 'text.disabled' }}>·</Box>
            <Box component="span">Zelalem Haile</Box>
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
          <Paper component="section" sx={sectionSx}>
            <SectionHeading number={1}>Relational Schema</SectionHeading>
            <Typography variant="body1" sx={{ color: 'text.primary' }}>To be added by Zola</Typography>
          </Paper>

          <Paper component="section" sx={sectionSx}>
            <SectionHeading number={2}>Databases and Software Platforms</SectionHeading>
            <Box component="dl" sx={{ m: 0, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '130px 1fr' }, rowGap: 1.5, columnGap: 2 }}>
              <Typography component="dt" sx={{ fontWeight: 700 }}>Database</Typography>
              <Typography component="dd" sx={{ m: 0 }}><Box component="span" sx={{ color: 'secondary.main' }}>PostgreSQL</Box>, hosted on <Box component="span" sx={{ color: 'secondary.main' }}>Supabase</Box>. This differs from the default MySQL on db8.cse.nd.edu. We chose Supabase because it provides a hosted <Box component="span" sx={{ color: 'secondary.main' }}>Postgres</Box> database that our deployed site can reach directly.</Typography>
              <Typography component="dt" sx={{ fontWeight: 700 }}>Backend</Typography>
              <Typography component="dd" sx={{ m: 0 }}><Box component="span" sx={{ color: 'secondary.main' }}>Python</Box>. All database queries are written as raw SQL, and <Box component="span" sx={{ color: 'secondary.main' }}>Python</Box> also runs the Data Analytics Engine&apos;s statistical computations.</Typography>
              <Typography component="dt" sx={{ fontWeight: 700 }}>Frontend</Typography>
              <Typography component="dd" sx={{ m: 0 }}><Box component="span" sx={{ color: 'secondary.main' }}>React</Box> and <Box component="span" sx={{ color: 'secondary.main' }}>JavaScript</Box>.</Typography>
              <Typography component="dt" sx={{ fontWeight: 700 }}>Deployment</Typography>
              <Typography component="dd" sx={{ m: 0 }}><Box component="span" sx={{ color: 'secondary.main' }}>Vercel</Box>.</Typography>
            </Box>
          </Paper>

          <Paper component="section" sx={sectionSx}>
            <SectionHeading number={3}>Data Sources</SectionHeading>
            <Typography sx={{ mb: 1.5 }}>
              Our data will come from existing public datasets rather than data we collect or make up:
            </Typography>
            <Box component="ul" sx={{ pl: 3, mt: 0, mb: 2, '& li': { mb: 1 } }}>
              <li><strong>Government open-data portals</strong> (data.gov, state and city portals, hub.mph.in.gov, data.nd.edu): civic, legislative, health, and demographic data for local issues.</li>
              <li><strong>Kaggle and Google Dataset Search:</strong> supplementary data on political and social issues, such as voting records, public opinion surveys, and policy outcomes.</li>
            </Box>
            <Typography>
              These datasets will populate the World Issues and Local Issues pages and serve as the sample datasets in the Data Analytics feature. User content (accounts, posted issues, comments, contributions) will be created by users through the application, and we&apos;ll have the site running early enough for real users to sign up and test it before the final demo.
            </Typography>
          </Paper>

          <Paper component="section" sx={sectionSx}>
            <SectionHeading number={4}>Labor Division</SectionHeading>
            <Typography component="h3" variant="h6" sx={{ mb: 1.5, fontWeight: 700 }}>
              Core Responsibilities
            </Typography>
            <TableContainer sx={{ overflowX: 'auto', mb: 3 }}>
              <Table sx={{ minWidth: 620 }} aria-label="Core responsibilities">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ ...tableHeadCellSx, width: 190 }}>Member</TableCell>
                    <TableCell sx={tableHeadCellSx}>Responsibilities</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {coreResponsibilities.map(({ member, responsibilities }) => (
                    <TableRow key={member}>
                      <TableCell sx={{ ...tableCellSx, fontWeight: 600 }}>{member}</TableCell>
                      <TableCell sx={tableCellSx}>
                        <Box component="ul" sx={{ m: 0, pl: 2.5, '& li': { mb: 0.5, '&:last-child': { mb: 0 } } }}>
                          {responsibilities.map((responsibility) => <li key={responsibility}>{responsibility}</li>)}
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>

            <Typography component="h3" variant="h6" sx={{ mb: 1.5, fontWeight: 700 }}>
              Advanced Functions (Shared)
            </Typography>
            <TableContainer sx={{ overflowX: 'auto' }}>
              <Table sx={{ minWidth: 640 }} aria-label="Advanced functions and roles">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ ...tableHeadCellSx, width: 240 }}>Advanced Function</TableCell>
                    <TableCell sx={{ ...tableHeadCellSx, width: 120 }}>Member</TableCell>
                    <TableCell sx={tableHeadCellSx}>Role</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  <RoleRows rows={localMatchingRoles} />
                  <RoleRows rows={dataAnalyticsRoles} />
                </TableBody>
              </Table>
            </TableContainer>
            <Typography sx={{ mt: 2.5, fontWeight: 600 }}>
              All members: testing, the demo video, and the final report.
            </Typography>
          </Paper>

          <Paper component="section" sx={sectionSx}>
            <SectionHeading number={5}>Project Timeline</SectionHeading>
            <TableContainer sx={{ overflowX: 'auto' }}>
              <Table sx={{ minWidth: 560 }} aria-label="Project timeline">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ ...tableHeadCellSx, width: 150 }}>Date</TableCell>
                    <TableCell sx={tableHeadCellSx}>Milestone</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {timeline.map(({ date, milestone, deadline }) => (
                    <TableRow key={date}>
                      <TableCell sx={{ ...tableCellSx, whiteSpace: 'nowrap', fontWeight: deadline ? 700 : 500, color: deadline ? 'secondary.dark' : 'text.primary' }}>{date}</TableCell>
                      <TableCell sx={{ ...tableCellSx, fontWeight: deadline ? 700 : 400, color: deadline ? 'secondary.dark' : 'text.primary' }}>{milestone}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Box>
      </Container>
    </Box>
  )
}