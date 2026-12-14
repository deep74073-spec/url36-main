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


function MobileStorageChecker() {
  const [total, setTotal] = useState('128')
  const [used, setUsed] = useState('')
  const [photos, setPhotos] = useState('')
  const [apps, setApps] = useState('')
  const [videos, setVideos] = useState('')
  const remaining = Number(total) - Number(used || 0)
  const valid = total !== '' && used !== '' && Number(total) > 0 &&
    Number(used) >= 0 && Number(used) <= Number(total)
  return <div className="pct-tool"><h2>Phone Storage Checker</h2><div className="pct-card">
    <Field label="Total storage (GB)" type="number" value={total} onChange={setTotal}/>
    <Field label="Storage currently used (GB)" type="number" value={used} onChange={setUsed}/>
    <Field label="Photos storage (GB)" type="number" value={photos} onChange={setPhotos}/>
    <Field label="Apps storage (GB)" type="number" value={apps} onChange={setApps}/>
    <Field label="Videos storage (GB)" type="number" value={videos} onChange={setVideos}/>
    {valid ? <>
      <p className="pct-result">Free storage: {money(remaining)} GB</p>
      <p>Used: {money(Number(used) / Number(total) * 100)}%</p>
      <p>{remaining < 5 ? 'Storage is nearly full. Review large files and back up important data.' :
        remaining < 15 ? 'Storage is getting low. Review unused apps and large media.' :
        'You have a reasonable amount of free storage.'}</p>
      <p>Entered photos, apps and videos: {money(Number(photos || 0) + Number(apps || 0) + Number(videos || 0))} GB</p>
    </> : <p>Enter valid storage values. Used storage must not exceed total storage.</p>}
    <small>This is a manual estimate; it does not read your phone storage automatically.</small>
  </div></div>
}

function MobileBatteryChecker() {
  const [symptom, setSymptom] = useState('fast')
  const [age, setAge] = useState('normal')
  const advice = {
    fast: ['Open Settings → Battery → Battery usage.', 'Identify apps using unusually high battery in the background.', 'Restrict background activity for apps you do not need.', 'Check whether screen brightness or location use is high.'],
    heat: ['Stop demanding apps and let the phone cool naturally.', 'Remove the case temporarily if it traps heat.', 'Avoid gaming or video recording while charging.', 'If the phone swells, smells unusual or becomes dangerously hot, stop using it and seek authorised service.'],
    idle: ['Check battery usage while the screen is off.', 'Review background data and battery access for recently installed apps.', 'Check weak network signal and unnecessary location access.', 'Restart the phone and compare overnight drain.'],
    charge: ['Try a compatible, undamaged charger and cable.', 'Check the charging port for visible debris; do not insert metal objects.', 'Restart the phone and test another wall outlet.', 'If charging remains abnormal, contact authorised service.']
  }
  return <div className="pct-tool"><h2>Battery Drain Troubleshooter</h2><div className="pct-card">
    <label>What problem are you facing?
      <select value={symptom} onChange={e => setSymptom(e.target.value)}>
        <option value="fast">Battery drains quickly</option><option value="heat">Phone gets hot</option>
        <option value="idle">Battery drains when idle</option><option value="charge">Charging is slow or not working</option>
      </select>
    </label>
    <label>Phone age
      <select value={age} onChange={e => setAge(e.target.value)}>
        <option value="new">Less than 1 year</option><option value="normal">1–2 years</option><option value="old">More than 2 years</option>
      </select>
    </label>
    <h3>Recommended checks</h3>
    <ol>{advice[symptom].map(x => <li key={x}>{x}</li>)}</ol>
    <p>{age === 'old' ? 'An older battery may have reduced capacity. Ask an authorised service centre to test battery health.' : 'Check battery usage trends for a day before deciding whether service is needed.'}</p>
    <small>This tool provides general troubleshooting, not a hardware diagnosis.</small>
  </div></div>
}

function MobileInternetHelper() {
  const [problem, setProblem] = useState('no-data')
  const steps = {
    'no-data': ['Confirm mobile data is enabled for the correct SIM.', 'Check data balance, plan validity and daily limit.', 'Turn airplane mode on briefly, then turn it off.', 'Restart the phone and test again.'],
    slow: ['Check signal strength and whether the network is congested.', 'Pause downloads and background streaming.', 'Test in another location.', 'Compare with another device on the same network.'],
    calls: ['Check whether the issue affects calls, data or both.', 'Restart the phone and confirm the preferred network mode is automatic.', 'Check SIM status and operator service alerts.', 'Contact your mobile operator if the issue continues.'],
    sim: ['Power off the phone before reseating a removable SIM.', 'Check whether the SIM is detected in Settings.', 'Test the SIM in another compatible phone if possible.', 'Contact your operator for SIM replacement if it remains undetected.']
  }
  return <div className="pct-tool"><h2>Mobile Internet Troubleshooter</h2><div className="pct-card">
    <label>Select your problem
      <select value={problem} onChange={e => setProblem(e.target.value)}>
        <option value="no-data">Mobile data not working</option><option value="slow">Internet is slow</option>
        <option value="calls">Calls or network unavailable</option><option value="sim">SIM not detected</option>
      </select>
    </label>
    <h3>Try these steps in order</h3>
    <ol>{steps[problem].map(x => <li key={x}>{x}</li>)}</ol>
    <p>If several devices on the same operator are affected, contact the operator using its official support channel.</p>
  </div></div>
}

function PhoneSettingsFinder() {
  const entries = [
    ['Battery usage', 'Settings → Battery', 'See which apps use battery.'],
    ['Storage', 'Settings → Storage', 'Review space used by apps and files.'],
    ['App permissions', 'Settings → Apps → Select app → Permissions', 'Manage camera, microphone, location and other access.'],
    ['Mobile data', 'Settings → Network & Internet / Connections → SIMs', 'Manage mobile data and SIM options.'],
    ['Wi-Fi', 'Settings → Network & Internet / Connections → Wi-Fi', 'Choose and manage wireless networks.'],
    ['Bluetooth', 'Settings → Connected devices / Connections → Bluetooth', 'Pair and manage Bluetooth devices.'],
    ['Hotspot', 'Settings → Network & Internet / Connections → Hotspot', 'Share your mobile connection.'],
    ['Display size', 'Settings → Display → Display size and text', 'Adjust text and interface size.'],
    ['Screen brightness', 'Settings → Display', 'Adjust brightness and screen timeout.'],
    ['Default apps', 'Settings → Apps → Default apps', 'Choose browser, phone and other default apps.'],
    ['Location', 'Settings → Location', 'Manage device location access.'],
    ['Software update', 'Settings → System → Software update', 'Check for available system updates.']
  ]
  const [query, setQuery] = useState('')
  const results = entries.filter(x => x.join(' ').toLowerCase().includes(query.toLowerCase()))
  return <div className="pct-tool"><h2>Phone Settings Finder</h2><div className="pct-card">
    <Field label="Search a setting" value={query} onChange={setQuery} placeholder="Try battery, hotspot, permissions..."/>
    {results.length ? results.map(x => <div key={x[0]}><h3>{x[0]}</h3><p><strong>Common path:</strong> {x[1]}</p><p>{x[2]}</p></div>) : <p>No matching setting found. Try another keyword.</p>}
    <small>Menu names vary by Android version and phone manufacturer.</small>
  </div></div>
}


function AppCrashHelper() {
  const [device, setDevice] = useState('android')
  const [problem, setProblem] = useState('startup')
  const [app, setApp] = useState('')
  const advice = {
    startup: ['Force stop the app and open it again.', 'Restart your phone.', 'Check for an app update in the official store.', 'Check whether enough storage is available.'],
    freeze: ['Close other heavy apps and retry.', 'Restart the device.', 'Check whether the app has pending updates.', 'Note which action causes the app to freeze.'],
    install: ['Check device compatibility and available storage.', 'Use only the official app store or publisher website.', 'Check your internet connection.', 'Avoid unofficial APK files.'],
    update: ['Restart the device and retry the update.', 'Check available storage and network connection.', 'Confirm the device operating system is supported.', 'Contact the app publisher if the error continues.']
  }
  return <div className="pct-tool"><h2>App Crash Troubleshooter</h2><div className="pct-card">
    <Field label="App name" value={app} onChange={setApp} placeholder="Enter app name"/>
    <label>Device
      <select value={device} onChange={e => setDevice(e.target.value)}>
        <option value="android">Android</option><option value="ios">iPhone / iPad</option><option value="computer">Windows / Mac</option>
      </select>
    </label>
    <label>Problem
      <select value={problem} onChange={e => setProblem(e.target.value)}>
        <option value="startup">App does not open</option><option value="freeze">App freezes or closes</option>
        <option value="install">Cannot install app</option><option value="update">App update fails</option>
      </select>
    </label>
    <h3>Recommended troubleshooting</h3>
    <ol>{advice[problem].map(x => <li key={x}>{x}</li>)}</ol>
    <p>Device selected: {device === 'android' ? 'Android' : device === 'ios' ? 'iPhone / iPad' : 'Computer'}</p>
    {app && <p>Issue being checked: {app}</p>}
    <small>Menu names and available repair options depend on your device and operating system.</small>
  </div></div>
}

function SoftwareCompareTool() {
  const [a, setA] = useState({name:'', price:'', platform:'', privacy:'', features:''})
  const [b, setB] = useState({name:'', price:'', platform:'', privacy:'', features:''})
  const fields = [['name','Software name'],['price','Price per month'],['platform','Supported platform'],['privacy','Privacy / data policy'],['features','Main features']]
  const update = (which, key, value) => (which === 'a' ? setA : setB)(old => ({...old,[key]:value}))
  return <div className="pct-tool"><h2>Software Alternatives Comparator</h2><div className="pct-card">
    {[['Option A',a,'a'],['Option B',b,'b']].map(([title,obj,which]) => <section key={which}>
      <h3>{title}</h3>
      {fields.map(([key,label]) => <Field key={key} label={label} value={obj[key]} onChange={v => update(which,key,v)}/>)}
    </section>)}
    <h3>Comparison</h3>
    <p>{a.name || 'Option A'}: {a.price ? a.price : 'Price not entered'}; {a.platform || 'Platform not entered'}.</p>
    <p>{b.name || 'Option B'}: {b.price ? b.price : 'Price not entered'}; {b.platform || 'Platform not entered'}.</p>
    <p><strong>Privacy:</strong> A: {a.privacy || 'Not checked'} | B: {b.privacy || 'Not checked'}</p>
    <p><strong>Features:</strong> A: {a.features || 'Not entered'} | B: {b.features || 'Not entered'}</p>
    <small>Compare official pricing, renewal terms and privacy policies before choosing.</small>
  </div></div>
}

function AppPermissionChecker() {
  const permissions = ['Camera','Microphone','Location','Contacts','Photos and files','Notifications','Nearby devices']
  const [app,setApp] = useState('')
  const [selected,setSelected] = useState([])
  const [needed,setNeeded] = useState([])
  const toggle = (value, setter, current) => setter(current.includes(value) ? current.filter(x => x !== value) : [...current,value])
  const unnecessary = selected.filter(x => !needed.includes(x))
  return <div className="pct-tool"><h2>App Permissions Checker</h2><div className="pct-card">
    <Field label="App name" value={app} onChange={setApp} placeholder="Enter app name"/>
    <h3>Permissions currently allowed</h3>
    {permissions.map(x => <label key={x}><input type="checkbox" checked={selected.includes(x)} onChange={() => toggle(x,setSelected,selected)}/> {x}</label>)}
    <h3>Permissions needed for this app's purpose</h3>
    {permissions.map(x => <label key={x}><input type="checkbox" checked={needed.includes(x)} onChange={() => toggle(x,setNeeded,needed)}/> {x}</label>)}
    <p>Allowed permissions selected: {selected.length}</p>
    <p>Permissions to review: {unnecessary.length ? unnecessary.join(', ') : 'None identified from your selections.'}</p>
    <small>This is a manual review, not a scan of installed apps. A permission may be necessary for a feature you use.</small>
  </div></div>
}

function SafeUpdatePlanner() {
  const items = [
    'Back up important photos, documents and messages.',
    'Check that the update comes from the official device or app settings.',
    'Confirm sufficient free storage is available.',
    'Connect to a trusted and stable network.',
    'Charge the device adequately before updating.',
    'Read the update notes and compatibility information.',
    'Do not switch off the device during installation.',
    'After updating, check important apps and settings.'
  ]
  const [done,setDone] = useState([])
  return <div className="pct-tool"><h2>Safe Software Update Planner</h2><div className="pct-card">
    <p>{done.length} of {items.length} preparation steps completed</p>
    {items.map((x,i) => <label key={i}><input type="checkbox" checked={done.includes(i)} onChange={e => setDone(old => e.target.checked ? [...old,i] : old.filter(n => n !== i))}/> {x}</label>)}
    <p className="pct-result">{done.length === items.length ? 'Preparation checklist complete. Review the official update instructions before proceeding.' : 'Complete the checks before starting the update.'}</p>
    <button className="pct-button" onClick={() => setDone([])}>Reset checklist</button>
  </div></div>
}

function SlowComputerHelper() {
  const [os, setOs] = useState('windows')
  const [symptom, setSymptom] = useState('overall')
  const checks = {
    overall: ['Restart the computer and check whether the slowdown continues.', 'Open Task Manager or Activity Monitor and identify high CPU, memory or disk usage.', 'Close unused applications and browser tabs.', 'Check available storage and install pending trusted system updates.'],
    startup: ['Review startup applications in system settings.', 'Disable only non-essential startup applications.', 'Restart and compare boot time.', 'Keep security software enabled.'],
    internet: ['Test the connection in another browser.', 'Pause large downloads and background sync.', 'Restart the router if other devices are also affected.', 'Check whether the issue is limited to one website.'],
    freeze: ['Wait briefly to see whether the application recovers.', 'Close the unresponsive application using system controls.', 'Restart if the entire system remains frozen.', 'Check system updates and available memory.']
  }
  return <div className="pct-tool"><h2>Slow Computer Troubleshooter</h2><div className="pct-card">
    <label>Operating system<select value={os} onChange={e => setOs(e.target.value)}><option value="windows">Windows</option><option value="mac">macOS</option><option value="linux">Linux</option></select></label>
    <label>Main problem<select value={symptom} onChange={e => setSymptom(e.target.value)}><option value="overall">Computer is generally slow</option><option value="startup">Slow startup</option><option value="internet">Browser or internet feels slow</option><option value="freeze">Computer freezes or hangs</option></select></label>
    <h3>Recommended checks</h3>
    <ol>{checks[symptom].map(x => <li key={x}>{x}</li>)}</ol>
    <p>Selected system: {os === 'mac' ? 'macOS' : os === 'linux' ? 'Linux' : 'Windows'}</p>
    <small>These are diagnostic steps, not an automatic scan or repair of your computer.</small>
  </div></div>
}

function ComputerStorageHelper() {
  const [total, setTotal] = useState('512')
  const [used, setUsed] = useState('')
  const [drive, setDrive] = useState('C:')
  const valid = total !== '' && used !== '' && Number(total) > 0 && Number(used) >= 0 && Number(used) <= Number(total)
  const free = Number(total) - Number(used || 0)
  return <div className="pct-tool"><h2>Computer Storage Checker</h2><div className="pct-card">
    <Field label="Drive name" value={drive} onChange={setDrive}/>
    <Field label="Total capacity (GB)" type="number" value={total} onChange={setTotal}/>
    <Field label="Used space (GB)" type="number" value={used} onChange={setUsed}/>
    {valid ? <>
      <p className="pct-result">{drive} free space: {free.toFixed(2)} GB</p>
      <p>Used: {(Number(used) / Number(total) * 100).toFixed(1)}%</p>
      <p>{free < 10 ? 'Very low free space. Review large files and safely remove unnecessary items.' : free < 30 ? 'Storage is getting low. Review downloads and unused applications.' : 'Available storage looks reasonable.'}</p>
    </> : <p>Enter valid values. Used space must not exceed total capacity.</p>}
    <small>Manual calculator only. It does not scan your computer drives.</small>
  </div></div>
}

function KeyboardMouseHelper() {
  const [device, setDevice] = useState('keyboard')
  const [issue, setIssue] = useState('not-working')
  const advice = {
    keyboard: {
      'not-working': ['Check the USB or wireless connection.', 'Try another USB port if available.', 'Check battery level for a wireless keyboard.', 'Restart the computer and test again.'],
      keys: ['Check whether the affected keys are physically stuck.', 'Test the keyboard in another application.', 'Check keyboard layout and language settings.', 'Disconnect and reconnect the keyboard.'],
      delay: ['Check wireless battery level and signal.', 'Move the receiver closer if using a wireless device.', 'Close resource-heavy applications.', 'Test with another port or device if possible.']
    },
    mouse: {
      'not-working': ['Check the cable, USB receiver or Bluetooth connection.', 'Replace or recharge the battery if wireless.', 'Try another USB port.', 'Restart the computer and reconnect the mouse.'],
      pointer: ['Clean the sensor area and use a suitable surface.', 'Check pointer speed and sensitivity settings.', 'Reconnect the mouse.', 'Test the mouse on another computer if possible.'],
      scroll: ['Check for dirt around the scroll wheel.', 'Review scrolling settings.', 'Reconnect the mouse.', 'Test another mouse to identify a hardware issue.']
    }
  }
  return <div className="pct-tool"><h2>Keyboard & Mouse Troubleshooter</h2><div className="pct-card">
    <label>Choose device<select value={device} onChange={e => {setDevice(e.target.value);setIssue('not-working')}}><option value="keyboard">Keyboard</option><option value="mouse">Mouse</option></select></label>
    <label>Choose issue<select value={issue} onChange={e => setIssue(e.target.value)}>
      <option value="not-working">Device not working</option>
      {device === 'keyboard' ? <option value="keys">Some keys not working</option> : <><option value="pointer">Pointer movement problem</option><option value="scroll">Scroll wheel problem</option></>}
      <option value="delay">Delayed response</option>
    </select></label>
    <h3>Suggested checks</h3>
    <ol>{(advice[device][issue] || advice[device]['not-working']).map(x => <li key={x}>{x}</li>)}</ol>
    <small>Do not open or disassemble a device unless you are qualified to do so.</small>
  </div></div>
}

function PCMaintenancePlanner() {
  const items = [
    'Back up important files.',
    'Install operating system and security updates from official sources.',
    'Review installed applications and remove only software you recognise and no longer need.',
    'Check available storage and organise large files.',
    'Keep air vents clear and clean external dust carefully.',
    'Review startup applications.',
    'Run a trusted security scan.',
    'Check that important files are backed up successfully.',
    'Restart the computer and check for unusual warnings.'
  ]
  const [done, setDone] = useState([])
  return <div className="pct-tool"><h2>PC Maintenance Checklist</h2><div className="pct-card">
    <p>{done.length} of {items.length} maintenance tasks completed</p>
    <div>{items.map((x,i) => <label key={i}><input type="checkbox" checked={done.includes(i)} onChange={e => setDone(old => e.target.checked ? [...old,i] : old.filter(n => n !== i))}/> {x}</label>)}</div>
    <p className="pct-result">{done.length === items.length ? 'Checklist completed. Continue with regular backups and updates.' : 'Tick each task after completing it.'}</p>
    <button className="pct-button" onClick={() => setDone([])}>Reset checklist</button>
  </div></div>
}

function WifiTroubleshooter() {
  const [issue,setIssue] = useState('no-connection')
  const [device,setDevice] = useState('phone')
  const advice = {
    'no-connection': ['Check that Wi-Fi is switched on.', 'Confirm the correct network and password.', 'Restart Wi-Fi on your device.', 'Restart the router if other devices are also disconnected.'],
    'slow': ['Move closer to the router.', 'Pause large downloads and streaming.', 'Test another device on the same network.', 'Restart the router if the slowdown affects all devices.'],
    'disconnect': ['Check whether the router is overheating or restarting.', 'Forget and reconnect to the network.', 'Check router placement and signal strength.', 'Contact your internet provider if repeated disconnections continue.'],
    'password': ['Check uppercase and lowercase characters.', 'Confirm that you selected the correct network.', 'Check the router label or administrator instructions.', 'Do not share your Wi-Fi password publicly.']
  }
  return <div className="pct-tool"><h2>Wi-Fi Troubleshooter</h2><div className="pct-card">
    <label>Device<select value={device} onChange={e=>setDevice(e.target.value)}><option value="phone">Phone</option><option value="laptop">Laptop</option><option value="smart-tv">Smart TV</option><option value="other">Other device</option></select></label>
    <label>Problem<select value={issue} onChange={e=>setIssue(e.target.value)}><option value="no-connection">Wi-Fi not connecting</option><option value="slow">Wi-Fi is slow</option><option value="disconnect">Wi-Fi keeps disconnecting</option><option value="password">Password not accepted</option></select></label>
    <h3>Suggested steps</h3><ol>{advice[issue].map(x=><li key={x}>{x}</li>)}</ol>
    <p>Selected device: {device}</p>
    <small>These steps guide troubleshooting; they do not access or change router settings automatically.</small>
  </div></div>
}

function InternetSpeedHelper() {
  const [download,setDownload] = useState('')
  const [upload,setUpload] = useState('')
  const [ping,setPing] = useState('')
  const valid = download !== '' && upload !== '' && ping !== '' && Number(download)>=0 && Number(upload)>=0 && Number(ping)>=0
  return <div className="pct-tool"><h2>Internet Speed Checker</h2><div className="pct-card">
    <Field label="Download speed (Mbps)" type="number" value={download} onChange={setDownload}/>
    <Field label="Upload speed (Mbps)" type="number" value={upload} onChange={setUpload}/>
    <Field label="Ping / latency (ms)" type="number" value={ping} onChange={setPing}/>
    {valid ? <>
      <p className="pct-result">Download: {Number(download).toFixed(2)} Mbps</p>
      <p>Upload: {Number(upload).toFixed(2)} Mbps</p>
      <p>Latency: {Number(ping).toFixed(0)} ms</p>
      <p>{Number(download)>=100 ? 'Strong download speed for many household uses.' : Number(download)>=25 ? 'Generally suitable for everyday browsing and many video calls.' : Number(download)>=5 ? 'Basic browsing may work; multiple high-quality streams may struggle.' : 'Very limited download speed. Check your connection and provider plan.'}</p>
      <p>{Number(ping)<=30 ? 'Low latency.' : Number(ping)<=100 ? 'Moderate latency.' : 'High latency; real-time gaming and calls may be affected.'}</p>
    </> : <p>Enter non-negative download, upload and ping values.</p>}
    <small>Enter results from a speed test service. This calculator does not run a live network speed test.</small>
  </div></div>
}

function DNSSettingsGuide() {
  const [system,setSystem] = useState('android')
  const [purpose,setPurpose] = useState('automatic')
  const paths = {
    android: 'Settings → Network & Internet / Connections → Private DNS',
    windows: 'Settings → Network & Internet → Advanced network settings → More network adapter options → Adapter Properties → IPv4',
    mac: 'System Settings → Network → Select connection → Details → DNS',
    iphone: 'Settings → Wi-Fi → Tap the information icon beside your network → Configure DNS'
  }
  return <div className="pct-tool"><h2>DNS Settings Guide</h2><div className="pct-card">
    <label>Device<select value={system} onChange={e=>setSystem(e.target.value)}><option value="android">Android</option><option value="windows">Windows</option><option value="mac">Mac</option><option value="iphone">iPhone / iPad</option></select></label>
    <label>What do you want to do?<select value={purpose} onChange={e=>setPurpose(e.target.value)}><option value="automatic">Keep automatic DNS</option><option value="custom">Understand custom DNS</option><option value="problem">Troubleshoot DNS problem</option></select></label>
    <h3>Typical settings location</h3><p>{paths[system]}</p>
    {purpose==='automatic' ? <p>Automatic DNS is a good default for most users. Your network or internet provider normally supplies DNS settings.</p> : purpose==='custom' ? <p>Custom DNS lets you choose a DNS provider. Check its privacy policy and reliability before changing settings. Record the original settings first.</p> : <ol><li>Check whether other websites open.</li><li>Restart the browser and device.</li><li>Restart the router if appropriate.</li><li>Restore automatic DNS if a recent custom change caused the problem.</li></ol>}
    <small>Menu names vary by operating system version and device manufacturer. This guide does not change DNS settings for you.</small>
  </div></div>
}

function NetworkProblemSolver() {
  const [problem,setProblem] = useState('all')
  const [scope,setScope] = useState('one')
  const steps = {
    all: ['Check Wi-Fi or Ethernet connection status.', 'Restart the affected device.', 'Check router lights and cables.', 'Contact the internet provider if all devices remain offline.'],
    website: ['Try opening another website.', 'Check the website address.', 'Try another browser.', 'Check whether the website itself is unavailable.'],
    intermittent: ['Check cables and wireless signal.', 'Move closer to the router.', 'Note when the connection drops.', 'Ask the provider to check repeated line interruptions.'],
    ethernet: ['Reconnect both ends of the Ethernet cable.', 'Try another router port or known-good cable.', 'Check network adapter status.', 'Restart the router and computer if needed.']
  }
  return <div className="pct-tool"><h2>Network Problems Solver</h2><div className="pct-card">
    <label>Problem<select value={problem} onChange={e=>setProblem(e.target.value)}><option value="all">No internet connection</option><option value="website">Only one website is not opening</option><option value="intermittent">Connection keeps dropping</option><option value="ethernet">Ethernet connection problem</option></select></label>
    <label>Where does the problem occur?<select value={scope} onChange={e=>setScope(e.target.value)}><option value="one">One device</option><option value="multiple">Multiple devices</option></select></label>
    <h3>Recommended troubleshooting</h3><ol>{steps[problem].map(x=><li key={x}>{x}</li>)}</ol>
    <p>{scope==='multiple' ? 'Because multiple devices are affected, check the router and internet provider first.' : 'Because one device is affected, start by checking that device and its network settings.'}</p>
    <small>A guided checklist only; no network scan or router configuration is performed.</small>
  </div></div>
}

function WebsitePlanningTool() {
  const [type,setType] = useState('business')
  const [name,setName] = useState('')
  const [budget,setBudget] = useState('5000')
  const [goal,setGoal] = useState('leads')
  const plans = {
    business: ['Homepage with business introduction','Services or products page','About and contact pages','Mobile-friendly design','Contact form and analytics'],
    blog: ['Homepage and article categories','SEO-friendly article template','About and contact pages','Fast mobile layout','Search Console and sitemap'],
    portfolio: ['Introduction and skills section','Project gallery','About and experience page','Contact details','Mobile-friendly design'],
    store: ['Product catalogue','Product detail pages','Shopping cart and checkout','Shipping, returns and privacy policies','Payment and order management']
  }
  return <div className="pct-tool"><h2>Website Planning Tool</h2><div className="pct-card">
    <Field label="Website or business name" value={name} onChange={setName} placeholder="Enter name"/>
    <label>Website type<select value={type} onChange={e=>setType(e.target.value)}><option value="business">Business website</option><option value="blog">Blog</option><option value="portfolio">Portfolio</option><option value="store">Online store</option></select></label>
    <Field label="Estimated starting budget (₹)" type="number" value={budget} onChange={setBudget}/>
    <label>Main goal<select value={goal} onChange={e=>setGoal(e.target.value)}><option value="leads">Get customer enquiries</option><option value="sales">Sell products</option><option value="traffic">Get website traffic</option><option value="profile">Showcase work</option></select></label>
    <h3>Suggested website structure</h3>
    <ol>{plans[type].map(x=><li key={x}>{x}</li>)}</ol>
    <p><strong>Project:</strong> {name || 'Your website'}</p>
    <p><strong>Budget entered:</strong> ₹{Number(budget || 0).toLocaleString('en-IN')}</p>
    <p><strong>Goal:</strong> {goal}</p>
    <small>This creates a planning outline, not a live website or a verified cost quotation.</small>
  </div></div>
}

function DomainHostingComparator() {
  const [a,setA] = useState({name:'',price:'',renewal:'',storage:'',ssl:'',support:''})
  const [b,setB] = useState({name:'',price:'',renewal:'',storage:'',ssl:'',support:''})
  const fields = [['name','Provider or plan name'],['price','First-year price (₹)'],['renewal','Renewal price (₹)'],['storage','Storage and bandwidth'],['ssl','SSL included?'],['support','Support details']]
  const update = (which,key,value) => (which === 'a' ? setA : setB)(old=>({...old,[key]:value}))
  return <div className="pct-tool"><h2>Domain & Hosting Comparator</h2><div className="pct-card">
    {[['Option A',a,'a'],['Option B',b,'b']].map(([title,obj,which])=><section key={which}>
      <h3>{title}</h3>
      {fields.map(([key,label])=><Field key={key} label={label} value={obj[key]} onChange={v=>update(which,key,v)}/>)}
    </section>)}
    <h3>Comparison summary</h3>
    <p><strong>{a.name || 'Option A'}</strong>: First year ₹{a.price || 'Not entered'}; renewal ₹{a.renewal || 'Not entered'}.</p>
    <p><strong>{b.name || 'Option B'}</strong>: First year ₹{b.price || 'Not entered'}; renewal ₹{b.renewal || 'Not entered'}.</p>
    <p>Compare storage, SSL and support before purchasing.</p>
    <small>Enter current provider prices yourself. Check taxes, renewal terms, backups and cancellation conditions on official websites.</small>
  </div></div>
}

function WebsiteErrorHelper() {
  const [error,setError] = useState('404')
  const [platform,setPlatform] = useState('wordpress')
  const advice = {
    '404': ['Check whether the URL is typed correctly.', 'Check whether the page was moved or renamed.', 'Review redirects and permalink settings.', 'Check internal links pointing to the missing page.'],
    '500': ['Check recent code, plugin or theme changes.', 'Review server error logs.', 'Check server resource limits.', 'Contact your hosting provider if the error continues.'],
    '403': ['Check file and folder permissions.', 'Review security or firewall rules.', 'Check whether access restrictions were added.', 'Ask the hosting provider to inspect server rules.'],
    ssl: ['Check whether the SSL certificate is valid and unexpired.', 'Confirm the certificate covers the correct domain.', 'Check HTTPS and redirect configuration.', 'Contact the certificate provider or host if renewal fails.'],
    slow: ['Check image sizes and page scripts.', 'Review caching and hosting resource usage.', 'Test important pages on mobile.', 'Use a trusted performance testing tool.']
  }
  return <div className="pct-tool"><h2>Website Error Troubleshooter</h2><div className="pct-card">
    <label>Website platform<select value={platform} onChange={e=>setPlatform(e.target.value)}><option value="wordpress">WordPress</option><option value="html">HTML / Static website</option><option value="shop">E-commerce platform</option><option value="other">Other</option></select></label>
    <label>Problem<select value={error} onChange={e=>setError(e.target.value)}><option value="404">404 Page not found</option><option value="500">500 Server error</option><option value="403">403 Forbidden</option><option value="ssl">SSL / HTTPS warning</option><option value="slow">Website loading slowly</option></select></label>
    <h3>Recommended checks</h3><ol>{advice[error].map(x=><li key={x}>{x}</li>)}</ol>
    <p>Selected platform: {platform}</p>
    <small>Back up website files before making server or configuration changes. This tool does not access your hosting account.</small>
  </div></div>
}

function WebsiteSEOPlanner() {
  const items = [
    'Give every important page a unique descriptive title.',
    'Write a useful meta description for each important page.',
    'Use one clear main heading on each page.',
    'Create helpful original content that answers search intent.',
    'Use descriptive URLs and relevant internal links.',
    'Add descriptive alt text to meaningful images.',
    'Check that important pages work on mobile devices.',
    'Create and submit an XML sitemap.',
    'Verify the website in Google Search Console.',
    'Check indexing and fix broken links.',
    'Use HTTPS and keep the website secure.'
  ]
  const [done,setDone] = useState([])
  return <div className="pct-tool"><h2>Website SEO Basics Checklist</h2><div className="pct-card">
    <p>{done.length} of {items.length} SEO checks completed</p>
    {items.map((x,i)=><label key={i}><input type="checkbox" checked={done.includes(i)} onChange={e=>setDone(old=>e.target.checked?[...old,i]:old.filter(n=>n!==i))}/> {x}</label>)}
    <p className="pct-result">{done.length===items.length ? 'All checklist items marked complete. Review them periodically.' : 'Complete the checks that apply to your website.'}</p>
    <button className="pct-button" onClick={()=>setDone([])}>Reset checklist</button>
    <small>SEO checklist only. Completing it does not guarantee rankings or traffic.</small>
  </div></div>
}

function downloadToolFile(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}


function parsePdfPages(value, total) {
  if (!value.trim()) return Array.from({ length: total }, (_, i) => i)
  const pages = new Set()
  for (const part of value.split(',')) {
    const bits = part.trim().split('-').map(Number)
    if (bits.length === 1 && bits[0] >= 1 && bits[0] <= total) pages.add(bits[0] - 1)
    else if (bits.length === 2 && bits[0] >= 1 && bits[1] >= bits[0] && bits[1] <= total) {
      for (let n = bits[0]; n <= bits[1]; n++) pages.add(n - 1)
    } else throw new Error('Page range गलत है। उदाहरण: 1-3,5,7-9')
  }
  return [...pages].sort((a, b) => a - b)
}

function AdvancedFileStatus({ message }) {
  return message ? <p className="pct-result" role="status">{message}</p> : null
}

function PDFToWordTool() {
  const [file, setFile] = useState(null)
  const [range, setRange] = useState('')
  const [format, setFormat] = useState('docx')
  const [headings, setHeadings] = useState(true)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  const convert = async () => {
    if (!file) return setMessage('पहले PDF चुनें।')
    setBusy(true)
    setMessage('PDF के pages पढ़े जा रहे हैं...')
    try {
      const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
      const pdf = await pdfjs.getDocument({
        data: new Uint8Array(await file.arrayBuffer()),
        disableWorker: true
      }).promise
      const selected = parsePdfPages(range, pdf.numPages)
      const pages = []

      for (const index of selected) {
        const page = await pdf.getPage(index + 1)
        const content = await page.getTextContent()
        const lines = new Map()
        for (const item of content.items) {
          if (!item.str?.trim()) continue
          const y = Math.round(item.transform?.[5] || 0)
          if (!lines.has(y)) lines.set(y, [])
          lines.get(y).push({ x: item.transform?.[4] || 0, text: item.str })
        }
        const text = [...lines.entries()]
          .sort((a, b) => b[0] - a[0])
          .map(([, items]) => items.sort((a, b) => a.x - b.x).map(x => x.text).join(' '))
          .join('\n')
        pages.push({ number: index + 1, text })
      }

      if (format === 'txt') {
        const output = pages.map(p => headings ? `PAGE ${p.number}\n\n${p.text}` : p.text).join('\n\n')
        downloadToolFile(new Blob([output], { type: 'text/plain;charset=utf-8' }), file.name.replace(/\.pdf$/i, '') + '.txt')
      } else {
        const { Document, Paragraph, HeadingLevel, Packer } = await import('docx')
        const children = []
        pages.forEach((p, i) => {
          if (headings) children.push(new Paragraph({ text: `Page ${p.number}`, heading: HeadingLevel.HEADING_2 }))
          p.text.split('\n').forEach(line => children.push(new Paragraph({ text: line })))
          if (i < pages.length - 1) children.push(new Paragraph({ text: '' }))
        })
        const doc = new Document({ sections: [{ children }] })
        downloadToolFile(await Packer.toBlob(doc), file.name.replace(/\.pdf$/i, '') + '.docx')
      }
      setMessage(`${selected.length} of ${pdf.numPages} pages export हुए। Scanned pages में OCR text उपलब्ध नहीं होगा।`)
    } catch (e) {
      setMessage('Conversion error: ' + (e?.message || 'PDF पढ़ने में समस्या।'))
    } finally {
      setBusy(false)
    }
  }

  return <div className="pct-tool"><h2>Advanced PDF to Word Converter</h2><div className="pct-card">
    <p>Selectable-text PDF को DOCX या TXT में बदलें। Page range चुनें।</p>
    <label>PDF file<input type="file" accept=".pdf,application/pdf" onChange={e => { setFile(e.target.files?.[0] || null); setMessage('') }} /></label>
    {file && <p>{file.name} · {(file.size / 1024).toFixed(1)} KB</p>}
    <label>Page range (खाली छोड़ें = सभी pages)<input value={range} onChange={e => setRange(e.target.value)} placeholder="उदाहरण: 1-3,5,7-9" /></label>
    <label>Output format<select value={format} onChange={e => setFormat(e.target.value)}><option value="docx">Microsoft Word (.docx)</option><option value="txt">Plain text (.txt)</option></select></label>
    <label><input type="checkbox" checked={headings} onChange={e => setHeadings(e.target.checked)} /> Page headings शामिल करें</label>
    <button className="pct-button" disabled={busy || !file} onClick={convert}>{busy ? 'Converting...' : 'Convert and Download'}</button>
    <AdvancedFileStatus message={message} />
    <small>यह text extraction है, पूर्ण layout conversion नहीं। Tables, images, columns और scanned PDF के लिए अलग OCR/layout engine चाहिए।</small>
  </div></div>
}

function MergePDFTool() {
  const [items, setItems] = useState([])
  const [busy, setBusy] = useState(false)
  const [name, setName] = useState('merged-document')
  const [message, setMessage] = useState('')

  const addFiles = files => {
    setItems(old => [...old, ...Array.from(files).map(file => ({ file, range: '' }))])
    setMessage('')
  }
  const move = (index, step) => setItems(old => {
    const next = [...old], target = index + step
    if (target < 0 || target >= next.length) return old
    ;[next[index], next[target]] = [next[target], next[index]]
    return next
  })
  const merge = async () => {
    if (items.length < 2) return setMessage('कम से कम 2 PDF चुनें।')
    setBusy(true)
    try {
      const output = await PDFDocument.create()
      let count = 0
      for (const item of items) {
        const source = await PDFDocument.load(await item.file.arrayBuffer())
        const selected = parsePdfPages(item.range, source.getPageCount())
        const pages = await output.copyPages(source, selected)
        pages.forEach(page => output.addPage(page))
        count += pages.length
      }
      if (!count) throw new Error('कोई pages नहीं मिले।')
      const bytes = await output.save()
      downloadToolFile(new Blob([bytes], { type: 'application/pdf' }), (name.trim() || 'merged-document') + '.pdf')
      setMessage(`${items.length} PDF से ${count} pages merge हुए।`)
    } catch (e) {
      setMessage('Merge error: ' + (e?.message || 'PDF में समस्या।'))
    } finally {
      setBusy(false)
    }
  }

  return <div className="pct-tool"><h2>Advanced PDF Merger</h2><div className="pct-card">
    <p>PDF जोड़ें, क्रम बदलें और हर file से चुने हुए pages merge करें।</p>
    <input type="file" accept=".pdf,application/pdf" multiple onChange={e => addFiles(e.target.files || [])} />
    {items.map((item, i) => <div key={i} style={{ border: '1px solid #ddd', borderRadius: 8, padding: 10, margin: '10px 0' }}>
      <strong>{i + 1}. {item.file.name}</strong>
      <label>Page range<input value={item.range} placeholder="खाली = सभी | 1-3,5" onChange={e => setItems(old => old.map((x, j) => j === i ? { ...x, range: e.target.value } : x))} /></label>
      <button type="button" className="pct-button" disabled={i === 0} onClick={() => move(i, -1)}>↑ ऊपर</button>
      <button type="button" className="pct-button" disabled={i === items.length - 1} onClick={() => move(i, 1)}>↓ नीचे</button>
      <button type="button" className="pct-button" onClick={() => setItems(old => old.filter((_, j) => j !== i))}>Remove</button>
    </div>)}
    <label>Output filename<input value={name} onChange={e => setName(e.target.value)} /></label>
    <button className="pct-button" disabled={busy || items.length < 2} onClick={merge}>{busy ? 'Merging...' : 'Merge PDFs and Download'}</button>
    <AdvancedFileStatus message={message} />
    <small>Encrypted, password-protected या damaged PDFs के लिए पहले unlocking/repair आवश्यक हो सकता है।</small>
  </div></div>
}

function CompressPDFTool() {
  const [file, setFile] = useState(null)
  const [mode, setMode] = useState('raster')
  const [dpi, setDpi] = useState('120')
  const [quality, setQuality] = useState('65')
  const [target, setTarget] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  const compress = async () => {
    if (!file) return setMessage('पहले PDF चुनें।')
    setBusy(true)
    try {
      let bytes
      if (mode === 'structure') {
        const source = await PDFDocument.load(await file.arrayBuffer())
        bytes = await source.save({ useObjectStreams: true, addDefaultPage: false })
      } else {
        const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
        const source = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), disableWorker: true }).promise
        const output = await PDFDocument.create()
        for (let n = 1; n <= source.numPages; n++) {
          const page = await source.getPage(n)
          const scale = Number(dpi) / 72
          const viewport = page.getViewport({ scale })
          const canvas = document.createElement('canvas')
          canvas.width = Math.ceil(viewport.width)
          canvas.height = Math.ceil(viewport.height)
          const ctx = canvas.getContext('2d')
          await page.render({ canvas, canvasContext: ctx, viewport }).promise
          const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', Number(quality) / 100))
          if (!blob) throw new Error('Page image तैयार नहीं हुई।')
          const jpg = await output.embedJpg(await blob.arrayBuffer())
          const original = page.getViewport({ scale: 1 })
          const outPage = output.addPage([original.width, original.height])
          outPage.drawImage(jpg, { x: 0, y: 0, width: original.width, height: original.height })
          canvas.width = 1
          canvas.height = 1
        }
        bytes = await output.save({ useObjectStreams: true })
      }
      const before = file.size, after = bytes.length
      const reduction = ((before - after) / before) * 100
      const targetBytes = Number(target) > 0 ? Number(target) * 1024 : 0
      downloadToolFile(new Blob([bytes], { type: 'application/pdf' }), file.name.replace(/\.pdf$/i, '') + '-compressed.pdf')
      setMessage(`Original: ${(before / 1024).toFixed(1)} KB · Output: ${(after / 1024).toFixed(1)} KB · ${reduction >= 0 ? 'Reduction' : 'Size increase'}: ${Math.abs(reduction).toFixed(1)}%` + (targetBytes && after > targetBytes ? ' · चुना हुआ target size हासिल नहीं हुआ।' : ''))
    } catch (e) {
      setMessage('Compression error: ' + (e?.message || 'PDF process नहीं हो सकी।'))
    } finally {
      setBusy(false)
    }
  }

  return <div className="pct-tool"><h2>Advanced PDF Compressor</h2><div className="pct-card">
    <p>PDF चुनें और optimization mode निर्धारित करें।</p>
    <input type="file" accept=".pdf,application/pdf" onChange={e => { setFile(e.target.files?.[0] || null); setMessage('') }} />
    {file && <p>{file.name} · {(file.size / 1024).toFixed(1)} KB</p>}
    <label>Compression mode<select value={mode} onChange={e => setMode(e.target.value)}><option value="raster">Strong compression (pages as images)</option><option value="structure">Structure optimization (text/vector preserved)</option></select></label>
    {mode === 'raster' && <>
      <label>Resolution<select value={dpi} onChange={e => setDpi(e.target.value)}><option value="72">72 DPI · Smallest</option><option value="120">120 DPI · Balanced</option><option value="150">150 DPI · Better quality</option><option value="200">200 DPI · Higher quality</option></select></label>
      <label>JPEG quality: {quality}%<input type="range" min="25" max="95" value={quality} onChange={e => setQuality(e.target.value)} /></label>
      <small>Strong mode pages को images में बदलता है। Text selectable नहीं रहेगा और OCR layer नहीं बनेगी।</small>
    </>}
    <label>Target size in KB (optional)<input type="number" min="1" value={target} onChange={e => setTarget(e.target.value)} placeholder="उदाहरण: 200" /></label>
    <button className="pct-button" disabled={busy || !file} onClick={compress}>{busy ? 'Compressing...' : 'Compress and Download'}</button>
    <AdvancedFileStatus message={message} />
    <small>Target size एक लक्ष्य है, guarantee नहीं। यह version एक compression pass करता है; exact KB के लिए repeated optimization अभी उपलब्ध नहीं है।</small>
  </div></div>
}

function ImagesToPDFTool() {
  const [files, setFiles] = useState([])
  const [preset, setPreset] = useState('A4')
  const [customW, setCustomW] = useState('210')
  const [customH, setCustomH] = useState('297')
  const [orientation, setOrientation] = useState('portrait')
  const [margin, setMargin] = useState('10')
  const [fit, setFit] = useState('contain')
  const [name, setName] = useState('images-converted')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  const move = (index, step) => setFiles(old => {
    const next = [...old], target = index + step
    if (target < 0 || target >= next.length) return old
    ;[next[index], next[target]] = [next[target], next[index]]
    return next
  })

  const convert = async () => {
    if (!files.length) return setMessage('पहले images चुनें।')
    setBusy(true)
    try {
      let w, h
      if (preset === 'custom') { w = Number(customW); h = Number(customH) }
      else if (preset === 'A3') { w = 297; h = 420 }
      else if (preset === 'Letter') { w = 215.9; h = 279.4 }
      else if (preset === 'Legal') { w = 215.9; h = 355.6 }
      else { w = 210; h = 297 }
      if (!w || !h || w <= 0 || h <= 0) throw new Error('Custom page dimensions सही भरें।')
      if (orientation === 'landscape') [w, h] = [Math.max(w, h), Math.min(w, h)]
      else [w, h] = [Math.min(w, h), Math.max(w, h)]
      const pageW = w * 72 / 25.4, pageH = h * 72 / 25.4, marginPt = Number(margin) * 72 / 25.4
      if (!Number.isFinite(marginPt) || marginPt < 0 || marginPt * 2 >= Math.min(pageW, pageH)) throw new Error('Margins सही भरें।')
      const pdf = await PDFDocument.create()
      for (const file of files) {
        const bitmap = await createImageBitmap(file)
        const canvas = document.createElement('canvas')
        canvas.width = bitmap.width
        canvas.height = bitmap.height
        canvas.getContext('2d').drawImage(bitmap, 0, 0)
        bitmap.close?.()
        const png = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
        if (!png) throw new Error('Image conversion failed: ' + file.name)
        const image = await pdf.embedPng(await png.arrayBuffer())
        const availableW = pageW - 2 * marginPt, availableH = pageH - 2 * marginPt
        let drawW = image.width, drawH = image.height
        if (fit === 'contain') {
          const scale = Math.min(availableW / drawW, availableH / drawH)
          drawW *= scale
          drawH *= scale
        } else {
          drawW = availableW
          drawH = availableH
        }
        const page = pdf.addPage([pageW, pageH])
        page.drawImage(image, { x: (pageW - drawW) / 2, y: (pageH - drawH) / 2, width: drawW, height: drawH })
        canvas.width = 1
        canvas.height = 1
      }
      const bytes = await pdf.save()
      downloadToolFile(new Blob([bytes], { type: 'application/pdf' }), (name.trim() || 'images-converted') + '.pdf')
      setMessage(`${files.length} images · ${preset === 'custom' ? 'Custom' : preset} page · ${orientation} · PDF तैयार है।`)
    } catch (e) {
      setMessage('PDF creation error: ' + (e?.message || 'Image process नहीं हुई।'))
    } finally {
      setBusy(false)
    }
  }

  return <div className="pct-tool"><h2>Advanced Images to PDF</h2><div className="pct-card">
    <p>JPG, PNG और browser-supported image files को multi-page PDF में बदलें।</p>
    <input type="file" accept="image/*" multiple onChange={e => { setFiles(old => [...old, ...Array.from(e.target.files || [])]); setMessage('') }} />
    {files.map((f, i) => <div key={i} style={{ border: '1px solid #ddd', borderRadius: 8, padding: 8, margin: '8px 0' }}>
      {i + 1}. {f.name}
      <button type="button" className="pct-button" disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
      <button type="button" className="pct-button" disabled={i === files.length - 1} onClick={() => move(i, 1)}>↓</button>
      <button type="button" className="pct-button" onClick={() => setFiles(old => old.filter((_, j) => j !== i))}>Remove</button>
    </div>)}
    <label>Page size<select value={preset} onChange={e => setPreset(e.target.value)}><option>A4</option><option>A3</option><option>Letter</option><option>Legal</option><option value="custom">Custom (mm)</option></select></label>
    {preset === 'custom' && <>
      <label>Width (mm)<input type="number" min="10" value={customW} onChange={e => setCustomW(e.target.value)} /></label>
      <label>Height (mm)<input type="number" min="10" value={customH} onChange={e => setCustomH(e.target.value)} /></label>
    </>}
    <label>Orientation<select value={orientation} onChange={e => setOrientation(e.target.value)}><option value="portrait">Portrait</option><option value="landscape">Landscape</option></select></label>
    <label>Margin (mm)<input type="number" min="0" max="50" value={margin} onChange={e => setMargin(e.target.value)} /></label>
    <label>Image fitting<select value={fit} onChange={e => setFit(e.target.value)}><option value="contain">Fit inside page (no crop)</option><option value="stretch">Fill page (may distort)</option></select></label>
    <label>Output filename<input value={name} onChange={e => setName(e.target.value)} /></label>
    <button className="pct-button" disabled={busy || !files.length} onClick={convert}>{busy ? 'Creating PDF...' : 'Create PDF and Download'}</button>
    <AdvancedFileStatus message={message} />
    <small>Files browser में process होती हैं। बहुत बड़ी images के लिए memory की जरूरत अधिक हो सकती है।</small>
  </div></div>
}

function loadPhoto(file) {
  return new Promise((resolve,reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Image load नहीं हुई।'))
    }
    img.src = url
  })
}

function canvasBlob(canvas,type,quality=0.9) {
  return new Promise((resolve,reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Image export नहीं हो पाया।')),type,quality)
  })
}

function PhotoResizeTool() {
  const [file,setFile] = useState(null)
  const [width,setWidth] = useState('800')
  const [height,setHeight] = useState('600')
  const [busy,setBusy] = useState(false)
  const [message,setMessage] = useState('')
  const resize = async () => {
    if (!file) return setMessage('पहले image चुनें।')
    const w = Number(width), h = Number(height)
    if (!w || !h || w < 1 || h < 1 || w > 10000 || h > 10000)
      return setMessage('Width और height 1 से 10000 pixels के बीच रखें।')
    setBusy(true)
    try {
      const img = await loadPhoto(file)
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      canvas.getContext('2d').drawImage(img,0,0,w,h)
      const blob = await canvasBlob(canvas,'image/png')
      downloadToolFile(blob,'resized-image.png')
      setMessage(`Image resize हो गई: ${w} × ${h} pixels`)
    } catch(e) {
      setMessage(e?.message || 'Resize नहीं हो पाया।')
    } finally {
      setBusy(false)
    }
  }
  return <div className="pct-tool"><h2>Resize an Image</h2><div className="pct-card">
    <p>Image चुनें और नया pixel size डालें।</p>
    <input type="file" accept="image/*" onChange={e=>{setFile(e.target.files?.[0] || null);setMessage('')}}/>
    {file && <p>{file.name}</p>}
    <Field label="New width (pixels)" type="number" value={width} onChange={setWidth}/>
    <Field label="New height (pixels)" type="number" value={height} onChange={setHeight}/>
    <button className="pct-button" disabled={busy || !file} onClick={resize}>{busy ? 'Resizing...' : 'Resize and Download'}</button>
    {message && <p className="pct-result">{message}</p>}
    <small>इससे image का aspect ratio अपने-आप सुरक्षित नहीं रहता। जरूरत के अनुसार width और height चुनें।</small>
  </div></div>
}

function PhotoCompressTool() {
  const [file,setFile] = useState(null)
  const [quality,setQuality] = useState('0.7')
  const [busy,setBusy] = useState(false)
  const [message,setMessage] = useState('')
  const compress = async () => {
    if (!file) return setMessage('पहले image चुनें।')
    setBusy(true)
    try {
      const output = await imageCompression(file,{
        maxSizeMB: 0.5,
        maxWidthOrHeight: 1920,
        useWebWorker: true,
        initialQuality: Number(quality)
      })
      const ext = output.type === 'image/png' ? '.png' : '.jpg'
      downloadToolFile(output,'compressed-image'+ext)
      const change = file.size ? ((file.size-output.size)/file.size*100).toFixed(1) : '0'
      setMessage(`Original: ${(file.size/1024).toFixed(1)} KB | Compressed: ${(output.size/1024).toFixed(1)} KB | Size reduction: ${change}%`)
    } catch(e) {
      setMessage('Compression नहीं हो पाई: ' + (e?.message || 'Image में समस्या।'))
    } finally {
      setBusy(false)
    }
  }
  return <div className="pct-tool"><h2>Compress an Image</h2><div className="pct-card">
    <p>Image चुनें। यह tool image को locally compress करेगा।</p>
    <input type="file" accept="image/*" onChange={e=>{setFile(e.target.files?.[0] || null);setMessage('')}}/>
    {file && <p>{file.name} — {(file.size/1024).toFixed(1)} KB</p>}
    <label>Quality
      <select value={quality} onChange={e=>setQuality(e.target.value)}>
        <option value="0.9">High</option>
        <option value="0.7">Balanced</option>
        <option value="0.5">Smaller file</option>
      </select>
    </label>
    <button className="pct-button" disabled={busy || !file} onClick={compress}>{busy ? 'Compressing...' : 'Compress and Download'}</button>
    {message && <p className="pct-result">{message}</p>}
    <small>कुछ image formats और बहुत छोटी files में size कम नहीं भी हो सकता।</small>
  </div></div>
}

function ManualBackgroundTool() {
  const [file,setFile] = useState(null)
  const [color,setColor] = useState('#ffffff')
  const [tolerance,setTolerance] = useState(45)
  const [busy,setBusy] = useState(false)
  const [message,setMessage] = useState('')
  const remove = async () => {
    if (!file) return setMessage('पहले image चुनें।')
    setBusy(true)
    try {
      const img = await loadPhoto(file)
      const canvas = document.createElement('canvas')
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const ctx = canvas.getContext('2d',{willReadFrequently:true})
      ctx.drawImage(img,0,0)
      const frame = ctx.getImageData(0,0,canvas.width,canvas.height)
      const data = frame.data
      const hex = color.replace('#','')
      const target = [0,2,4].map(i=>parseInt(hex.slice(i,i+2),16))
      for (let i=0;i<data.length;i+=4) {
        const dr=data[i]-target[0], dg=data[i+1]-target[1], db=data[i+2]-target[2]
        const distance=Math.sqrt(dr*dr+dg*dg+db*db)
        if (distance <= Number(tolerance)*Math.sqrt(3)) data[i+3]=0
      }
      ctx.putImageData(frame,0,0)
      const blob = await canvasBlob(canvas,'image/png')
      downloadToolFile(blob,'background-removed.png')
      setMessage('Matching background colour हटाने की कोशिश पूरी हुई।')
    } catch(e) {
      setMessage(e?.message || 'Background process नहीं हो पाया।')
    } finally {
      setBusy(false)
    }
  }
  return <div className="pct-tool"><h2>Remove an Image Background</h2><div className="pct-card">
    <p>ऐसी image चुनें जिसका background एक जैसा हो। जिस रंग को हटाना है उसे चुनें।</p>
    <input type="file" accept="image/*" onChange={e=>{setFile(e.target.files?.[0] || null);setMessage('')}}/>
    {file && <p>{file.name}</p>}
    <label>Background colour <input type="color" value={color} onChange={e=>setColor(e.target.value)}/></label>
    <label>Colour tolerance: {tolerance}
      <input type="range" min="5" max="120" value={tolerance} onChange={e=>setTolerance(Number(e.target.value))}/>
    </label>
    <button className="pct-button" disabled={busy || !file} onClick={remove}>{busy ? 'Processing...' : 'Remove Colour and Download PNG'}</button>
    {message && <p className="pct-result">{message}</p>}
    <small>यह manual colour removal है। बाल, किनारे और mixed-colour backgrounds पर परिणाम सही न भी हो।</small>
  </div></div>
}

function ImageFormatTool() {
  const [file,setFile] = useState(null)
  const [format,setFormat] = useState('image/jpeg')
  const [busy,setBusy] = useState(false)
  const [message,setMessage] = useState('')
  const convert = async () => {
    if (!file) return setMessage('पहले image चुनें।')
    setBusy(true)
    try {
      const img = await loadPhoto(file)
      const canvas = document.createElement('canvas')
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const ctx = canvas.getContext('2d')
      if (format === 'image/jpeg') {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0,0,canvas.width,canvas.height)
      }
      ctx.drawImage(img,0,0)
      const blob = await canvasBlob(canvas,format,0.92)
      const ext = format === 'image/png' ? 'png' : format === 'image/webp' ? 'webp' : 'jpg'
      downloadToolFile(blob,`converted-image.${ext}`)
      setMessage(`Image ${ext.toUpperCase()} format में convert हो गई।`)
    } catch(e) {
      setMessage(e?.message || 'Format conversion नहीं हो पाया।')
    } finally {
      setBusy(false)
    }
  }
  return <div className="pct-tool"><h2>Convert Image Formats</h2><div className="pct-card">
    <p>Image चुनें और output format select करें।</p>
    <input type="file" accept="image/*" onChange={e=>{setFile(e.target.files?.[0] || null);setMessage('')}}/>
    {file && <p>{file.name}</p>}
    <label>Output format
      <select value={format} onChange={e=>setFormat(e.target.value)}>
        <option value="image/jpeg">JPG</option>
        <option value="image/png">PNG</option>
        <option value="image/webp">WEBP</option>
      </select>
    </label>
    <button className="pct-button" disabled={busy || !file} onClick={convert}>{busy ? 'Converting...' : 'Convert and Download'}</button>
    {message && <p className="pct-result">{message}</p>}
    <small>JPG में convert करने पर transparent background सफेद हो जाएगा।</small>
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

  Object.assign(guidedTools, {
    'check-phone-storage': <MobileStorageChecker />,
    'troubleshoot-battery-drain': <MobileBatteryChecker />,
    'fix-mobile-internet': <MobileInternetHelper />,
    'find-phone-settings': <PhoneSettingsFinder />
  })

  Object.assign(guidedTools, {
    'fix-an-app-that-keeps-crashing': <AppCrashHelper />,
    'find-software-alternatives': <SoftwareCompareTool />,
    'understand-app-permissions': <AppPermissionChecker />,
    'update-software-safely': <SafeUpdatePlanner />
  })

  Object.assign(guidedTools, {
    'troubleshoot-a-slow-computer': <SlowComputerHelper />,
    'check-computer-storage': <ComputerStorageHelper />,
    'fix-keyboard-or-mouse-issues': <KeyboardMouseHelper />,
    'find-pc-maintenance-steps': <PCMaintenancePlanner />
  })

  Object.assign(guidedTools, {
    'troubleshoot-wi-fi-connection': <WifiTroubleshooter />,
    'check-internet-speed': <InternetSpeedHelper />,
    'understand-dns-settings': <DNSSettingsGuide />,
    'fix-network-problems': <NetworkProblemSolver />
  })

  Object.assign(guidedTools, {
    'plan-a-new-website': <WebsitePlanningTool />,
    'compare-domain-and-hosting-options': <DomainHostingComparator />,
    'troubleshoot-website-errors': <WebsiteErrorHelper />,
    'learn-website-seo-basics': <WebsiteSEOPlanner />
  })

  Object.assign(guidedTools, {
    'convert-pdf-to-word': <PDFToWordTool />,
    'merge-pdf-files': <MergePDFTool />,
    'compress-a-pdf': <CompressPDFTool />,
    'convert-images-to-pdf': <ImagesToPDFTool />
  })

  Object.assign(guidedTools, {
    'resize-an-image': <PhotoResizeTool />,
    'compress-an-image': <PhotoCompressTool />,
    'remove-an-image-background': <ManualBackgroundTool />,
    'convert-image-formats': <ImageFormatTool />
  })

  return tools[slug] || guidedTools[slug] || <div className="pct-tool"><h2>{slug.replaceAll('-', ' ')}</h2><div className="pct-card"><p>This topic guide is available below. Follow the steps and use trusted official resources. A dedicated interactive feature for this task is not yet available.</p></div></div>
}
