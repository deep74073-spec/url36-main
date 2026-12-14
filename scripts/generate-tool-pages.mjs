import fs from 'node:fs'
import path from 'node:path'

const categories = {
  'Mobile & Smartphones': ['Check phone storage', 'Troubleshoot battery drain', 'Fix mobile internet', 'Find phone settings'],
  'Apps & Software': ['Fix an app that keeps crashing', 'Find software alternatives', 'Understand app permissions', 'Update software safely'],
  'Computers & Laptops': ['Troubleshoot a slow computer', 'Check computer storage', 'Fix keyboard or mouse issues', 'Find PC maintenance steps'],
  'Internet & Networks': ['Troubleshoot Wi-Fi connection', 'Check internet speed', 'Understand DNS settings', 'Fix network problems'],
  'Websites & Hosting': ['Plan a new website', 'Compare domain and hosting options', 'Troubleshoot website errors', 'Learn website SEO basics'],
  'Files & Documents': ['Convert PDF to Word', 'Merge PDF files', 'Compress a PDF', 'Convert images to PDF'],
  'Photos & Images': ['Resize an image', 'Compress an image', 'Remove an image background', 'Convert image formats'],
  'Video & Audio': ['Compress a video', 'Convert audio formats', 'Extract audio from video', 'Troubleshoot media playback'],
  'Accounts & Login': ['Troubleshoot login problems', 'Find account recovery steps', 'Secure an account', 'Manage app sign-in'],
  'Privacy & Security': ['Check privacy settings', 'Create a strong password', 'Recognize online scams', 'Improve account security'],
  'AI & Automation': ['Find an AI writing tool', 'Explore AI image tools', 'Automate repetitive tasks', 'Learn how to use AI safely'],
  'Programming & Development': ['Format code', 'Debug a programming error', 'Learn HTML and CSS', 'Plan an application'],
  'Education & Learning': ['Make a study timetable', 'Create revision notes', 'Solve a maths problem', 'Find learning resources'],
  'Career & Employment': ['Create a resume', 'Write a cover letter', 'Prepare for an interview', 'Find work-from-home guidance'],
  'Business & Freelancing': ['Create an invoice', 'Calculate business profit', 'Plan freelance services', 'Build a business website'],
  'Marketing & Social Media': ['Generate social media captions', 'Plan content ideas', 'Understand hashtags', 'Improve a social profile'],
  'Design & Creativity': ['Choose a colour palette', 'Plan a logo design', 'Find design resources', 'Create design briefs'],
  'Finance & Payments': ['Calculate an EMI', 'Calculate percentages', 'Understand payment issues', 'Convert currencies'],
  'Home & Everyday Life': ['Make a household budget', 'Plan daily tasks', 'Compare everyday options', 'Find practical how-to guides'],
  'Travel & Transportation': ['Plan a trip checklist', 'Estimate travel expenses', 'Understand booking issues', 'Prepare travel documents'],
  'Health & Fitness': ['Create a basic fitness plan', 'Track daily activity', 'Plan healthy routines', 'Find general wellness information'],
  'Shopping & Products': ['Compare product features', 'Find buying guides', 'Choose a useful gift', 'Check product buying considerations']
}

const slug = value => value.toLowerCase()
  .replace(/&/g, 'and')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '')

const escapeHtml = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')

const catalog = []
for (const [category, tools] of Object.entries(categories)) {
  for (const title of tools) {
    if (title === 'Calculate an EMI') continue
    catalog.push({
      category,
      title,
      slug: slug(title),
      url: `/tools/${slug(title)}/`
    })
  }
}

fs.writeFileSync('src/toolCatalog.json', JSON.stringify(catalog, null, 2))

for (const item of catalog) {
  const dir = path.join('tools', item.slug)
  fs.mkdirSync(dir, { recursive: true })

  const title = `${item.title} – Step-by-Step Guide | URL36`
  const description = `Learn how to ${item.title.toLowerCase()} with practical steps, useful checks and safety tips. Read this URL36 guide.`
  const canonical = `https://url36.com${item.url}`

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}">
<meta name="robots" content="index,follow">
<link rel="canonical" href="${canonical}">
<meta property="og:type" content="article">
<meta property="og:title" content="${escapeHtml(title)}">
<meta property="og:description" content="${escapeHtml(description)}">
<meta property="og:url" content="${canonical}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
</head>
<body>
<div id="root"></div>
<script type="module" src="/src/tool-main.jsx"></script>
</body>
</html>`

  fs.writeFileSync(path.join(dir, 'index.html'), html)
}

const today = new Date().toISOString().slice(0, 10)
const urls = [
  'https://url36.com/',
  'https://url36.com/tools/emi-calculator/',
  ...catalog.map(item => `https://url36.com${item.url}`)
]

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(url => `  <url><loc>${url}</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>
`

fs.writeFileSync('public/sitemap.xml', sitemap)
fs.writeFileSync('public/robots.txt', `User-agent: *
Allow: /

Sitemap: https://url36.com/sitemap.xml
`)

console.log(`Created ${catalog.length} tool guide pages.`)
console.log('Kept the existing EMI Calculator page unchanged.')
console.log(`Sitemap contains ${urls.length} URLs.`)
