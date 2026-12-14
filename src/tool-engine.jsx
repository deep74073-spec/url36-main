import { useState } from 'react'
import { PDFDocument } from 'pdf-lib'
import imageCompression from 'browser-image-compression'

const money = n => Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })
const download = (blob, name) => {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function Field({ label, value, onChange, type = 'text', placeholder = '' }) {
  return <label>{label}<input type={type} value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} /></label>
}

function Calculator({ title, fields, calculate, suffix = '' }) {
  const [values, setValues] = useState({})
  const result = calculate(values)
  return <div className="pct-tool"><h2>{title}</h2><div className="pct-card">
    {fields.map(f => <Field key={f.key} label={f.label} type={f.type || 'number'} value={values[f.key] || ''} onChange={v => setValues(p => ({ ...p, [f.key]: v }))} />)}
    <p className="pct-result" aria-live="polite">Result: {result === null ? 'Enter valid values' : `${money(result)}${suffix}`}</p>
  </div></div>
}

function Checklist({ title, items }) {
  const [done, setDone] = useState([])
  return <div className="pct-tool"><h2>{title}</h2><div className="pct-card">
    <p>{done.length} of {items.length} completed</p>
    {items.map((item, i) => <label key={item}><input type="checkbox" checked={done.includes(i)} onChange={e => setDone(p => e.target.checked ? [...p, i] : p.filter(x => x !== i))} /> {item}</label>)}
    <button className="pct-button" onClick={() => setDone([])}>Reset checklist</button>
  </div></div>
}

function TextMaker({ title, label, placeholder, filename = 'url36-text.txt' }) {
  const [text, setText] = useState('')
  return <div className="pct-tool"><h2>{title}</h2><div className="pct-card">
    <label>{label}<textarea rows="9" value={text} placeholder={placeholder} onChange={e => setText(e.target.value)} /></label>
    <button className="pct-button" disabled={!text.trim()} onClick={() => download(new Blob([text], { type: 'text/plain;charset=utf-8' }), filename)}>Download</button>
    <button className="pct-button" disabled={!text.trim()} onClick={() => navigator.clipboard?.writeText(text)}>Copy</button>
  </div></div>
}

function PasswordTool() {
  const [length, setLength] = useState(16)
  const [password, setPassword] = useState('')
  const [symbols, setSymbols] = useState(true)
  function generate() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789' + (symbols ? '!@#$%&*+-_' : '')
    const limit = Math.floor(0x100000000 / chars.length) * chars.length
    let result = ''
    while (result.length < length) {
      const bytes = new Uint32Array(length)
      crypto.getRandomValues(bytes)
      for (const n of bytes) if (n < limit && result.length < length) result += chars[n % chars.length]
    }
    setPassword(result)
  }
  return <div className="pct-tool"><h2>Secure Password Generator</h2><div className="pct-card">
    <label>Password length: {length}<input type="range" min="8" max="64" value={length} onChange={e => setLength(+e.target.value)} /></label>
    <label><input type="checkbox" checked={symbols} onChange={e => setSymbols(e.target.checked)} /> Include symbols</label>
    <button className="pct-button" onClick={generate}>Generate password</button>
    {password && <><Field label="Your password" value={password} onChange={setPassword} /><button className="pct-button" onClick={() => navigator.clipboard?.writeText(password)}>Copy password</button></>}
    <p>Generated locally in your browser. Never share your password or OTP.</p>
  </div></div>
}

function ImageTool({ mode }) {
  const [file, setFile] = useState(null)
  const [status, setStatus] = useState('')
  const [width, setWidth] = useState(1000)
  async function process() {
    if (!file) return
    try {
      setStatus('Processing image…')
      let output
      if (mode === 'compress-an-image') {
        output = await imageCompression(file, { maxSizeMB: 1, maxWidthOrHeight: 1920, useWebWorker: true })
      } else {
        const bitmap = await createImageBitmap(file)
        const ratio = Math.min(1, width / bitmap.width)
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(bitmap.width * ratio)
        canvas.height = Math.round(bitmap.height * ratio)
        canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
        output = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.88))
        bitmap.close()
      }
      if (!output) throw new Error('Image processing failed')
      download(output, `${file.name.replace(/\.[^.]+$/, '')}-${mode}.jpg`)
      setStatus('Done. Your processed image was downloaded.')
    } catch (e) { setStatus(e.message || 'Could not process this image.') }
  }
  return <div className="pct-tool"><h2>{mode === 'resize-an-image' ? 'Resize image' : 'Compress image'}</h2><div className="pct-card">
    <label>Select image<input type="file" accept="image/*" onChange={e => setFile(e.target.files?.[0] || null)} /></label>
    {mode === 'resize-an-image' && <Field label="Maximum width in pixels" value={String(width)} type="number" onChange={v => setWidth(Math.max(1, Number(v) || 1))} />}
    <button className="pct-button" disabled={!file} onClick={process}>Process and download</button><p aria-live="polite">{status}</p>
    <small>Processing happens in this browser. Original file is not uploaded.</small>
  </div></div>
}

function PdfMerge() {
  const [files, setFiles] = useState([])
  const [status, setStatus] = useState('')
  async function merge() {
    try {
      setStatus('Merging PDFs…')
      const output = await PDFDocument.create()
      for (const file of files) {
        const pdf = await PDFDocument.load(await file.arrayBuffer())
        const pages = await output.copyPages(pdf, pdf.getPageIndices())
        pages.forEach(page => output.addPage(page))
      }
      download(new Blob([await output.save()], { type: 'application/pdf' }), 'url36-merged.pdf')
      setStatus('Merged PDF downloaded.')
    } catch { setStatus('Could not merge these PDFs. Check that they are valid and not password-protected.') }
  }
  return <div className="pct-tool"><h2>Merge PDF files</h2><div className="pct-card">
    <label>Select two or more PDF files<input type="file" accept="application/pdf" multiple onChange={e => setFiles(Array.from(e.target.files || []))} /></label>
    <p>{files.length} files selected</p><button className="pct-button" disabled={files.length < 2} onClick={merge}>Merge PDFs</button><p aria-live="polite">{status}</p>
  </div></div>
}

function ImagesToPdf() {
  const [files, setFiles] = useState([])
  const [status, setStatus] = useState('')
  async function convert() {
    try {
      const pdf = await PDFDocument.create()
      for (const file of files) {
        const bytes = await file.arrayBuffer()
        const image = file.type === 'image/png' ? await pdf.embedPng(bytes) : await pdf.embedJpg(bytes)
        const page = pdf.addPage([image.width, image.height])
        page.drawImage(image, { x: 0, y: 0, width: image.width, height: image.height })
      }
      download(new Blob([await pdf.save()], { type: 'application/pdf' }), 'url36-images.pdf')
      setStatus('PDF created and downloaded.')
    } catch { setStatus('Use JPG or PNG images only.') }
  }
  return <div className="pct-tool"><h2>Convert images to PDF</h2><div className="pct-card">
    <label>Select JPG or PNG images<input type="file" accept="image/jpeg,image/png" multiple onChange={e => setFiles(Array.from(e.target.files || []))} /></label>
    <p>{files.length} images selected</p><button className="pct-button" disabled={!files.length} onClick={convert}>Create PDF</button><p>{status}</p>
  </div></div>
}

function InvoiceTool() {
  const [business, setBusiness] = useState('')
  const [customer, setCustomer] = useState('')
  const [description, setDescription] = useState('')
  const [qty, setQty] = useState('1')
  const [rate, setRate] = useState('')
  const total = Math.max(0, Number(qty) || 0) * Math.max(0, Number(rate) || 0)
  return <div className="pct-tool"><h2>Invoice generator</h2><div className="pct-card">
    <Field label="Business name" value={business} onChange={setBusiness} />
    <Field label="Customer name" value={customer} onChange={setCustomer} />
    <Field label="Item or service" value={description} onChange={setDescription} />
    <Field label="Quantity" type="number" value={qty} onChange={setQty} />
    <Field label="Rate (₹)" type="number" value={rate} onChange={setRate} />
    <p className="pct-result">Total: ₹{money(total)}</p>
    <button className="pct-button" onClick={() => window.print()}>Print / Save as PDF</button>
  </div></div>
}

export default function ToolEngine({ slug }) {
  const [income, setIncome] = useState('')
  const [expenses, setExpenses] = useState('')
  const [items, setItems] = useState('')
  const tools = {
    'create-a-strong-password': <PasswordTool />,
    'merge-pdf-files': <PdfMerge />,
    'convert-images-to-pdf': <ImagesToPdf />,
    'resize-an-image': <ImageTool mode="resize-an-image" />,
    'compress-an-image': <ImageTool mode="compress-an-image" />,
    'calculate-percentages': <Calculator title="Percentage calculator" fields={[{key:'amount',label:'Number'},{key:'percent',label:'Percentage (%)'}]} calculate={v => v.amount !== undefined && v.amount !== '' && v.percent !== undefined && v.percent !== '' ? Number(v.amount) * Number(v.percent) / 100 : null} />,
    'make-a-household-budget': <div className="pct-tool"><h2>Household budget planner</h2><div className="pct-card"><Field label="Monthly income (₹)" value={income} onChange={setIncome} /><Field label="Monthly expenses (₹)" value={expenses} onChange={setExpenses} /><p className="pct-result">Balance: ₹{money(Number(income || 0) - Number(expenses || 0))}</p></div></div>,
    'calculate-business-profit': <Calculator title="Business profit calculator" fields={[{key:'revenue',label:'Revenue (₹)'},{key:'cost',label:'Total costs (₹)'}]} calculate={v => v.revenue !== undefined && v.revenue !== '' && v.cost !== undefined && v.cost !== '' ? Number(v.revenue) - Number(v.cost) : null} />,
    'estimate-travel-expenses': <Calculator title="Travel expense calculator" fields={[{key:'distance',label:'Distance (km)'},{key:'mileage',label:'Vehicle mileage (km/l)'},{key:'fuel',label:'Fuel price (₹/l)'},{key:'stay',label:'Stay and other costs (₹)'}]} calculate={v => v.distance && v.mileage && v.fuel ? Number(v.distance) / Number(v.mileage) * Number(v.fuel) + Number(v.stay || 0) : null} />,
    'plan-daily-tasks': <TextMaker title="Daily task planner" label="Write your tasks" placeholder="1. First task&#10;2. Second task" filename="daily-tasks.txt" />,
    'create-a-resume': <TextMaker title="Resume builder" label="Add your resume details" placeholder="Name, contact, summary, skills, education, experience…" filename="resume.txt" />,
    'write-a-cover-letter': <TextMaker title="Cover letter writer" label="Write your cover letter" placeholder="Dear Hiring Manager…" filename="cover-letter.txt" />,
    'generate-social-media-captions': <TextMaker title="Social media caption creator" label="Write your caption" placeholder="Describe your post and audience…" filename="social-caption.txt" />,
    'create-revision-notes': <TextMaker title="Revision notes maker" label="Write your notes" placeholder="Topic, key points, definitions…" filename="revision-notes.txt" />,
    'make-a-study-timetable': <TextMaker title="Study timetable planner" label="Enter subjects and study slots" placeholder="6–7 AM Mathematics&#10;7–8 AM English" filename="study-timetable.txt" />,
    'format-code': <TextMaker title="Code workspace" label="Paste code to format" placeholder="Paste your code here…" filename="code.txt" />,
    'plan-a-trip-checklist': <Checklist title="Trip checklist" items={['Check travel dates','Book transport','Arrange accommodation','Check ID and travel documents','Pack medicines and essentials','Save emergency contacts']} />,
    'prepare-travel-documents': <Checklist title="Travel documents checklist" items={['Government ID','Tickets and booking details','Accommodation confirmation','Required visa or permits','Emergency contact details']} />,
    'create-a-basic-fitness-plan': <Checklist title="Basic fitness planner" items={['Choose a realistic activity','Set weekly activity days','Plan warm-up and cool-down','Schedule rest and recovery','Track how you feel']} />,
    'track-daily-activity': <TextMaker title="Daily activity tracker" label="Record your activity" placeholder="Walking, duration, steps, notes…" filename="activity-log.txt" />,
    'choose-a-colour-palette': <TextMaker title="Colour palette planner" label="Enter colour names or HEX codes" placeholder="#112233&#10;#AABBCC" filename="colour-palette.txt" />,
    'plan-content-ideas': <TextMaker title="Content idea planner" label="Enter your ideas" placeholder="Topic, audience, format, publishing date…" filename="content-ideas.txt" />,
    'create-an-invoice': <InvoiceTool />
  }

  const check = (title, items) => <Checklist title={title} items={items} />
  const write = (title, label, placeholder, filename) =>
    <TextMaker title={title} label={label} placeholder={placeholder} filename={filename} />

  const guidedTools = {
    'check-phone-storage': check('Phone storage checker', ['Open Settings → Storage', 'Check space used by apps, photos and videos', 'Review Downloads and large files', 'Back up important files before deleting', 'Clear only files you recognise and no longer need']),
    'troubleshoot-battery-drain': check('Battery drain diagnosis', ['Check battery usage by app', 'Look for apps using battery in the background', 'Reduce unnecessary background activity', 'Check screen brightness and screen timeout', 'Restart the phone and observe battery usage']),
    'fix-mobile-internet': check('Mobile internet troubleshooting', ['Confirm mobile data is enabled', 'Check airplane mode is off', 'Check your data plan and network signal', 'Restart mobile data and the phone', 'Check APN settings with your mobile operator']),
    'find-phone-settings': write('Phone settings finder', 'Describe the setting you need', 'Example: change app permissions, display size, default browser…', 'phone-settings-notes.txt'),
    'fix-an-app-that-keeps-crashing': check('App crash troubleshooting', ['Restart the app and phone', 'Update the app from its official store', 'Check available phone storage', 'Clear app cache if the option is available', 'Back up app data before reinstalling']),
    'find-software-alternatives': write('Software alternatives comparison', 'Enter the app and alternatives you are considering', 'App name:\nPurpose:\nAlternative 1:\nAlternative 2:\nPrice and privacy notes:', 'software-comparison.txt'),
    'understand-app-permissions': check('App permission review', ['Open Settings → Apps → select the app', 'Review camera and microphone access', 'Review location and contacts access', 'Disable permissions not needed for the app', 'Recheck permissions after major app updates']),
    'update-software-safely': check('Safe software update checklist', ['Back up important data', 'Connect to a trusted Wi-Fi network', 'Keep the device sufficiently charged', 'Use only official system or app update settings', 'Restart and verify the update completed']),
    'troubleshoot-a-slow-computer': check('Slow computer diagnosis', ['Restart the computer', 'Check free disk space', 'Review startup apps and background processes', 'Install operating system updates from official settings', 'Run a trusted security scan']),
    'check-computer-storage': check('Computer storage review', ['Open system storage settings', 'Identify large folders and applications', 'Review temporary files before removal', 'Back up personal files', 'Avoid deleting unknown system folders']),
    'fix-keyboard-or-mouse-issues': check('Keyboard and mouse troubleshooting', ['Check cable, battery or wireless receiver', 'Try another USB port if available', 'Restart the computer', 'Check keyboard and mouse settings', 'Test the device on another computer if possible']),
    'find-pc-maintenance-steps': check('PC maintenance checklist', ['Back up important files', 'Install trusted system updates', 'Review startup applications', 'Check available storage', 'Keep vents clear and device adequately ventilated']),
    'troubleshoot-wi-fi-connection': check('Wi-Fi troubleshooting', ['Check whether other devices can connect', 'Restart the router using its normal power procedure', 'Confirm the correct Wi-Fi network and password', 'Forget and reconnect to the network', 'Contact your internet provider if all devices remain offline']),
    'check-internet-speed': write('Internet speed test log', 'Enter results from a reputable speed test', 'Date and time:\nDownload Mbps:\nUpload Mbps:\nPing ms:\nConnection type:\nTest server:', 'internet-speed-log.txt'),
    'understand-dns-settings': write('DNS settings notes', 'Record your current DNS and intended change', 'Device:\nCurrent DNS:\nNew DNS provider:\nReason for change:\nHow to restore original settings:', 'dns-settings.txt'),
    'fix-network-problems': check('Network problem diagnosis', ['Identify whether the issue affects one device or all devices', 'Check cables, Wi-Fi and router status', 'Restart the affected device', 'Check for service outages with your provider', 'Record error messages before changing advanced settings']),
    'plan-a-new-website': write('Website planning worksheet', 'Describe your website plan', 'Website purpose:\nTarget audience:\nMain pages:\nRequired features:\nContent plan:\nDomain idea:\nBudget:', 'website-plan.txt'),
    'compare-domain-and-hosting-options': write('Domain and hosting comparison', 'Compare providers and plans', 'Provider:\nFirst-year price:\nRenewal price:\nStorage and bandwidth:\nSSL and backups:\nSupport:\nCancellation terms:', 'hosting-comparison.txt'),
    'troubleshoot-website-errors': write('Website error diagnostic log', 'Record the problem', 'Website URL:\nError message or code:\nPage affected:\nRecent changes:\nBrowser/device:\nSteps already tried:', 'website-error-report.txt'),
    'learn-website-seo-basics': write('SEO page optimisation worksheet', 'Enter page details', 'Page URL:\nMain search topic:\nSearch intent:\nPage title:\nMeta description:\nMain heading:\nInternal links:\nUseful original content:', 'seo-worksheet.txt'),
    'convert-pdf-to-word': check('PDF to Word preparation', ['Choose a PDF you have permission to convert', 'Check whether the PDF contains selectable text or scanned pages', 'Keep a copy of the original PDF', 'Review converted text for missing symbols and formatting', 'Do not upload confidential documents to unknown converters']),
    'compress-a-pdf': check('PDF size reduction guide', ['Keep an unchanged copy of the original', 'Check whether the PDF contains large images', 'Use an offline or trusted PDF optimiser', 'Choose image quality appropriate for the document', 'Compare the final file size and readability']),
    'remove-an-image-background': check('Image background removal workflow', ['Choose an image with a clearly visible subject', 'Use a trusted background-removal service or local editor', 'Check hair, edges and transparent areas', 'Export as PNG if transparency is required', 'Review the result before publishing']),
    'convert-image-formats': check('Image format conversion guide', ['Choose the output format: JPG, PNG or WebP', 'Use PNG when transparency is needed', 'Use JPG for ordinary photographs', 'Use WebP when supported and smaller files are useful', 'Check image quality after conversion']),
    'compress-a-video': check('Video compression workflow', ['Keep the original video', 'Choose a suitable output resolution', 'Use a trusted encoder such as an established desktop video editor', 'Compare quality and file size', 'Check audio and playback before sharing']),
    'convert-audio-formats': check('Audio format conversion workflow', ['Keep the original audio file', 'Choose MP3 for broad compatibility or WAV for uncompressed audio', 'Use a trusted offline audio converter', 'Choose an appropriate bitrate or quality setting', 'Listen to the converted file']),
    'extract-audio-from-video': check('Extract audio workflow', ['Confirm you have rights to use the video and audio', 'Keep the original video', 'Use a trusted video editor with audio export', 'Choose MP3 or WAV output', 'Listen to the exported audio']),
    'troubleshoot-media-playback': check('Media playback troubleshooting', ['Check volume and mute settings', 'Try another supported media player', 'Check file format compatibility', 'Update the player from its official source', 'Test another media file to isolate the issue']),
    'troubleshoot-login-problems': check('Login problem diagnosis', ['Check the account name and service address', 'Check keyboard layout and caps lock', 'Use the official password reset page if needed', 'Check service status and network connection', 'Never share passwords or OTPs with anyone']),
    'find-account-recovery-steps': check('Account recovery preparation', ['Use the service official recovery page', 'Prepare the recovery email or phone number', 'Use a device and location previously used for the account', 'Provide only information requested on the official page', 'Beware of paid recovery agents and impersonators']),
    'secure-an-account': check('Account security checklist', ['Use a unique strong password', 'Enable two-step verification', 'Review active sessions and sign out unknown devices', 'Check recovery email and phone number', 'Save backup codes in a secure place']),
    'manage-app-sign-in': check('App sign-in management', ['Review apps connected to the account', 'Remove access for apps you no longer use', 'Check the permissions requested by each app', 'Use official sign-in and authorisation pages', 'Never share a one-time login code']),
    'check-privacy-settings': check('Privacy settings review', ['Review profile visibility', 'Review location sharing', 'Review ad personalisation choices', 'Review camera, microphone and contact permissions', 'Check who can find or message your account']),
    'recognize-online-scams': check('Online scam warning signs', ['Be cautious of guaranteed income or returns', 'Do not pay a fee to unlock a promised job or prize', 'Verify the sender through an official channel', 'Never share OTPs, PINs or passwords', 'Avoid urgent payment requests and suspicious links']),
    'improve-account-security': check('Account protection plan', ['Use a different password for every important account', 'Enable two-factor authentication', 'Review login alerts and active sessions', 'Update recovery details', 'Check for suspicious forwarding rules or connected apps']),
    'find-an-ai-writing-tool': write('AI writing tool comparison', 'Compare tools before using them', 'Tool name:\nFree usage limits:\nSupported languages:\nPrivacy policy:\nCommercial-use terms:\nExport options:', 'ai-writing-tools.txt'),
    'explore-ai-image-tools': write('AI image tool comparison', 'Compare image tools', 'Tool name:\nImage generation or editing:\nFree limits:\nCommercial-use rights:\nPrivacy and upload policy:\nWatermark:', 'ai-image-tools.txt'),
    'automate-repetitive-tasks': write('Task automation planner', 'Describe a repetitive task', 'Task:\nWhat starts it?\nInput data:\nExpected result:\nApps involved:\nManual steps to automate:\nRisks and approval checks:', 'automation-plan.txt'),
    'learn-how-to-use-ai-safely': check('Safe AI use checklist', ['Do not enter passwords, OTPs or private records', 'Verify important claims using reliable sources', 'Check generated facts, dates and calculations', 'Review copyright and usage terms', 'Keep human approval for important decisions']),
    'debug-a-programming-error': write('Programming error report', 'Paste the error and relevant code', 'Language and version:\nError message:\nExpected behaviour:\nActual behaviour:\nSmall code example:\nSteps to reproduce:', 'debug-report.txt'),
    'learn-html-and-css': write('HTML and CSS practice workspace', 'Write your learning notes or code', '<!doctype html>\n<html>\n<head>\n<style>\n/* CSS here */\n</style>\n</head>\n<body>\n<h1>Hello</h1>\n</body>\n</html>', 'html-css-practice.txt'),
    'plan-an-application': write('Application planning worksheet', 'Describe the app you want to build', 'App purpose:\nUsers:\nMain screens:\nCore features:\nData required:\nPrivacy considerations:\nFirst prototype:', 'app-plan.txt'),
    'solve-a-maths-problem': write('Maths problem workspace', 'Enter the question and your working', 'Question:\nGiven values:\nFormula or method:\nStep 1:\nStep 2:\nFinal answer:\nCheck:', 'maths-workspace.txt'),
    'find-learning-resources': write('Learning resource planner', 'Record resources you find', 'Subject or skill:\nResource name:\nProvider:\nFree or paid:\nLevel:\nPractice activity:\nReview date:', 'learning-resources.txt'),
    'prepare-for-an-interview': write('Interview preparation worksheet', 'Prepare your interview answers', 'Role and company:\nTell me about yourself:\nRelevant skills:\nExample of a challenge:\nWhy this role?\nQuestions to ask:', 'interview-preparation.txt'),
    'find-work-from-home-guidance': check('Work-from-home job safety checklist', ['Check the employer identity and official website', 'Read the job duties and payment terms', 'Avoid registration, training or security deposits', 'Never share OTPs or pay to receive a job offer', 'Keep written records of applications and communications']),
    'plan-freelance-services': write('Freelance service planner', 'Describe your service offer', 'Service name:\nTarget client:\nDeliverables:\nPrice and revisions:\nDelivery time:\nSample work:\nPayment terms:', 'freelance-service-plan.txt'),
    'build-a-business-website': write('Business website content planner', 'Plan the business website', 'Business name:\nServices:\nService area:\nContact details:\nAbout section:\nCustomer FAQs:\nPrivacy and terms pages:', 'business-website-plan.txt'),
    'understand-hashtags': write('Hashtag research worksheet', 'Record relevant hashtags', 'Post topic:\nAudience:\nBroad hashtags:\nNiche hashtags:\nLocation hashtags:\nRelevant keywords:\nHashtags to avoid:', 'hashtag-research.txt'),
    'improve-a-social-profile': write('Social profile improvement planner', 'Draft your profile', 'Name:\nUsername:\nCategory:\nBio:\nProfile image idea:\nContact or link:\nContent themes:', 'social-profile-plan.txt'),
    'plan-a-logo-design': write('Logo design brief', 'Describe the logo you need', 'Brand name:\nIndustry:\nAudience:\nPreferred colours:\nStyle:\nSymbols to include or avoid:\nWhere logo will be used:', 'logo-brief.txt'),
    'find-design-resources': write('Design resource directory', 'Record useful design resources', 'Resource name:\nWebsite:\nFree or paid:\nLicence terms:\nAsset type:\nAttribution required:', 'design-resources.txt'),
    'create-design-briefs': write('Design brief creator', 'Describe the design project', 'Project goal:\nAudience:\nRequired sizes:\nText to include:\nBrand colours:\nReferences:\nDeadline:', 'design-brief.txt'),
    'understand-payment-issues': check('Payment issue checklist', ['Check the transaction status in the official app', 'Save the transaction reference number', 'Check whether money was debited or only pending', 'Contact the bank or payment provider using official details', 'Never share UPI PIN, OTP or card security codes']),
    'convert-currencies': write('Currency conversion worksheet', 'Enter a rate from a trusted current source', 'From currency:\nTo currency:\nAmount:\nRate and source:\nRate date/time:\nConverted amount:', 'currency-conversion.txt'),
    'compare-everyday-options': write('Everyday options comparison', 'Compare the choices', 'Option A:\nOption B:\nCost:\nTime required:\nBenefits:\nDrawbacks:\nImportant risks:\nPreferred choice and reason:', 'options-comparison.txt'),
    'find-practical-how-to-guides': write('How-to guide research notes', 'Record the problem and trusted instructions', 'Problem:\nOfficial source:\nSteps:\nTools needed:\nSafety warnings:\nDate checked:', 'how-to-research.txt'),
    'understand-booking-issues': check('Booking issue checklist', ['Open the booking using the official provider app or website', 'Check booking reference and status', 'Review cancellation and refund terms', 'Contact official support with the reference number', 'Do not pay unofficial agents to release a booking']),
    'plan-healthy-routines': write('Healthy routine planner', 'Plan a realistic daily routine', 'Wake-up time:\nMeals:\nMovement or exercise:\nWork and rest breaks:\nSleep target:\nSmall habit to build:', 'healthy-routine.txt'),
    'find-general-wellness-information': write('Wellness information research notes', 'Record reliable information to discuss with a professional', 'Topic:\nSource and date:\nWhat the source says:\nQuestions to ask a qualified professional:\nPersonal notes:', 'wellness-research.txt'),
    'compare-product-features': write('Product feature comparison', 'Compare products using verified specifications', 'Product A and model:\nProduct B and model:\nPrice and source:\nKey features:\nWarranty:\nReturn policy:\nMain differences:', 'product-feature-comparison.txt'),
    'find-buying-guides': write('Buying guide planner', 'Record what to check before buying', 'Product category:\nBudget:\nMust-have features:\nUseful features:\nWarranty and service:\nReturn policy:\nTrusted sources:', 'buying-guide-notes.txt'),
    'choose-a-useful-gift': write('Gift selection planner', 'Describe the recipient and gift ideas', 'Recipient interests:\nOccasion:\nBudget:\nUseful gift ideas:\nSize or compatibility:\nReturn options:', 'gift-planner.txt'),
    'check-product-buying-considerations': check('Product buying checklist', ['Confirm the exact model and specifications', 'Compare total price including delivery', 'Read warranty and return conditions', 'Check seller reputation and product authenticity', 'Review independent feedback and after-sales support'])
  }

  return tools[slug] || guidedTools[slug] || <div className="pct-tool"><h2>{slug.replaceAll('-', ' ')}</h2><div className="pct-card"><p>This topic guide is available below. Follow the steps and use trusted official resources. A dedicated interactive feature for this task is not yet available.</p></div></div>
}
