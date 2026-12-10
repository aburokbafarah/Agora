import { useDocumentTitle } from '../hooks/useDocumentTitle'
export default function DevPlan() {
  useDocumentTitle('Development plan')
  return (
    <main className="development-plan">
      <div className="plan-container">
        <header className="plan-header">
          <h1 className="plan-title">Stage 2: Development Plan</h1>
          <p className="team-line">
            <strong>Team members:</strong>
            <span>Farah Aburokba</span><span className="team-separator" aria-hidden="true">·</span>
            <span>Appo Nikiema</span><span className="team-separator" aria-hidden="true">·</span>
            <span>Ray Yang</span><span className="team-separator" aria-hidden="true">·</span>
            <span>Zelalem Haile</span>
          </p>
        </header>

        {/* The plan below is kept as history (Stage 2, October 2026); this box says what actually shipped. */}
        <section className="plan-built" aria-labelledby="plan-built-title">
          <h2 id="plan-built-title">What we built (December 2026)</h2>
          <p>The plan below is our original Stage 2 plan, kept as a record. Here is how it turned out.</p>
          <div className="plan-built-columns">
            <div>
              <h3>Built as planned</h3>
              <ul>
                <li>Supabase (PostgreSQL) with every query written as raw SQL</li>
                <li>Public datasets: about 35,000 evidence rows, well past the 10,000+ target</li>
                <li>Issues and comments with create, edit and delete</li>
                <li>A recommendation engine that ranks issues for each person</li>
                <li>Plain-language questions answered from the data</li>
                <li>Statistics and charts (comparisons, rankings, correlations)</li>
              </ul>
            </div>
            <div>
              <h3>Built differently</h3>
              <ul>
                <li>Ranking uses topic, area and evidence rather than distance or nearby users</li>
              </ul>
            </div>
            <div>
              <h3>Not built</h3>
              <ul>
                <li>Nearby users and opt-in visibility</li>
                <li>Dataset uploads, profiling and sub-question generation</li>
                <li>Kaggle data</li>
                <li>Search by city and state</li>
              </ul>
            </div>
          </div>
        </section>

        <div className="plan-sections">
          <section className="plan-section">
            <h2 className="section-title"><span>1.</span> Relational Schema</h2>
            <p>
              <a
                href="https://drive.google.com/drive/folders/0ALFeW3MnlToEUk9PVA"
                target="_blank"
                rel="noopener noreferrer"
              >
                View relational schema (Google Drive)
              </a>
            </p>
          </section>

          <section className="plan-section">
            <h2 className="section-title"><span>2.</span> Databases and Software Platforms</h2>
            <dl className="platform-list">
              <dt>Database</dt>
              <dd><span className="accent">PostgreSQL</span>, hosted on <span className="accent">Supabase</span>. This differs from the default MySQL on db8.cse.nd.edu. We chose Supabase because it provides a hosted <span className="accent">Postgres</span> database that our deployed site can reach directly.</dd>
              <dt>Backend</dt>
              <dd><span className="accent">Python</span>. All database queries are written as raw SQL, and <span className="accent">Python</span> also runs the Data Analytics Engine&apos;s statistical computations.</dd>
              <dt>Frontend</dt>
              <dd><span className="accent">React</span> and <span className="accent">TypeScript</span>.</dd>
              <dt>Deployment</dt>
              <dd><span className="accent">Vercel</span>.</dd>
            </dl>
          </section>

          <section className="plan-section">
            <h2 className="section-title"><span>3.</span> Data Sources</h2>
            <p>Our data will come from existing public datasets rather than data we collect or make up:</p>
            <ul>
              <li><strong>Government open-data portals</strong> (data.gov, state and city portals, hub.mph.in.gov, data.nd.edu): civic, legislative, health, and demographic data for local issues.</li>
              <li><strong>Kaggle and Google Dataset Search:</strong> supplementary data on political and social issues, such as voting records, public opinion surveys, and policy outcomes.</li>
            </ul>
            <p>These datasets will populate the World Issues and Local Issues pages and serve as the sample datasets in the Data Analytics feature. User content (accounts, posted issues, comments, contributions) will be created by users through the application, and we&apos;ll have the site running early enough for real users to sign up and use Agora before the final presentation.</p>
          </section>

          <section className="plan-section">
            <h2 className="section-title"><span>4.</span> Labor Division</h2>
            <h3 className="subsection-title">Core Responsibilities</h3>
            <div className="table-scroll">
              <table className="plan-table core-table">
                <thead>
                  <tr><th>Member</th><th>Responsibilities</th></tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="member-name">Farah Aburokba</td>
                    <td><ul><li>Product design and all frontend pages</li><li>User accounts and login</li><li>Insert, update, and delete for issues, comments, and contributions</li><li>Scoring algorithm for the Local Matching &amp; Recommendation Engine</li><li>Deployment</li></ul></td>
                  </tr>
                  <tr>
                    <td className="member-name">Appo Nikiema</td>
                    <td><ul><li>Supabase setup and relational schema implementation</li><li>Finding, cleaning, and loading public datasets (10,000+ rows across 5+ tables)</li><li>Search by category, city, and state, including the multi-table join query</li><li>Indexes, views, and query optimization across the application</li></ul></td>
                  </tr>
                  <tr>
                    <td className="member-name">Ray Yang</td>
                    <td><ul><li>Statistics layer for the Data Analytics Engine, written in SQL where possible (aggregations, group comparisons, trends over time) and in Python where needed (correlations)</li><li>Plain-language question interpretation</li></ul></td>
                  </tr>
                  <tr>
                    <td className="member-name">Zelalem Haile</td>
                    <td><ul><li>Ranking of local issues and nearby users for the Local Matching &amp; Recommendation Engine</li><li>Opt-in visibility and privacy logic</li><li>Scoring algorithm for the Local Matching &amp; Recommendation Engine</li></ul></td>
                  </tr>
                </tbody>
              </table>
            </div>

            <h3 className="subsection-title">Advanced Functions (Shared)</h3>
            <div className="table-scroll">
              <table className="plan-table advanced-table">
                <thead>
                  <tr><th>Advanced Function</th><th>Member</th><th>Role</th></tr>
                </thead>
                <tbody>
                  <tr>
                    <td rowSpan={3} className="function-name">Local Matching &amp; Recommendation Engine</td>
                    <td className="member-name">Farah</td><td>Scoring algorithm (shared interests, distance, activity level) and map view</td>
                  </tr>
                  <tr><td className="member-name">Zelalem</td><td>Ranking of local issues and nearby users, opt-in visibility and privacy logic</td></tr>
                  <tr><td className="member-name">Appo</td><td>Geographic proximity queries and the indexes and views that keep matching fast</td></tr>
                  <tr>
                    <td rowSpan={4} className="function-name">Data Analytics Engine</td>
                    <td className="member-name">Ray</td><td>Statistics layer and question interpretation</td>
                  </tr>
                  <tr><td className="member-name">Zelalem</td><td>Dataset profiling (column types, ranges, categories) and sub-question generation</td></tr>
                  <tr><td className="member-name">Appo</td><td>Dataset upload storage and query performance on large datasets</td></tr>
                  <tr><td className="member-name">Farah</td><td>Question input, charts, and results display</td></tr>
                </tbody>
              </table>
            </div>
            <p className="all-members">All members contribute to quality checks, the product video, and the final report.</p>
          </section>

          <section className="plan-section">
            <h2 className="section-title"><span>5.</span> Project Timeline</h2>
            <div className="table-scroll">
              <table className="plan-table timeline-table">
                <thead><tr><th>Date</th><th>Milestone</th></tr></thead>
                <tbody>
                  <tr className="deadline"><td>Wed, Sept 30</td><td>Stage 2: development plan submitted</td></tr>
                  <tr><td>Fri, Oct 9</td><td>Supabase set up and schema created; wireframes done</td></tr>
                  <tr><td>Fri, Oct 23</td><td>10,000+ rows of real data loaded across 5+ tables; insert/update/delete working</td></tr>
                  <tr><td>Fri, Oct 30</td><td>Search and join queries working in the UI; advanced function plans finalized</td></tr>
                  <tr className="deadline"><td>Wed, Nov 4</td><td>Stage 3: Initial Presentation</td></tr>
                  <tr><td>Fri, Nov 20</td><td>First working versions of both advanced functions</td></tr>
                  <tr><td>Wed, Dec 2</td><td>Features complete, UI polished, site open for community members to use</td></tr>
                  <tr className="deadline"><td>Fri, Dec 4</td><td>2-minute YouTube video recorded and linked on project page</td></tr>
                  <tr><td>Dec 7 &amp; 9</td><td>Video shown in class</td></tr>
                  <tr className="deadline"><td>Finals day</td><td>Final report PDF and project zip emailed to tweninge@nd.edu</td></tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </main>
  )
}